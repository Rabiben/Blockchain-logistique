"""Routes REST de l'application stocks (préfixe /api/)."""
from rest_framework.routers import DefaultRouter
from .views import MatierePremiereViewSet, MouvementStockViewSet

router = DefaultRouter()
router.register("matieres-premieres", MatierePremiereViewSet, basename="matiere-premiere")
router.register("mouvements-stock", MouvementStockViewSet, basename="mouvement-stock")
urlpatterns = router.urls
