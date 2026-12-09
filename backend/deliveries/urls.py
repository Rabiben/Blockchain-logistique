"""Routes de l'application deliveries (préfixe /api/)."""
from rest_framework.routers import DefaultRouter

from .views import LivraisonViewSet

router = DefaultRouter()
router.register("livraisons", LivraisonViewSet, basename="livraison")

urlpatterns = router.urls
