"""Personne 5 : routes de l'application tracking (préfixe /api/)."""
from rest_framework.routers import DefaultRouter

router = DefaultRouter()
# Exemple : router.register("tracking", MonViewSet, basename="tracking")

urlpatterns = router.urls
