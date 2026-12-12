"""Personne 4 : vues de l'API des livraisons (préfixe /api/livraisons/)."""
from rest_framework import filters, pagination, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from . import services
from .models import Livraison
from .permissions import LivraisonPermission, get_acteur
from .serializers import (AnnulationSerializer, LivraisonHistoriqueSerializer, LivraisonSerializer,
                          ReceptionSerializer)


class LivraisonPagination(pagination.PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100


class LivraisonViewSet(viewsets.ModelViewSet):
    """
    CRUD des livraisons + actions du workflow.

    - GET/POST   /livraisons/                 liste (?search= ?statut= ?matiere_premiere= ?entrepot_destination= ?ordering=) / création
    - GET/PUT/PATCH/DELETE /livraisons/{id}/  détail / modification / suppression
    - POST /livraisons/{id}/envoyer/          EN_PREPARATION -> EN_TRANSIT (sortie du stock source)
    - POST /livraisons/{id}/arrivee/          EN_TRANSIT -> EN_ATTENTE
    - POST /livraisons/{id}/reception/        EN_ATTENTE -> REÇUE   {quantite_acceptee, commentaires}
    - POST /livraisons/{id}/valider/          REÇUE -> VALIDEE
    - POST /livraisons/{id}/annuler/          -> ANNULEE            {raison}
    - GET  /livraisons/{id}/historique/       timeline
    - GET  /livraisons/kpis/                  indicateurs du tableau de bord
    Rôle (dev) : en-tête X-Role ; utilisateur : en-tête X-User (voir permissions.py).
    """

    serializer_class = LivraisonSerializer
    permission_classes = [LivraisonPermission]
    pagination_class = LivraisonPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["reference_livraison", "fournisseur", "destinataire", "transporteur", "numero_affaire",
                     "numero_connaissement", "numero_bon_livraison", "matiere_premiere__nom",
                     "entrepot_source", "entrepot_destination"]
    ordering_fields = ["created_at", "date_livraison", "date_prevue", "quantite_livree", "statut", "reference_livraison"]
    ordering = ["-created_at", "-id"]

    def get_queryset(self):
        qs = Livraison.objects.select_related("matiere_premiere").prefetch_related("historique")
        p = self.request.query_params
        for champ in ("statut", "matiere_premiere", "mode_transport", "entrepot_source", "entrepot_destination"):
            if p.get(champ):
                qs = qs.filter(**{champ: p[champ]})
        return qs

    # --------------------------------------------------------------- suppression
    def destroy(self, request, *args, **kwargs):
        livraison = self.get_object()
        if livraison.statut not in (Livraison.EN_PREPARATION, Livraison.ANNULEE):
            raise ValidationError({"detail": "Seules les livraisons « En préparation » ou « Annulées » "
                                             "peuvent être supprimées (traçabilité du stock)."})
        return super().destroy(request, *args, **kwargs)

    # --------------------------------------------------------------- workflow
    def _executer(self, operation, *args):
        try:
            livraison, alertes = operation(*args)
        except services.LivraisonError as e:
            raise ValidationError({"detail": str(e)})
        livraison = self.get_queryset().get(pk=livraison.pk)
        data = self.get_serializer(livraison).data
        return Response({"livraison": data, "alertes": alertes})

    @action(detail=True, methods=["post"])
    def envoyer(self, request, pk=None):
        return self._executer(services.envoyer_pour_transport, self.get_object().pk, get_acteur(request))

    @action(detail=True, methods=["post"])
    def arrivee(self, request, pk=None):
        return self._executer(services.confirmer_arrivee, self.get_object().pk, get_acteur(request))

    @action(detail=True, methods=["post"])
    def reception(self, request, pk=None):
        s = ReceptionSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        return self._executer(services.confirm_reception, self.get_object().pk,
                              s.validated_data["quantite_acceptee"], s.validated_data["commentaires"],
                              get_acteur(request))

    @action(detail=True, methods=["post"])
    def valider(self, request, pk=None):
        return self._executer(services.valider_livraison, self.get_object().pk, get_acteur(request))

    @action(detail=True, methods=["post"])
    def annuler(self, request, pk=None):
        s = AnnulationSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        return self._executer(services.annuler_livraison, self.get_object().pk,
                              s.validated_data["raison"], get_acteur(request))

    # --------------------------------------------------------------- lecture
    @action(detail=True, methods=["get"])
    def historique(self, request, pk=None):
        return Response(LivraisonHistoriqueSerializer(self.get_object().historique.all(), many=True).data)

    @action(detail=False, methods=["get"])
    def kpis(self, request):
        return Response(services.calculer_kpis())
