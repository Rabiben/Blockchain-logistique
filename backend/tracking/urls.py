from rest_framework.routers import DefaultRouter
from .views import QRCodeViewSet, ScanHistoryViewSet

router = DefaultRouter()
router.register("qr-codes", QRCodeViewSet, basename="qr-code")
router.register("scan-history", ScanHistoryViewSet, basename="scan-history")

urlpatterns = router.urls
