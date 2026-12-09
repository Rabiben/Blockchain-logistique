"""Personne 4 : serializers DRF des livraisons."""
from rest_framework import serializers

from .models import Livraison


class LivraisonSerializer(serializers.ModelSerializer):
    # Champs calculés en lecture seule
    quantite_disponible = serializers.DecimalField(
        source="matiere_premiere.quantite", max_digits=12, decimal_places=3, read_only=True)
    cout_total = serializers.DecimalField(max_digits=12, decimal_places=3, read_only=True)
    nom_fournisseur = serializers.CharField(source="matiere_premiere.fournisseur", read_only=True)
    matiere_nom = serializers.CharField(source="matiere_premiere.nom", read_only=True)
    statut_label = serializers.CharField(source="get_statut_display", read_only=True)

    class Meta:
        model = Livraison
        fields = "__all__"
        # Le statut et la quantité acceptée ne changent que par les actions du workflow.
        read_only_fields = ("statut", "quantite_acceptee", "date_livraison", "date_reception",
                            "created_at", "updated_at")

    def validate(self, data):
        if self.instance and self.instance.statut != Livraison.EN_PREPARATION:
            raise serializers.ValidationError(
                "Une livraison déjà expédiée ou clôturée ne peut plus être modifiée.")
        source = data.get("entrepot_source", getattr(self.instance, "entrepot_source", None))
        dest = data.get("entrepot_destination", getattr(self.instance, "entrepot_destination", None))
        if source and dest and source.strip().lower() == dest.strip().lower():
            raise serializers.ValidationError("L'entrepôt source et l'entrepôt de destination doivent être différents.")
        matiere = data.get("matiere_premiere", getattr(self.instance, "matiere_premiere", None))
        quantite = data.get("quantite_livree", getattr(self.instance, "quantite_livree", None))
        if matiere and quantite and quantite > matiere.quantite:
            raise serializers.ValidationError(
                {"quantite_livree": f"Stock insuffisant. Disponible : {matiere.quantite} {matiere.unite}"})
        brut, net = data.get("poids_brut"), data.get("poids_net")
        if brut is not None and net is not None and net > brut:
            raise serializers.ValidationError({"poids_net": "Le poids net ne peut pas dépasser le poids brut."})
        return data
