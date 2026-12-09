from django.contrib import admin

from .models import Livraison


@admin.register(Livraison)
class LivraisonAdmin(admin.ModelAdmin):
    list_display = ("reference_livraison", "matiere_premiere", "quantite_livree", "statut", "transporteur", "created_at")
    list_filter = ("statut", "mode_transport")
    search_fields = ("reference_livraison", "fournisseur", "destinataire")
