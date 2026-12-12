from django.contrib import admin
from .models import MatierePremiere, MouvementStock


@admin.register(MatierePremiere)
class MatierePremiereAdmin(admin.ModelAdmin):
    list_display = ("nom", "reference", "quantite", "unite", "fournisseur", "entrepot", "seuil_alerte")
    search_fields = ("nom", "reference", "fournisseur", "entrepot")
    list_filter = ("unite", "entrepot")


@admin.register(MouvementStock)
class MouvementStockAdmin(admin.ModelAdmin):
    list_display = ("matiere", "type_mouvement", "quantite", "date_mouvement")
    list_filter = ("type_mouvement", "date_mouvement")
    search_fields = ("matiere__nom", "matiere__reference")
    readonly_fields = ("date_mouvement",)
