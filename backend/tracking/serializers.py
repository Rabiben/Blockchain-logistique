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
    class Meta:
        model = ScanHistory
        fields = '__all__'


class NotificationSerializer(serializers.ModelSerializer):
    matiere_premiere_nom = serializers.CharField(source='matiere_premiere.nom', read_only=True)

    class Meta:
        model = Notification
        fields = [
            'id', 'matiere_premiere', 'matiere_premiere_nom', 'message',
            'niveau', 'date_creation', 'est_lu'
        ]
        read_only_fields = ['id', 'date_creation']
