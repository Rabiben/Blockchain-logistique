from django.core.validators import RegexValidator
from django.db import models

validateur_telephone = RegexValidator(
    regex=r"^\+?[0-9\s\-().]{6,20}$",
    message="Numéro de téléphone invalide (ex. : +212 6 12 34 56 78).",
)


class Client(models.Model):
    nom = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    entreprise = models.CharField(max_length=150, blank=True)
    telephone = models.CharField(max_length=20, validators=[validateur_telephone])
    email = models.EmailField(unique=True)
    adresse = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["nom", "prenom"]
        verbose_name = "client"
        verbose_name_plural = "clients"

    def save(self, *args, **kwargs):
        # Email toujours enregistré en minuscules, sans espaces.
        self.email = self.email.strip().lower()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.prenom} {self.nom}"
