import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('stocks', '0003_alter_mouvementstock_quantite'),
    ]

    operations = [
        migrations.CreateModel(
            name='QRCode',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('lot', models.CharField(max_length=50, unique=True, verbose_name='Numéro de lot')),
                ('url', models.URLField(max_length=255, verbose_name='URL du QR Code')),
                ('image_url', models.CharField(blank=True, max_length=255, verbose_name="URL de l'image QR Code")),
                ('date_generation', models.DateTimeField(auto_now_add=True)),
                ('dernier_scan', models.DateTimeField(blank=True, null=True)),
                ('nb_scans', models.IntegerField(default=0)),
                ('matiere_premiere', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='qr_codes', to='stocks.matierepremiere', verbose_name='Matière première')),
            ],
            options={
                'verbose_name': 'QR Code de lot',
                'verbose_name_plural': 'QR Codes de lots',
                'ordering': ['-date_generation'],
            },
        ),
        migrations.CreateModel(
            name='ScanHistory',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('timestamp', models.DateTimeField(auto_now_add=True)),
                ('ip_address', models.GenericIPAddressField(blank=True, null=True)),
                ('user_agent', models.TextField(blank=True)),
                ('source_page', models.CharField(blank=True, max_length=255)),
                ('qr_code', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='scans', to='tracking.qrcode', verbose_name='QR Code')),
            ],
            options={
                'verbose_name': 'Historique de scan',
                'verbose_name_plural': 'Historiques de scan',
                'ordering': ['-timestamp'],
            },
        ),
    ]
