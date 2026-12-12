from django.db import models
from decimal import Decimal
from django.core.validators import MinValueValidator
from django.utils import timezone


class QRCode(models.Model):
    """QR Code pour un lot de matière première - personne 5"""
    lot = models.CharField(max_length=50, unique=True, verbose_name="Numéro de lot")
    matiere_premiere = models.ForeignKey(
        'stocks.MatierePremiere',
        on_delete=models.PROTECT,
        related_name='qr_codes',
        verbose_name="Matière première"
    )
    url = models.URLField(max_length=255, verbose_name="URL du QR Code")
    image_url = models.CharField(max_length=255, blank=True, verbose_name="URL de l'image QR Code")
    date_generation = models.DateTimeField(auto_now_add=True)
    dernier_scan = models.DateTimeField(null=True, blank=True)
    nb_scans = models.IntegerField(default=0)

    class Meta:
        verbose_name = "QR Code de lot"
        verbose_name_plural = "QR Codes de lots"
        ordering = ['-date_generation']

    def __str__(self):
        return f"QR-{self.lot} - {self.matiere_premiere.nom}"


class ScanHistory(models.Model):
    """Historique des scans d'un QR Code - partie traçabilité"""
    qr_code = models.ForeignKey(
        QRCode,
        on_delete=models.CASCADE,
        related_name='scans',
        verbose_name="QR Code"
    )
    timestamp = models.DateTimeField(auto_now_add=True)
    ip_address = models.GenericIPAddressField(blank=True, null=True)
    user_agent = models.TextField(blank=True)
    source_page = models.CharField(max_length=255, blank=True)

    class Meta:
        verbose_name = "Historique de scan"
        verbose_name_plural = "Historiques de scan"
        ordering = ['-timestamp']

    def __str__(self):
        return f"Scan {self.qr_code.lot} - {self.timestamp}"


class Notification(models.Model):
    """Notifications de suivi traçabilité."""
    NOTIFICATION_CHOICES = [
        ('info', 'Information'),
        ('warning', 'Avertissement'),
        ('error', 'Erreur'),
        ('success', 'Succès'),
    ]

    matiere_premiere = models.ForeignKey(
        'stocks.MatierePremiere',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='notifications',
        verbose_name="Matière première"
    )
    message = models.TextField(verbose_name="Message")
    niveau = models.CharField(
        max_length=20,
        choices=NOTIFICATION_CHOICES,
        default='info',
        verbose_name="Niveau"
    )
    date_creation = models.DateTimeField(auto_now_add=True)
    est_lu = models.BooleanField(default=False, verbose_name="Lu")

    class Meta:
        verbose_name = "Notification"
        verbose_name_plural = "Notifications"
        ordering = ['-date_creation']

    def __str__(self):
        return f"[{self.niveau}] {self.message[:50]}"
