import hashlib
from rest_framework import serializers
from .models import QRCode, ScanHistory, Notification


class QRCodeSerializer(serializers.ModelSerializer):
    matiere_nom = serializers.CharField(source='matiere_premiere.nom', read_only=True)
    entrepot = serializers.CharField(source='matiere_premiere.entrepot', read_only=True)
    quantite = serializers.DecimalField(source='matiere_premiere.quantite', max_digits=12, decimal_places=3, read_only=True)
    unite = serializers.CharField(source='matiere_premiere.unite', read_only=True)

    class Meta:
        model = QRCode
        fields = [
            'id', 'lot', 'matiere_premiere', 'matiere_nom', 'entrepot',
            'quantite', 'unite', 'url', 'image_url', 'date_generation',
            'dernier_scan', 'nb_scans'
        ]
        read_only_fields = ['id', 'date_generation', 'dernier_scan', 'nb_scans']


class ScanHistorySerializer(serializers.ModelSerializer):
    lot = serializers.CharField(source='qr_code.lot', read_only=True)
    matiere_nom = serializers.CharField(source='qr_code.matiere_premiere.nom', read_only=True)
    empreinte = serializers.SerializerMethodField()

    class Meta:
        model = ScanHistory
        fields = ['id', 'qr_code', 'lot', 'matiere_nom', 'timestamp', 'source_page', 'empreinte']

    def get_empreinte(self, obj):
        brut = f"{obj.qr_code.lot}|{obj.timestamp.isoformat()}|{obj.id}"
        return "0x" + hashlib.sha256(brut.encode()).hexdigest()[:12] + "…"


class NotificationSerializer(serializers.ModelSerializer):
    matiere_premiere_nom = serializers.CharField(source='matiere_premiere.nom', read_only=True)

    class Meta:
        model = Notification
        fields = [
            'id', 'matiere_premiere', 'matiere_premiere_nom', 'message',
            'niveau', 'date_creation', 'est_lu'
        ]
        read_only_fields = ['id', 'date_creation']
