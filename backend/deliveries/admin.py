from django.contrib import admin

from .models import Livraison, LivraisonHistorique


class HistoriqueInline(admin.TabularInline):
    model = LivraisonHistorique
    extra = 0
    can_delete = False
    readonly_fields = ("date", "action", "ancien_statut", "nouveau_statut", "acteur", "details")


@admin.register(Livraison)
class LivraisonAdmin(admin.ModelAdmin):
    list_display = ("reference_livraison", "matiere_premiere", "quantite_livree", "unite", "entrepot_source",
                    "entrepot_destination", "statut", "date_prevue", "created_at")
    list_filter = ("statut", "mode_transport", "entrepot_destination")
    search_fields = ("reference_livraison", "fournisseur", "destinataire", "transporteur", "numero_affaire")
    readonly_fields = ("date_livraison", "created_at", "updated_at")
    inlines = [HistoriqueInline]
