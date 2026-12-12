"""Routes principales. Chaque application déclare ses propres routes dans son urls.py."""
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path

def health(request):
    """Test rapide : http://127.0.0.1:8000/api/health/"""
    return JsonResponse({"status": "ok", "project": "ARYMAK – Supply Chain"})

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health),
    path("api/", include("clients.urls")),
    path("api/", include("stocks.urls")),
    path("api/", include("deliveries.urls")),
    path("api/", include("tracking.urls")),
    path("api/matieres-premieres/", include("stocks.urls")),
]
