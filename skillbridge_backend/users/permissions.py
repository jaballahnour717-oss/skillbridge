"""
users/permissions.py — Permissions personnalisées
"""

from rest_framework import permissions


class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Autoriser uniquement au propriétaire de modifier son objet.
    En lecture seule pour les autres.
    """
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        # obj peut être un FreelanceProfile ou ClientProfile
        owner = getattr(obj, 'user', obj)
        return owner == request.user


class IsFreelance(permissions.BasePermission):
    """Réservé aux freelances"""
    message = "Seuls les freelances peuvent effectuer cette action."

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            request.user.role == 'freelance'
        )


class IsClient(permissions.BasePermission):
    """Réservé aux clients"""
    message = "Seuls les clients peuvent effectuer cette action."

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            request.user.role == 'client'
        )