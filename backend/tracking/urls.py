from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import QRCodeViewSet, ScanHistoryViewSet

app_name = "tracking"

router = DefaultRouter()
router.register("qr-codes", QRCodeViewSet, basename="qr-code")
router.register("scan-history", ScanHistoryViewSet, basename="scan-history")

urlpatterns = router.urls

# Endpoints supplémentaires pour la traçabilité
urlpatterns += [
    path('operations-par-lot/', QRCodeViewSet.as_view({'get': 'operations_par_lot'}), name='operations-par-lot'),
    path('verifier-preuve/', QRCodeViewSet.as_view({'get': 'verifier_preuve'}), name='verifier-preuve'),
]
