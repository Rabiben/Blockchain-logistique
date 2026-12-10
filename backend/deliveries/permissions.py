"""Rôles et permissions de la partie livraisons.

L'authentification Django n'existe pas encore dans le projet (la connexion du frontend est
fictive). En attendant, le rôle est lu dans l'en-tête HTTP ``X-Role`` et l'utilisateur dans
``X-User``. Sans en-tête, le rôle par défaut est « Admin » (comportement actuel de l'API :
tout est ouvert). Quand l'authentification sera ajoutée, il suffira de modifier
``get_role`` et ``get_acteur`` ci-dessous.
"""
from rest_framework.permissions import BasePermission

VIEW, CREATE, APPROVE, VALIDATE, DELETE = (
    "livraison_view", "livraison_create", "livraison_approve", "livraison_validate", "livraison_delete",
)

ROLES = {
    "Admin": {VIEW, CREATE, APPROVE, VALIDATE, DELETE},
    "Manager Logistique": {VIEW, CREATE, APPROVE, VALIDATE, DELETE},
    "Responsable Entrepôt": {VIEW, CREATE, APPROVE},
    "Transporteur": {VIEW, APPROVE},
    "Approbateur": {VIEW, APPROVE, VALIDATE},
}
DEFAULT_ROLE = "Admin"

# Action du ViewSet -> permission nécessaire
ACTION_PERMISSIONS = {
    "list": VIEW, "retrieve": VIEW, "kpis": VIEW, "historique": VIEW,
    "create": CREATE, "update": CREATE, "partial_update": CREATE,
    "destroy": DELETE,
    "envoyer": APPROVE, "arrivee": APPROVE, "reception": APPROVE, "annuler": APPROVE,
    "valider": VALIDATE,
}


def get_role(request):
    return request.headers.get("X-Role", DEFAULT_ROLE).strip()


def get_acteur(request):
    return request.headers.get("X-User", "").strip() or get_role(request)


class LivraisonPermission(BasePermission):
    message = "Votre rôle n'autorise pas cette action sur les livraisons."

    def has_permission(self, request, view):
        permissions = ROLES.get(get_role(request), set())
        needed = ACTION_PERMISSIONS.get(getattr(view, "action", None), DELETE)
        return needed in permissions
