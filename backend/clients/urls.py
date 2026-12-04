"""Personne 2 : routes de l'application clients (préfixe /api/)."""
from rest_framework.routers import DefaultRouter

router = DefaultRouter()
# Exemple : router.register("clients", MonViewSet, basename="clients")

urlpatterns = router.urls
