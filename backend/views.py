from datetime import timedelta

from rest_framework import viewsets, filters, pagination
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.db.models import Count, F, Sum, Q
from django.utils import timezone
from .models import MatierePremiere, MouvementStock
from .serializers import MatierePremiereSerializer, MouvementStockSerializer

class StockPagination(pagination.PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100

class MatierePremiereViewSet(viewsets.ModelViewSet):
    queryset = MatierePremiere.objects.all()
    serializer_class = MatierePremiereSerializer
    permission_classes = [AllowAny]
    pagination_class = StockPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["nom", "reference", "fournisseur", "entrepot"]
    ordering_fields = ["nom", "quantite", "date_creation"]
    ordering = ["nom"]

    @action(detail=False, methods=["get"], url_path="kpis")
    def kpis(self, request):
        """KPIs réels pour l'écran 'Gestion de l'Inventaire'.

        * total_references        : nombre de références de matières premières
        * total_quantite          : quantité physique totale en stock
        * entrees_30j / sorties_30j : volumes de mouvements sur 30 jours
        * variation_mensuelle     : % d'évolution de la quantité entre le 1er
          et aujourd'hui
        * alertes_stock           : lignes sous/seuil (rupture ou critique)
        """
        maintenant = timezone.now()
        debut_mois = maintenant.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        il_y_a_30j = maintenant - timedelta(days=30)

        totaux = MatierePremiere.objects.aggregate(
            nb_references=Count("id"),
            total=Sum("quantite"),
        )

        movements_30d = MouvementStock.objects.filter(date_mouvement__gte=il_y_a_30j)
        entrees_30j = movements_30d.filter(type_mouvement=MouvementStock.ENTREE).aggregate(v=Sum("quantite"))["v"] or 0
        sorties_30j = movements_30d.filter(type_mouvement=MouvementStock.SORTIE).aggregate(v=Sum("quantite"))["v"] or 0

        # Variation mensuelle : quantités créées ce mois (mouvements ENTREE - SORTIE)
        mouvements_mois = movements_30d.filter(date_mouvement__gte=debut_mois)
        variation = (mouvements_mois.filter(type_mouvement=MouvementStock.ENTREE).aggregate(v=Sum("quantite"))["v"] or 0) \
                  - (mouvements_mois.filter(type_mouvement=MouvementStock.SORTIE).aggregate(v=Sum("quantite"))["v"] or 0)

        # Alertes stock bas : quantité <= seuil (rupture si <= 0)
        sous_seuil = MatierePremiere.objects.filter(quantite__lte=F("seuil_alerte"))
        alertes = (sous_seuil.order_by("quantite")
                   .values("id", "nom", "reference", "entrepot", "quantite", "seuil_alerte", "unite"))
        alertes_count = sous_seuil.count()

        return Response({
            "total_references": totaux["nb_references"] or 0,
            "total_quantite": str(totaux["total"] or 0),
            "entrees_30j": str(entrees_30j),
            "sorties_30j": str(sorties_30j),
            "variation_mensuelle": str(variation),
            "alertes_stock": alertes_count,
            "detail_alertes": list(alertes[:10]),
        })

class MouvementStockViewSet(viewsets.ModelViewSet):
    queryset = MouvementStock.objects.select_related("matiere").all()
    serializer_class = MouvementStockSerializer
    permission_classes = [AllowAny]
    pagination_class = StockPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["matiere", "type_mouvement"]
    ordering_fields = ["date_mouvement"]
    ordering = ["-date_mouvement"]
