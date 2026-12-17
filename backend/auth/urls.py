from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    RegisterView, CustomTokenObtainPairView, MeView, LogoutView
)

urlpatterns = [
    # Authentication endpoints
    path('login/', CustomTokenObtainPairView.as_view({'post': 'create'}), name='token_obtain_pair'),
    path('logout/', LogoutView.as_view({'post': 'create'}), name='auth_logout'),
    path('refresh/', TokenRefreshView.as_view({'post': 'create'}), name='token_refresh'),

    # User management
    path('register/', RegisterView.as_view({'post': 'create'}), name='auth_register'),
    path('me/', MeView.as_view({'get': 'retrieve'}), name='auth_me'),
]