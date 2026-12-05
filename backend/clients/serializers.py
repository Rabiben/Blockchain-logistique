from rest_framework import serializers

from .models import Client


class ClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = [
            "id",
            "nom",
            "prenom",
            "entreprise",
            "telephone",
            "email",
            "adresse",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
        # L'unicité de l'email est vérifiée dans validate_email (insensible à la casse).
        extra_kwargs = {"email": {"validators": []}}

    def validate_email(self, value):
        value = value.strip().lower()
        doublons = Client.objects.filter(email__iexact=value)
        if self.instance is not None:
            doublons = doublons.exclude(pk=self.instance.pk)
        if doublons.exists():
            raise serializers.ValidationError("Un client avec cet email existe déjà.")
        return value
