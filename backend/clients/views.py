from rest_framework import viewsets
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny

from .models import Client
from .serializers import ClientSerializer


class ClientPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100


class ClientViewSet(viewsets.ModelViewSet):
    """
    CRUD complet des clients.

    - GET    /clients/            liste (pagination, ?search=, ?ordering=)
    - POST   /clients/            ajout
    - GET    /clients/{id}/       détail
    - PUT    /clients/{id}/       modification complète
    - PATCH  /clients/{id}/       modification partielle
    - DELETE /clients/{id}/       suppression
    """

    queryset = Client.objects.all()
    serializer_class = ClientSerializer
    pagination_class = ClientPagination
    # La connexion du frontend est fictive pour l'instant (pas encore d'authentification
    # Django) : l'API reste ouverte. Quand l'authentification existera, remplacer par
    # [IsAuthenticated].
    permission_classes = [AllowAny]
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ["nom", "prenom", "entreprise", "telephone", "email", "adresse"]
    ordering_fields = ["nom", "prenom", "entreprise", "email", "created_at"]
    ordering = ["nom", "prenom"]

