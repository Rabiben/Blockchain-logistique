from rest_framework import status, generics, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ViewSet
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import CustomUser
from .serializers import (
    UserSerializer, UserDetailSerializer,
    CustomTokenObtainPairSerializer
)


class RegisterView(generics.CreateAPIView):
    """
    API endpoint for user registration.
    POST /api/auth/register/
    """
    queryset = CustomUser.objects.all()
    permission_classes = [permissions.AllowAny]
    serializer_class = UserSerializer


class CustomTokenObtainPairView(TokenObtainPairView):
    """
    API endpoint for obtaining JWT tokens.
    POST /api/auth/login/
    Body: {"username": "...", "password": "..."}
    Returns: {"refresh": "...", "access": "...", "user": {...}}
    """
    serializer_class = CustomTokenObtainPairSerializer


class CustomTokenRefreshView(TokenRefreshView):
    """
    API endpoint for refreshing JWT tokens.
    POST /api/auth/refresh/
    Body: {"refresh": "..."}
    Returns: {"access": "..."}
    """
    pass


class MeView(generics.RetrieveAPIView):
    """
    API endpoint to get current user info.
    GET /api/auth/me/
    Requires authentication.
    Returns: {"id": ..., "username": ..., "email": ..., "role": ...}
    """
    queryset = CustomUser.objects.all()
    serializer_class = UserDetailSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class LogoutView(ViewSet):
    """
    API endpoint for logout (token blacklisting).
    POST /api/auth/logout/
    Body: {"refresh": "..."}
    Note: For proper logout, you need to implement token blacklisting.
    This is a simple version that just returns success.
    """
    permission_classes = [permissions.IsAuthenticated]

    def create(self, request):
        # In a production environment, you would blacklist the refresh token
        # For now, this is a simple logout response
        return Response(
            {"message": "Déconné réussi. Supprimez les tokens de votre stockage."},
            status=status.HTTP_205_RESET_CONTENT
        )


class AuthViewSet(ViewSet):
    """
    Combined authentication viewset for grouping all auth endpoints.
    """
    permission_classes = [permissions.AllowAny]


# For backwards compatibility and simpler URL routing
class AuthViews:
    register = RegisterView.as_view({'post': 'create'})
    token_obtain = CustomTokenObtainPairView.as_view({'post': 'create'})
    token_refresh = CustomTokenRefreshView.as_view({'post': 'create'})
    me = MeView.as_view({'get': 'retrieve'})
    logout = LogoutView.as_view({'post': 'create'})