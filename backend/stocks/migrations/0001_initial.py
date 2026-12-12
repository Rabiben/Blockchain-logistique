# Generated for SmartChain-Lite stocks module.
import django.core.validators
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True
    dependencies = []
    operations = [
        migrations.CreateModel(
            name="MatierePremiere",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("nom", models.CharField(max_length=150)),
                ("reference", models.CharField(max_length=50, unique=True)),
                ("description", models.TextField(blank=True)),
                ("quantite", models.DecimalField(decimal_places=3, default=0, max_digits=12, validators=[django.core.validators.MinValueValidator(0)])),
                ("unite", models.CharField(default="unité", max_length=30)),
                ("date_reception", models.DateField(blank=True, null=True)),
                ("fournisseur", models.CharField(blank=True, max_length=150)),
                ("date_creation", models.DateTimeField(auto_now_add=True)),
                ("date_modification", models.DateTimeField(auto_now=True)),
            ],
            options={"verbose_name": "Matière première", "verbose_name_plural": "Matières premières", "ordering": ["nom"]},
        ),
        migrations.CreateModel(
            name="MouvementStock",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("type_mouvement", models.CharField(choices=[("ENTREE", "Entrée"), ("SORTIE", "Sortie")], max_length=10)),
                ("quantite", models.DecimalField(decimal_places=3, max_digits=12, validators=[django.core.validators.MinValueValidator(0.001)])),
                ("date_mouvement", models.DateTimeField(auto_now_add=True)),
                ("commentaire", models.CharField(blank=True, max_length=255)),
                ("matiere", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="mouvements", to="stocks.matierepremiere")),
            ],
            options={"verbose_name": "Mouvement de stock", "verbose_name_plural": "Mouvements de stock", "ordering": ["-date_mouvement", "-id"]},
        ),
    ]
