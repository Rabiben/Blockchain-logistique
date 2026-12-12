"""Personne 4 : serializers DRF (conversion modèle <-> JSON) pour les livraisons."""
from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from stocks.models import MatierePremiere

from . import services
from .models import Livraison, LivraisonHistorique
from .permissions import get_acteur

# Champs qu'on ne peut plus modifier dès que la livraison a quitté l'état « En préparation »
# (sinon le stock déjà déplacé ne correspondrait plus à la livraison).
CHAMPS_VERROUILLES = ("matiere_premiere", "quantite_livree", "unite", "entrepot_source", "entrepot_destination")


class LivraisonHistoriqueSerializer(serializers.ModelSerializer):
    class Meta:
        model = LivraisonHistorique
        fields = ("id", "date", "action", "ancien_statut", "nouveau_statut", "acteur", "details")


class LivraisonSerializer(serializers.ModelSerializer):
    # Champs calculés en lecture seule
    quantite_disponible = serializers.SerializerMethodField()
    cout_total = serializers.DecimalField(max_digits=14, decimal_places=3, read_only=True)
    ecart_quantite = serializers.DecimalField(max_digits=12, decimal_places=3, read_only=True)
    nom_fournisseur = serializers.CharField(source="matiere_premiere.fournisseur", read_only=True)
    matiere_nom = serializers.CharField(source="matiere_premiere.nom", read_only=True)
    matiere_reference = serializers.CharField(source="matiere_premiere.reference", read_only=True)
    statut_libelle = serializers.CharField(source="get_statut_display", read_only=True)
    transitions_possibles = serializers.SerializerMethodField()
    historique = LivraisonHistoriqueSerializer(many=True, read_only=True)

    class Meta:
        model = Livraison
        fields = "__all__"
        read_only_fields = ("statut", "date_livraison", "date_reception", "quantite_acceptee",
                            "created_at", "updated_at")
        # Ces champs ont une valeur par défaut calculée à partir de la matière première / de l'acteur
        extra_kwargs = {
            "reference_livraison": {"required": False},
            "created_by": {"required": False},
            "unite": {"required": False},
            "entrepot_source": {"required": False},
            "fournisseur": {"required": False},
        }

    # --------------------------------------------------------------- champs calculés
    def get_quantite_disponible(self, obj):
        """Stock actuel de la matière dans l'entrepôt source."""
        return str(obj.matiere_premiere.quantite)

    def get_transitions_possibles(self, obj):
        return Livraison.TRANSITIONS.get(obj.statut, [])

    # --------------------------------------------------------------- validation
    def _acteur(self):
        request = self.context.get("request")
        return get_acteur(request) if request else "système"

    def validate_documents_joints(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("documents_joints doit être un objet JSON (ex. {\"bon\": \"BL-1.pdf\"}).")
        return value

    def validate(self, data):
        instance = self.instance

        def valeur(champ):
            if champ in data:
                return data[champ]
            return getattr(instance, champ, None) if instance else None

        matiere = valeur("matiere_premiere")
        if matiere is None:
            raise serializers.ValidationError({"matiere_premiere": "La matière première est obligatoire."})

        # Valeurs par défaut issues de la matière première (création uniquement)
        if instance is None:
            data.setdefault("unite", matiere.unite)
            data.setdefault("entrepot_source", matiere.entrepot)
            if not data.get("fournisseur"):
                data["fournisseur"] = matiere.fournisseur
            if not data.get("fournisseur"):
                raise serializers.ValidationError({"fournisseur": "Fournisseur obligatoire (aucun sur la matière première)."})
            if not data.get("created_by"):
                data["created_by"] = self._acteur()

        # Verrouillage après le départ de la marchandise
        if instance is not None:
            if instance.statut in (Livraison.VALIDEE, Livraison.ANNULEE):
                raise serializers.ValidationError("Une livraison validée ou annulée ne peut plus être modifiée.")
            if instance.statut != Livraison.EN_PREPARATION:
                modifies = [c for c in CHAMPS_VERROUILLES if c in data and data[c] != getattr(instance, c)]
                if modifies:
                    raise serializers.ValidationError(
                        {c: "Non modifiable une fois la livraison expédiée." for c in modifies})
            if "reference_livraison" in data and data["reference_livraison"] != instance.reference_livraison:
                raise serializers.ValidationError({"reference_livraison": "La référence ne peut pas être modifiée."})

        source, destination = valeur("entrepot_source"), valeur("entrepot_destination")
        unite, quantite = valeur("unite"), valeur("quantite_livree")
        erreurs = {}

        # Cohérence matière première <-> entrepôt / unité
        if (source or "").strip().lower() != matiere.entrepot.strip().lower():
            erreurs["entrepot_source"] = (f"La matière « {matiere.nom} » est stockée à l'entrepôt "
                                          f"« {matiere.entrepot} », pas « {source} ».")
        if (unite or "").strip().lower() != matiere.unite.strip().lower():
            erreurs["unite"] = f"L'unité doit être « {matiere.unite} » (celle de la matière première)."
        if (source or "").strip().lower() == (destination or "").strip().lower():
            erreurs["entrepot_destination"] = "L'entrepôt de destination doit être différent de la source."

        # Quantité : contrôle d'intégrité + disponibilité (tant que le stock n'est pas encore sorti)
        if quantite is not None and quantite <= 0:
            erreurs["quantite_livree"] = "La quantité livrée doit être supérieure à 0."
        elif (quantite is not None and "entrepot_source" not in erreurs
              and (instance is None or instance.statut == Livraison.EN_PREPARATION)):
            try:
                services.verifier_stock_disponible(matiere, quantite)
            except services.LivraisonError as e:
                erreurs["quantite_livree"] = str(e)

        # Dates
        maintenant = timezone.now()
        date_prevue = valeur("date_prevue")
        if instance is None and date_prevue and date_prevue < maintenant:
            erreurs["date_prevue"] = "La date prévue ne peut pas être dans le passé."
        if instance is not None and date_prevue and date_prevue < instance.date_livraison:
            erreurs["date_prevue"] = "La date prévue ne peut pas précéder la date de livraison."

        # Poids et coûts
        brut, net = valeur("poids_brut"), valeur("poids_net")
        if brut is not None and net is not None and net > brut:
            erreurs["poids_net"] = "Le poids net ne peut pas dépasser le poids brut."
        for champ in ("cout_transport", "frais_accessoires", "poids_brut", "poids_net"):
            v = valeur(champ)
            if v is not None and v < Decimal("0"):
                erreurs[champ] = "Valeur négative interdite."

        if erreurs:
            raise serializers.ValidationError(erreurs)
        return data

    # --------------------------------------------------------------- écriture
    @transaction.atomic
    def create(self, validated_data):
        if not validated_data.get("reference_livraison"):
            validated_data["reference_livraison"] = services.generer_reference()
        validated_data["statut"] = Livraison.EN_PREPARATION  # le workflow démarre toujours ici
        livraison = super().create(validated_data)
        services.journaliser(livraison, "CREATION", self._acteur(), "", livraison.statut,
                             f"{livraison.quantite_livree} {livraison.unite} de {livraison.matiere_premiere.nom} : "
                             f"{livraison.entrepot_source} → {livraison.entrepot_destination}")
        return livraison

    @transaction.atomic
    def update(self, instance, validated_data):
        instance = super().update(instance, validated_data)
        services.journaliser(instance, "MODIFICATION", self._acteur(), instance.statut, instance.statut,
                             "Champs modifiés : " + ", ".join(sorted(validated_data)))
        return instance


class ReceptionSerializer(serializers.Serializer):
    quantite_acceptee = serializers.DecimalField(max_digits=12, decimal_places=3, min_value=Decimal("0"))
    commentaires = serializers.CharField(required=False, allow_blank=True, default="")


class AnnulationSerializer(serializers.Serializer):
    raison = serializers.CharField(allow_blank=False)
