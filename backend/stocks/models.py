from django.core.validators import MinValueValidator
from django.db import models
from decimal import Decimal


class MatierePremiere(models.Model):
    nom = models.CharField(max_length=150)
    reference = models.CharField(max_length=50, unique=True)
    description = models.TextField(blank=True)
    quantite = models.DecimalField(max_digits=12, decimal_places=3, default=0, validators=[MinValueValidator(Decimal("0"))])
    unite = models.CharField(max_length=30, default="unité")
    fournisseur = models.CharField(max_length=150, blank=True)
    entrepot = models.CharField(max_length=100, default="Principal")
    seuil_alerte = models.DecimalField(max_digits=12, decimal_places=3, default=10.0)
    adapter = models.CharField(max_length=100, blank=True, help_text="Type ou identifiant de l'adaptateur")
    date_creation = models.DateTimeField(auto_now_add=True)
    date_modification = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["nom"]
        verbose_name = "Matière première"
        verbose_name_plural = "Matières premières"

    def __str__(self):
        return f"{self.reference} - {self.nom}"


class MouvementStock(models.Model):
    ENTREE = "ENTREE"
    SORTIE = "SORTIE"
    TYPES = [(ENTREE, "Entrée"), (SORTIE, "Sortie")]

    matiere = models.ForeignKey(MatierePremiere, on_delete=models.PROTECT, related_name="mouvements")
    type_mouvement = models.CharField(max_length=10, choices=TYPES)
    quantite = models.DecimalField(max_digits=12, decimal_places=3, validators=[MinValueValidator(Decimal("0.001"))])
    lot = models.CharField(max_length=50, blank=True)
    date_mouvement = models.DateTimeField(auto_now_add=True)
    commentaire = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ["-date_mouvement", "-id"]
        verbose_name = "Mouvement de stock"
        verbose_name_plural = "Mouvements de stock"

    def __str__(self):
        return f"{self.get_type_mouvement_display()} - {self.matiere.reference} ({self.quantite})"
