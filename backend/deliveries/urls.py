"""Personne 4 : routes de l'application deliveries (préfixe /api/)."""
from rest_framework.routers import DefaultRouter

router = DefaultRouter()
# Exemple : router.register("deliveries", MonViewSet, basename="deliveries")

urlpatterns = router.urls
