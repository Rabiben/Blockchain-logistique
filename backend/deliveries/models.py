"""Personne 4 : gestion des livraisons (entrée / sortie physique de matières premières
entre entrepôts), avec traçabilité complète des changements d'état."""
from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models

from stocks.models import MatierePremiere


class Livraison(models.Model):
    EN_PREPARATION = "EN_PREPARATION"
    EN_TRANSIT = "EN_TRANSIT"
    EN_ATTENTE = "EN_ATTENTE"
    RECUE = "REÇUE"
    VALIDEE = "VALIDEE"
    ANNULEE = "ANNULEE"

    STATUT_CHOICES = [
        (EN_PREPARATION, "En préparation"),
        (EN_TRANSIT, "En transit"),
        (EN_ATTENTE, "En attente de réception"),
        (RECUE, "Reçue"),
        (VALIDEE, "Validée"),
        (ANNULEE, "Annulée"),
    ]

    # Workflow : statut actuel -> statuts autorisés ensuite
    TRANSITIONS = {
        EN_PREPARATION: [EN_TRANSIT, ANNULEE],
        EN_TRANSIT: [EN_ATTENTE, ANNULEE],
        EN_ATTENTE: [RECUE, ANNULEE],
        RECUE: [VALIDEE],
        VALIDEE: [],
        ANNULEE: [],
    }
    # Statuts pour lesquels le stock source a déjà été décrémenté
    STOCK_SORTI = [EN_TRANSIT, EN_ATTENTE]

    # Référence à la matière première (stock de l'entrepôt source)
    matiere_premiere = models.ForeignKey(MatierePremiere, on_delete=models.PROTECT, related_name="livraisons")

    # Informations logistiques
    reference_livraison = models.CharField(max_length=100, unique=True)
    date_livraison = models.DateTimeField(auto_now_add=True)
    date_prevue = models.DateTimeField(null=True, blank=True)  # sert aux KPI OTIF et aux retards
    date_reception = models.DateTimeField(null=True, blank=True)

    # Parties impliquées
    fournisseur = models.CharField(max_length=150)
    destinataire = models.CharField(max_length=150)
    transporteur = models.CharField(max_length=100)

    # Quantités et unités
    quantite_livree = models.DecimalField(max_digits=12, decimal_places=3, validators=[MinValueValidator(Decimal("0.001"))])
    quantite_acceptee = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True,
                                            validators=[MinValueValidator(Decimal("0"))])
    unite = models.CharField(max_length=30)

    # Localisations
    entrepot_source = models.CharField(max_length=100)
    entrepot_destination = models.CharField(max_length=100)

    statut = models.CharField(max_length=20, choices=STATUT_CHOICES, default=EN_PREPARATION)

    # Transport et suivi
    numero_affaire = models.CharField(max_length=50, blank=True)
    numero_connaissement = models.CharField(max_length=50, blank=True)
    mode_transport = models.CharField(max_length=50)

    # Détails physiques
    poids_brut = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True)
    poids_net = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True)

    # Documents (métadonnées : nom, numéro, url...)
    numero_bon_livraison = models.CharField(max_length=100, blank=True)
    documents_joints = models.JSONField(blank=True, default=dict)

    # Informations financières
    cout_transport = models.DecimalField(max_digits=12, decimal_places=3, default=0)
    frais_accessoires = models.DecimalField(max_digits=12, decimal_places=3, default=0)

    # Commentaires et notes
    commentaires = models.TextField(blank=True)
    notes_interne = models.TextField(blank=True)

    # Métadonnées
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.CharField(max_length=100)

    class Meta:
        ordering = ["-created_at", "-id"]
        verbose_name = "Livraison"
        verbose_name_plural = "Livraisons"

    def __str__(self):
        return f"{self.reference_livraison} ({self.get_statut_display()})"

    @property
    def cout_total(self):
        return (self.cout_transport or Decimal("0")) + (self.frais_accessoires or Decimal("0"))

    @property
    def ecart_quantite(self):
        """Quantité livrée - quantité acceptée (None tant que la réception n'a pas eu lieu)."""
        if self.quantite_acceptee is None:
            return None
        return self.quantite_livree - self.quantite_acceptee


class LivraisonHistorique(models.Model):
    """Journal de toutes les actions sur une livraison (timeline + audit)."""
    livraison = models.ForeignKey(Livraison, on_delete=models.CASCADE, related_name="historique")
    date = models.DateTimeField(auto_now_add=True)
    action = models.CharField(max_length=50)
    ancien_statut = models.CharField(max_length=20, blank=True)
    nouveau_statut = models.CharField(max_length=20, blank=True)
    acteur = models.CharField(max_length=100, blank=True)
    details = models.TextField(blank=True)

    class Meta:
        ordering = ["date", "id"]
        verbose_name = "Historique de livraison"
        verbose_name_plural = "Historiques de livraison"

    def __str__(self):
        return f"{self.livraison.reference_livraison} - {self.action}"
