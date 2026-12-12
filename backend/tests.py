from datetime import date
from decimal import Decimal
from django.test import TestCase
from rest_framework.test import APIClient
from .models import MatierePremiere, MouvementStock


class StocksAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.matiere = MatierePremiere.objects.create(
            nom="Acier", reference="MAT-001", quantite=Decimal("10.000"),
            unite="kg", fournisseur="Fournisseur Test", entrepot="Principal", seuil_alerte=Decimal("5.000")
        )

    def test_lister_matieres(self):
        response = self.client.get("/api/matieres-premieres/")
        self.assertEqual(response.status_code, 200)
        results = response.data.get("results", response.data)
        self.assertEqual(results[0]["reference"], "MAT-001")

    def test_creer_matiere(self):
        response = self.client.post("/api/matieres-premieres/", {
            "nom": "Bois", "reference": "MAT-002", "quantite": "5.000", "unite": "m3",
            "description": "Bois brut", "fournisseur": "Fournisseur B", "entrepot": "Nord", "seuil_alerte": "2.000"
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertTrue(MatierePremiere.objects.filter(reference="MAT-002").exists())

    def test_entree_augmente_stock(self):
        response = self.client.post("/api/mouvements-stock/", {
            "matiere": self.matiere.pk, "type_mouvement": "ENTREE", "quantite": "3.000"
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.matiere.refresh_from_db()
        self.assertEqual(self.matiere.quantite, Decimal("13.000"))

    def test_sortie_diminue_stock(self):
        response = self.client.post("/api/mouvements-stock/", {
            "matiere": self.matiere.pk, "type_mouvement": "SORTIE", "quantite": "4.000"
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.matiere.refresh_from_db()
        self.assertEqual(self.matiere.quantite, Decimal("6.000"))

    def test_sortie_si_stock_insuffisant_refusee(self):
        response = self.client.post("/api/mouvements-stock/", {
            "matiere": self.matiere.pk, "type_mouvement": "SORTIE", "quantite": "20.000"
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.matiere.refresh_from_db()
        self.assertEqual(self.matiere.quantite, Decimal("10.000"))

    def test_historique_mouvements(self):
        self.client.post("/api/mouvements-stock/", {
            "matiere": self.matiere.pk, "type_mouvement": "ENTREE", "quantite": "2.000"
        }, format="json")
        response = self.client.get("/api/mouvements-stock/")
        self.assertEqual(response.status_code, 200)
        results = response.data.get("results", response.data)
        self.assertEqual(len(results), 1)
