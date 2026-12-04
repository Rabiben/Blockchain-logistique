"""Personne 3 : routes de l'application stocks (préfixe /api/)."""
from rest_framework.routers import DefaultRouter

router = DefaultRouter()
# Exemple : router.register("stocks", MonViewSet, basename="stocks")

urlpatterns = router.urls
