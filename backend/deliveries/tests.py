from decimal import Decimal

from django.test import TestCase
from rest_framework.test import APIClient

from stocks.models import MatierePremiere, MouvementStock

from .models import Livraison


class LivraisonsAPITests(TestCase):
    def setUp(self):
        self.api = APIClient()
        self.matiere = MatierePremiere.objects.create(
            nom="Acier", reference="MAT-001", quantite=Decimal("100.000"), unite="kg",
            fournisseur="Fournisseur Test", entrepot="Casablanca")
        self.payload = {
            "matiere_premiere": self.matiere.pk, "reference_livraison": "LIV-001",
            "fournisseur": "Fournisseur Test", "destinataire": "Usine Marrakech", "transporteur": "TransMaroc",
            "quantite_livree": "30.000", "unite": "kg", "entrepot_source": "Casablanca",
            "entrepot_destination": "Marrakech", "mode_transport": "Route",
            "cout_transport": "500.000", "frais_accessoires": "50.000",
        }

    def creer(self, **extra):
        r = self.api.post("/api/livraisons/", {**self.payload, **extra}, format="json")
        return r

    def stock(self):
        self.matiere.refresh_from_db()
        return self.matiere.quantite

    def test_creation_calcule_cout_total_et_statut(self):
        r = self.creer()
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data["statut"], "EN_PREPARATION")
        self.assertEqual(Decimal(r.data["cout_total"]), Decimal("550.000"))
        self.assertEqual(self.stock(), Decimal("100.000"))  # la création ne touche pas au stock

    def test_statut_non_modifiable_par_post(self):
        r = self.creer(statut="VALIDEE")
        self.assertEqual(r.data["statut"], "EN_PREPARATION")

    def test_quantite_superieure_au_stock_refusee(self):
        self.assertEqual(self.creer(quantite_livree="500.000").status_code, 400)

    def test_memes_entrepots_refuses(self):
        self.assertEqual(self.creer(entrepot_destination="Casablanca").status_code, 400)

    def test_liste_detail_modification_suppression(self):
        pk = self.creer().data["id"]
        self.assertEqual(self.api.get("/api/livraisons/").status_code, 200)
        self.assertEqual(self.api.get(f"/api/livraisons/{pk}/").status_code, 200)
        r = self.api.put(f"/api/livraisons/{pk}/", {**self.payload, "transporteur": "Autre"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["transporteur"], "Autre")
        self.assertEqual(self.api.delete(f"/api/livraisons/{pk}/").status_code, 204)

    def test_workflow_complet_met_a_jour_le_stock(self):
        pk = self.creer().data["id"]
        self.assertEqual(self.api.post(f"/api/livraisons/{pk}/envoyer/").status_code, 200)
        self.assertEqual(self.stock(), Decimal("70.000"))
        self.assertEqual(self.api.post(f"/api/livraisons/{pk}/confirmer-arrivee/").status_code, 200)
        r = self.api.post(f"/api/livraisons/{pk}/receptionner/", {"quantite_acceptee": "28.000"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["statut"], "REÇUE")
        self.assertEqual(self.stock(), Decimal("100.000"))  # 70 + 28 reçus + 2 refusés retournés
        self.assertEqual(self.api.post(f"/api/livraisons/{pk}/valider/").data["statut"], "VALIDEE")
        self.assertEqual(MouvementStock.objects.count(), 3)  # sortie, entrée, retour

    def test_transition_interdite(self):
        pk = self.creer().data["id"]
        self.assertEqual(self.api.post(f"/api/livraisons/{pk}/valider/").status_code, 400)
        self.assertEqual(self.api.post(f"/api/livraisons/{pk}/receptionner/",
                                       {"quantite_acceptee": "1"}, format="json").status_code, 400)

    def test_quantite_acceptee_superieure_refusee(self):
        pk = self.creer().data["id"]
        self.api.post(f"/api/livraisons/{pk}/envoyer/")
        self.api.post(f"/api/livraisons/{pk}/confirmer-arrivee/")
        r = self.api.post(f"/api/livraisons/{pk}/receptionner/", {"quantite_acceptee": "99"}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_annulation_en_transit_remet_le_stock(self):
        pk = self.creer().data["id"]
        self.api.post(f"/api/livraisons/{pk}/envoyer/")
        self.assertEqual(self.stock(), Decimal("70.000"))
        r = self.api.post(f"/api/livraisons/{pk}/annuler/", {"raison": "Client absent"}, format="json")
        self.assertEqual(r.data["statut"], "ANNULEE")
        self.assertEqual(self.stock(), Decimal("100.000"))

    def test_suppression_interdite_apres_expedition(self):
        pk = self.creer().data["id"]
        self.api.post(f"/api/livraisons/{pk}/envoyer/")
        self.assertEqual(self.api.delete(f"/api/livraisons/{pk}/").status_code, 400)

    def test_modification_interdite_apres_expedition(self):
        pk = self.creer().data["id"]
        self.api.post(f"/api/livraisons/{pk}/envoyer/")
        r = self.api.put(f"/api/livraisons/{pk}/", {**self.payload, "transporteur": "X"}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_filtre_par_statut(self):
        self.creer()
        self.assertEqual(self.api.get("/api/livraisons/?statut=VALIDEE").data["count"], 0)
        self.assertEqual(self.api.get("/api/livraisons/?statut=EN_PREPARATION").data["count"], 1)
