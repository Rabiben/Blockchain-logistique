from urllib.parse import quote
from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.db import transaction
from django.core.exceptions import ValidationError

from .models import QRCode, ScanHistory
from .serializers import QRCodeSerializer, ScanHistorySerializer


class QRCodeViewSet(viewsets.ModelViewSet):
    """
    Gestion des QR Codes de lots.
    """
    queryset = QRCode.objects.all().select_related('matiere_premiere')
    serializer_class = QRCodeSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['lot', 'matiere_premiere__nom']
    ordering_fields = ['date_generation', 'lot', 'nb_scans']

    @action(detail=True, methods=['post'])
    def register_scan(self, request, pk=None):
        """Enregistre un scan pour un QR Code (traçabilité)."""
        qr_code = self.get_object()

        with transaction.atomic():
            qr_code.nb_scans += 1
            qr_code.dernier_scan = timezone.now()
            qr_code.save()

            ScanHistory.objects.create(
                qr_code=qr_code,
                ip_address=request.META.get('REMOTE_ADDR'),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                source_page=request.data.get('source', '')
            )

        return Response({'status': 'scan registered', 'nb_scans': qr_code.nb_scans})

    @action(detail=False, methods=['get'])
    def sync_from_stock(self, request):
        """Récupère tous les lots des mouvements de stock pour créer les QR Codes manquants."""
        from stocks.models import MouvementStock

        # On récupère tous les lots uniques ayant eu une entrée en stock
        lots_stock = MouvementStock.objects.filter(type_mouvement='ENTREE').values('lot', 'matiere').distinct()

        created_count = 0
        for item in lots_stock:
            lot_number = item['lot']
            if not lot_number:
                continue

            # Vérifier si déjà existant
            if not QRCode.objects.filter(lot=lot_number).exists():
                url = f"https://arymak.ma/lot/{lot_number}"
                image_url = f"https://api.qrserver.com/v1/create-qr-code/?size=200x200&data={url}"

                QRCode.objects.create(
                    lot=lot_number,
                    matiere_premiere_id=item['matiere'],
                    url=url,
                    image_url=image_url
                )
                created_count += 1

        return Response({'status': 'success', 'created': created_count})

    @action(detail=False, methods=['post'], url_path='auto-generate')
    def auto_generate(self, request):
        """
        Génère automatiquement les QR Codes manquants à partir des mouvements
        d'ENTRÉE de stock. Un mouvement sans numéro de lot reçoit un lot
        auto-généré (LOT-<référence>-<AAAAMMJJ>-<id>) pour pouvoir être tracé.
        Réponse : 201 {"created": X, "skipped": Y, "errors": [...]}
        """
        from stocks.models import MouvementStock

        created, skipped, errors = 0, 0, []
        mouvements = (
            MouvementStock.objects.filter(type_mouvement=MouvementStock.ENTREE)
            .select_related('matiere')
            .order_by('date_mouvement', 'id')
        )

        for mv in mouvements:
            try:
                with transaction.atomic():
                    lot = (mv.lot or '').strip()
                    if not lot:
                        lot = f"LOT-{mv.matiere.reference}-{mv.date_mouvement:%Y%m%d}-{mv.id}"[:50]
                        mv.lot = lot
                        mv.save(update_fields=['lot'])

                    if QRCode.objects.filter(lot=lot).exists():
                        skipped += 1
                        continue

                    url = f"https://arymak.ma/lot/{lot}"
                    QRCode.objects.create(
                        lot=lot,
                        matiere_premiere=mv.matiere,
                        url=url,
                        image_url=f"https://api.qrserver.com/v1/create-qr-code/?size=200x200&data={quote(url, safe='')}",
                    )
                    created += 1
            except Exception as exc:
                errors.append({'mouvement': mv.id, 'error': str(exc)})

        return Response({'created': created, 'skipped': skipped, 'errors': errors}, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'])
    def operations_par_lot(self, request):
        """Récupère toutes les opérations pour un lot donné."""
        lot = request.query_params.get('lot')
        if not lot:
            return Response({'error': 'Paramètre lot requis'}, status=status.HTTP_400_BAD_REQUEST)

        # Le lot est stocké dans QRCode, on passe par le ForeignKey
        scans = ScanHistory.objects.filter(qr_code__lot=lot).order_by('-timestamp')

        # Transformer en format d'opération
        operations = []
        for scan in scans:
            operations.append({
                'id': scan.id,
                'date': scan.timestamp.strftime('%Y-%m-%d %H:%M'),
                'operation': f'Scan QR Code',
                'lot': scan.qr_code.lot if scan.qr_code else lot,
                'acteur': scan.user_agent[:20] if scan.user_agent else 'Système',
                'hash': scan.qr_code.lot if scan.qr_code else lot
            })

        return Response({'operations': operations})

    @action(detail=False, methods=['get'])
    def verifier_preuve(self, request):
        """Vérifie si un hash/empreinte existe dans la traçabilité."""
        hash_operation = request.query_params.get('hash')
        if not hash_operation:
            return Response({'error': 'Paramètre hash requis'}, status=status.HTTP_400_BAD_REQUEST)

        # Dans une implémentation blockchain réelle, on vérifierait le hash sur le contrat
        # Ici on vérifie dans la base de données si un QR code existe avec ce lot
        from .models import QRCode
        qr = QRCode.objects.filter(lot=hash_operation).first()

        if qr:
            # Trouver les scans associés à ce QR code
            scans = ScanHistory.objects.filter(qr_code=qr).order_by('-timestamp')
            dernier_scan = scans.first()

            return Response({
                'existe': True,
                'opId': 0,  # À implémenter avec blockchain
                'lot': qr.lot,
                'timestamp': qr.date_generation.strftime('%Y-%m-%d %H:%M:%S'),
                'acteur': 'Système',
                'dernier_scan': dernier_scan.timestamp.strftime('%Y-%m-%d %H:%M:%S') if dernier_scan else '',
                'nb_scans': qr.nb_scans,
            })

        # Vérifier aussi sur les livraisons
        from deliveries.models import Livraison
        livraison = Livraison.objects.filter(reference_livraison=hash_operation).first()
        if livraison:
            return Response({
                'existe': True,
                'opId': 0,
                'lot': livraison.matiere_premiere.reference if livraison.matiere_premiere else '',
                'timestamp': livraison.date_livraison.strftime('%Y-%m-%d %H:%M:%S'),
                'acteur': livraison.transporteur,
            })

        return Response({'existe': False, 'opId': 0, 'lot': '', 'timestamp': '', 'acteur': ''})


class ScanHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    """Liste des scans (lecture seule)."""
    queryset = ScanHistory.objects.all().select_related('qr_code__matiere_premiere')
    serializer_class = ScanHistorySerializer
