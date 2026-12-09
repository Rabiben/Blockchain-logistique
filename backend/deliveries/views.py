"""Personne 4 : API des livraisons (CRUD + actions du workflow)."""
from rest_framework import filters, pagination, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from . import services
from .models import Livraison
from .serializers import LivraisonSerializer


class LivraisonPagination(pagination.PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100


class ReceptionSerializer(serializers.Serializer):
    quantite_acceptee = serializers.DecimalField(max_digits=12, decimal_places=3)
    commentaires = serializers.CharField(required=False, allow_blank=True, default="")


class AnnulationSerializer(serializers.Serializer):
    raison = serializers.CharField(required=False, allow_blank=True, default="")


class LivraisonViewSet(viewsets.ModelViewSet):
    """
    - GET    /api/livraisons/                       liste (?search=, ?statut=, ?ordering=)
    - POST   /api/livraisons/                       création
    - GET    /api/livraisons/{id}/                  détail
    - PUT    /api/livraisons/{id}/                  modification (statut « En préparation » seulement)
    - DELETE /api/livraisons/{id}/                  suppression (statut « En préparation » ou « Annulée »)
    - POST   /api/livraisons/{id}/envoyer/          départ : sortie du stock
    - POST   /api/livraisons/{id}/confirmer-arrivee/
    - POST   /api/livraisons/{id}/receptionner/     {quantite_acceptee, commentaires}
    - POST   /api/livraisons/{id}/valider/
    - POST   /api/livraisons/{id}/annuler/          {raison}
    """

    queryset = Livraison.objects.select_related("matiere_premiere").all()
    serializer_class = LivraisonSerializer
    permission_classes = [AllowAny]  # comme les autres modules : pas encore d'authentification
    pagination_class = LivraisonPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["reference_livraison", "fournisseur", "destinataire", "transporteur",
                     "entrepot_source", "entrepot_destination", "matiere_premiere__nom"]
    ordering_fields = ["created_at", "date_reception", "statut", "reference_livraison"]
    ordering = ["-created_at"]

    def get_queryset(self):
        qs = super().get_queryset()
        statut = self.request.query_params.get("statut")
        return qs.filter(statut=statut) if statut else qs

    def destroy(self, request, *args, **kwargs):
        livraison = self.get_object()
        if livraison.statut not in (Livraison.EN_PREPARATION, Livraison.ANNULEE):
            raise serializers.ValidationError("Seule une livraison en préparation ou annulée peut être supprimée.")
        return super().destroy(request, *args, **kwargs)

    def _reponse(self, livraison):
        return Response(self.get_serializer(livraison).data)

    @action(detail=True, methods=["post"], url_path="envoyer")
    def envoyer(self, request, pk=None):
        return self._reponse(services.envoyer_pour_transport(self.get_object().pk))

    @action(detail=True, methods=["post"], url_path="confirmer-arrivee")
    def confirmer_arrivee(self, request, pk=None):
        return self._reponse(services.confirmer_arrivee(self.get_object().pk))

    @action(detail=True, methods=["post"], url_path="receptionner")
    def receptionner(self, request, pk=None):
        s = ReceptionSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        return self._reponse(services.confirm_reception(
            self.get_object().pk, s.validated_data["quantite_acceptee"], s.validated_data["commentaires"]))

    @action(detail=True, methods=["post"], url_path="valider")
    def valider(self, request, pk=None):
        return self._reponse(services.valider_livraison(self.get_object().pk))

    @action(detail=True, methods=["post"], url_path="annuler")
    def annuler(self, request, pk=None):
        s = AnnulationSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        return self._reponse(services.annuler_livraison(self.get_object().pk, s.validated_data["raison"]))
