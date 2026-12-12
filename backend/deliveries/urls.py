"""Personne 4 : routes de l'application deliveries (préfixe /api/)."""
from rest_framework.routers import DefaultRouter

from .views import LivraisonViewSet

app_name = "deliveries"

router = DefaultRouter()
router.register(r"livraisons", LivraisonViewSet, basename="livraison")

urlpatterns = router.urls
