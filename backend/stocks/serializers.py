from django.db import transaction
from rest_framework import serializers
from .models import MatierePremiere, MouvementStock
from decimal import Decimal


class MatierePremiereSerializer(serializers.ModelSerializer):
    class Meta:
        model = MatierePremiere
        fields = "__all__"
        read_only_fields = ("date_creation", "date_modification")


class MouvementStockSerializer(serializers.ModelSerializer):
    matiere_nom = serializers.CharField(source="matiere.nom", read_only=True)
    matiere_reference = serializers.CharField(source="matiere.reference", read_only=True)

    class Meta:
        model = MouvementStock
        fields = ("id", "matiere", "matiere_nom", "matiere_reference", "type_mouvement", "quantite", "lot", "date_mouvement", "commentaire")
        read_only_fields = ("date_mouvement",)

    def validate_quantite(self, value):
        # Conversion stricte en Decimal pour éviter les avertissements de type
        try:
            quantite = Decimal(str(value))
        except (ValueError, TypeError):
            raise serializers.ValidationError("La quantité doit être un nombre valide.")

        # Validation minimale avec Decimal
        from django.core.validators import MinValueValidator
        validator = MinValueValidator(0.001)
        try:
            validator(quantite)
        except Exception as e:
            raise serializers.ValidationError(str(e))

        return value

    @transaction.atomic
    def create(self, validated_data):
        # Récupérer la matière avec un verrou pour éviter les accès concurrents
        matiere_pk = validated_data["matiere"].pk
        matiere = MatierePremiere.objects.select_for_update().get(pk=matiere_pk)

        quantite = Decimal(str(validated_data["quantite"]))
        type_mouv = validated_data["type_mouvement"]

        if type_mouv == MouvementStock.SORTIE:
            if matiere.quantite < quantite:
                raise serializers.ValidationError({"quantite": f"Stock insuffisant. Disponible: {matiere.quantite} {matiere.unite}"})
            matiere.quantite -= quantite
        elif type_mouv == MouvementStock.ENTREE:
            matiere.quantite += quantite

        matiere.save(update_fields=["quantite", "date_modification"])

        # On utilise déjà la matière mise à jour, on laisse validated_data tel quel
        # mais on s'assure qu'on ne passe pas doublement l'argument
        return super().create(validated_data)
