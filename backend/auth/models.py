from django.contrib.auth.models import AbstractUser
from django.db import models

class CustomUser(AbstractUser):
    """
    Custom user model with role-based access control.
    Uses Django's built-in User model fields plus a role field.
    """
    ROLES = [
        ('Admin', 'Admin'),
        ('Manager Logistique', 'Manager Logistique'),
        ('Responsable Entrepôt', 'Responsable Entrepôt'),
        ('Transporteur', 'Transporteur'),
        ('Approbateur', 'Approbateur'),
    ]

    ROLE_CHOICES = [
        ('Admin', 'Admin - Full access'),
        ('Manager Logistique', 'Manager Logistique - Manage logistics operations'),
        ('Responsable Entrepôt', 'Responsable Entrepôt - Warehouse operations'),
        ('Transporteur', 'Transporteur - Transport operations'),
        ('Approbateur', 'Approbateur - Approval operations'),
    ]

    role = models.CharField(max_length=50, choices=ROLE_CHOICES, default='Admin')

    class Meta:
        verbose_name = 'User'
        verbose_name_plural = 'Users'

    def __str__(self):
        return f"{self.username} ({self.role})"