from datetime import timedelta
from decimal import Decimal

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from stocks.models import MatierePremiere, MouvementStock

from .models import Livraison

URL = "/api/livraisons/"


class BaseLivraisonTest(TestCase):
    def setUp(self):
        self.api = APIClient()
        self.matiere = MatierePremiere.objects.create(
            nom="Acier", reference="MAT-001", quantite=Decimal("100.000"), unite="kg",
            fournisseur="Fournisseur A", entrepot="Casablanca", seuil_alerte=Decimal("10.000"))

    def payload(self, **extra):
        data = {
            "matiere_premiere": self.matiere.pk, "destinataire": "Usine Tanger", "transporteur": "Transport Atlas",
            "quantite_livree": "40.000", "entrepot_destination": "Tanger", "mode_transport": "Route",
            "cout_transport": "500", "frais_accessoires": "50",
        }
        data.update(extra)
        return data

    def creer(self, **extra):
        r = self.api.post(URL, self.payload(**extra), format="json")
        self.assertEqual(r.status_code, 201, r.data)
        return r.data

    def action(self, pk, nom, data=None, **headers):
        return self.api.post(f"{URL}{pk}/{nom}/", data or {}, format="json", **headers)

    def stock(self, entrepot):
        return MatierePremiere.objects.get(nom="Acier", entrepot=entrepot).quantite


class CrudTests(BaseLivraisonTest):
    def test_creation_valeurs_par_defaut(self):
        d = self.creer()
        self.assertEqual(d["statut"], "EN_PREPARATION")
        self.assertTrue(d["reference_livraison"].startswith(f"LIV-{timezone.now().year}-"))
        self.assertEqual(d["unite"], "kg")
        self.assertEqual(d["entrepot_source"], "Casablanca")
        self.assertEqual(d["fournisseur"], "Fournisseur A")
        self.assertEqual(d["nom_fournisseur"], "Fournisseur A")
        self.assertEqual(Decimal(d["cout_total"]), Decimal("550"))
        self.assertEqual(d["historique"][0]["action"], "CREATION")
        # la création ne touche pas au stock
        self.assertEqual(self.stock("Casablanca"), Decimal("100"))

    def test_references_incrementales(self):
        a, b = self.creer(), self.creer()
        self.assertNotEqual(a["reference_livraison"], b["reference_livraison"])
        self.assertTrue(b["reference_livraison"].endswith("0002"))

    def test_reference_dupliquee_refusee(self):
        self.creer(reference_livraison="LIV-X")
        r = self.api.post(URL, self.payload(reference_livraison="LIV-X"), format="json")
        self.assertEqual(r.status_code, 400)

    def test_lister_filtrer_chercher_detail(self):
        a = self.creer(transporteur="Rapido")
        self.creer()
        self.action(a["id"], "envoyer")
        liste = self.api.get(URL).data["results"]
        self.assertEqual(len(liste), 2)
        self.assertEqual(len(self.api.get(URL + "?statut=EN_TRANSIT").data["results"]), 1)
        self.assertEqual(len(self.api.get(URL + "?search=Rapido").data["results"]), 1)
        self.assertEqual(self.api.get(f"{URL}{a['id']}/").data["id"], a["id"])

    def test_modification_put(self):
        d = self.creer()
        r = self.api.put(f"{URL}{d['id']}/", self.payload(quantite_livree="25.000", commentaires="ok"), format="json")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(Decimal(r.data["quantite_livree"]), Decimal("25"))
        self.assertEqual(r.data["historique"][-1]["action"], "MODIFICATION")

    def test_statut_non_modifiable_par_put(self):
        d = self.creer()
        r = self.api.patch(f"{URL}{d['id']}/", {"statut": "VALIDEE"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["statut"], "EN_PREPARATION")

    def test_suppression_en_preparation(self):
        d = self.creer()
        self.assertEqual(self.api.delete(f"{URL}{d['id']}/").status_code, 204)

    def test_suppression_interdite_apres_expedition(self):
        d = self.creer()
        self.action(d["id"], "envoyer")
        self.assertEqual(self.api.delete(f"{URL}{d['id']}/").status_code, 400)
        self.assertTrue(Livraison.objects.filter(pk=d["id"]).exists())


class ValidationTests(BaseLivraisonTest):
    def err(self, **extra):
        r = self.api.post(URL, self.payload(**extra), format="json")
        self.assertEqual(r.status_code, 400, r.data)
        return r.data

    def test_stock_insuffisant(self):
        self.assertIn("quantite_livree", self.err(quantite_livree="500"))

    def test_quantite_nulle_ou_negative(self):
        self.assertIn("quantite_livree", self.err(quantite_livree="0"))
        self.assertIn("quantite_livree", self.err(quantite_livree="-3"))

    def test_entrepot_source_incoherent(self):
        self.assertIn("entrepot_source", self.err(entrepot_source="Agadir"))

    def test_unite_incoherente(self):
        self.assertIn("unite", self.err(unite="tonne"))

    def test_source_egale_destination(self):
        self.assertIn("entrepot_destination", self.err(entrepot_destination="casablanca"))

    def test_date_prevue_dans_le_passe(self):
        self.assertIn("date_prevue", self.err(date_prevue=(timezone.now() - timedelta(days=2)).isoformat()))

    def test_poids_net_superieur_brut(self):
        self.assertIn("poids_net", self.err(poids_brut="10", poids_net="12"))

    def test_documents_joints_doit_etre_objet(self):
        self.assertIn("documents_joints", self.err(documents_joints=["a.pdf"]))

    def test_champs_verrouilles_apres_expedition(self):
        d = self.creer()
        self.action(d["id"], "envoyer")
        r = self.api.patch(f"{URL}{d['id']}/", {"quantite_livree": "10"}, format="json")
        self.assertEqual(r.status_code, 400)
        r = self.api.patch(f"{URL}{d['id']}/", {"commentaires": "retard route"}, format="json")
        self.assertEqual(r.status_code, 200)


class WorkflowStockTests(BaseLivraisonTest):
    def test_cycle_complet_et_integrite_du_stock(self):
        d = self.creer()
        pk = d["id"]

        r = self.action(pk, "envoyer")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data["livraison"]["statut"], "EN_TRANSIT")
        self.assertEqual(self.stock("Casablanca"), Decimal("60"))
        self.assertFalse(MatierePremiere.objects.filter(nom="Acier", entrepot="Tanger").exists())

        self.assertEqual(self.action(pk, "arrivee").data["livraison"]["statut"], "EN_ATTENTE")

        r = self.action(pk, "reception", {"quantite_acceptee": "40", "commentaires": "RAS"})
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data["livraison"]["statut"], "REÇUE")
        self.assertIsNotNone(r.data["livraison"]["date_reception"])
        self.assertEqual(self.stock("Casablanca"), Decimal("60"))
        self.assertEqual(self.stock("Tanger"), Decimal("40"))
        # le stock total est conservé
        total = sum(m.quantite for m in MatierePremiere.objects.filter(nom="Acier"))
        self.assertEqual(total, Decimal("100"))

        self.assertEqual(self.action(pk, "valider").data["livraison"]["statut"], "VALIDEE")

        # traçabilité : 1 sortie + 1 entrée, liées à la référence de livraison
        mouvements = MouvementStock.objects.filter(lot=d["reference_livraison"])
        self.assertEqual(sorted(m.type_mouvement for m in mouvements), ["ENTREE", "SORTIE"])
        actions = [h["action"] for h in self.api.get(f"{URL}{pk}/historique/").data]
        self.assertEqual(actions, ["CREATION", "EXPEDITION", "ARRIVEE", "RECEPTION", "VALIDATION"])

    def test_reception_partielle_cree_une_reclamation(self):
        d = self.creer()
        self.action(d["id"], "envoyer")
        self.action(d["id"], "arrivee")
        r = self.action(d["id"], "reception", {"quantite_acceptee": "35"})
        self.assertEqual(Decimal(r.data["livraison"]["ecart_quantite"]), Decimal("5"))
        self.assertEqual(self.stock("Tanger"), Decimal("35"))
        actions = [h["action"] for h in r.data["livraison"]["historique"]]
        self.assertIn("RECLAMATION", actions)

    def test_reception_quantite_superieure_refusee(self):
        d = self.creer()
        self.action(d["id"], "envoyer")
        self.action(d["id"], "arrivee")
        r = self.action(d["id"], "reception", {"quantite_acceptee": "41"})
        self.assertEqual(r.status_code, 400)
        self.assertEqual(Livraison.objects.get(pk=d["id"]).statut, "EN_ATTENTE")
        self.assertFalse(MatierePremiere.objects.filter(entrepot="Tanger").exists())

    def test_reception_dans_entrepot_existant(self):
        MatierePremiere.objects.create(nom="Acier", reference="MAT-TNG", quantite=Decimal("5"), unite="kg",
                                       entrepot="Tanger")
        d = self.creer()
        for a in ("envoyer", "arrivee"):
            self.action(d["id"], a)
        self.action(d["id"], "reception", {"quantite_acceptee": "40"})
        self.assertEqual(MatierePremiere.objects.get(reference="MAT-TNG").quantite, Decimal("45"))
        self.assertEqual(MatierePremiere.objects.filter(nom="Acier").count(), 2)

    def test_transitions_interdites(self):
        d = self.creer()
        self.assertEqual(self.action(d["id"], "arrivee").status_code, 400)
        self.assertEqual(self.action(d["id"], "reception", {"quantite_acceptee": "1"}).status_code, 400)
        self.assertEqual(self.action(d["id"], "valider").status_code, 400)
        self.action(d["id"], "envoyer")
        self.assertEqual(self.action(d["id"], "envoyer").status_code, 400)  # pas de double sortie
        self.assertEqual(self.stock("Casablanca"), Decimal("60"))

    def test_envoi_refuse_si_stock_entre_temps_insuffisant(self):
        d = self.creer(quantite_livree="90")
        MatierePremiere.objects.filter(pk=self.matiere.pk).update(quantite=Decimal("20"))
        r = self.action(d["id"], "envoyer")
        self.assertEqual(r.status_code, 400)
        self.assertEqual(Livraison.objects.get(pk=d["id"]).statut, "EN_PREPARATION")
        self.assertEqual(self.stock("Casablanca"), Decimal("20"))

    def test_alerte_stock_faible(self):
        d = self.creer(quantite_livree="95")
        r = self.action(d["id"], "envoyer")
        self.assertTrue(r.data["alertes"])
        self.assertIn("Stock faible", r.data["alertes"][0])

    def test_annulation_avant_expedition_ne_touche_pas_au_stock(self):
        d = self.creer()
        r = self.action(d["id"], "annuler", {"raison": "Commande annulée"})
        self.assertEqual(r.data["livraison"]["statut"], "ANNULEE")
        self.assertEqual(self.stock("Casablanca"), Decimal("100"))
        self.assertEqual(MouvementStock.objects.count(), 0)

    def test_annulation_en_transit_remet_le_stock(self):
        d = self.creer()
        self.action(d["id"], "envoyer")
        self.assertEqual(self.stock("Casablanca"), Decimal("60"))
        self.action(d["id"], "annuler", {"raison": "Camion en panne"})
        self.assertEqual(self.stock("Casablanca"), Decimal("100"))
        self.assertEqual(MouvementStock.objects.filter(type_mouvement="ENTREE").count(), 1)

    def test_annulation_sans_raison_ou_apres_reception_refusee(self):
        d = self.creer()
        self.assertEqual(self.action(d["id"], "annuler", {}).status_code, 400)
        for a in ("envoyer", "arrivee"):
            self.action(d["id"], a)
        self.action(d["id"], "reception", {"quantite_acceptee": "40"})
        self.assertEqual(self.action(d["id"], "annuler", {"raison": "trop tard"}).status_code, 400)

    def test_livraison_terminee_non_modifiable(self):
        d = self.creer()
        self.action(d["id"], "annuler", {"raison": "x"})
        r = self.api.patch(f"{URL}{d['id']}/", {"commentaires": "y"}, format="json")
        self.assertEqual(r.status_code, 400)


class PermissionTests(BaseLivraisonTest):
    def test_roles(self):
        # Transporteur : voit mais ne crée pas
        r = self.api.post(URL, self.payload(), format="json", HTTP_X_ROLE="Transporteur")
        self.assertEqual(r.status_code, 403)
        self.assertEqual(self.api.get(URL, HTTP_X_ROLE="Transporteur").status_code, 200)

        d = self.creer()  # rôle par défaut (Admin en développement)
        # Transporteur : peut expédier, pas valider ni supprimer
        self.assertEqual(self.action(d["id"], "envoyer", HTTP_X_ROLE="Transporteur").status_code, 200)
        self.assertEqual(self.action(d["id"], "valider", HTTP_X_ROLE="Transporteur").status_code, 403)
        self.assertEqual(self.api.delete(f"{URL}{d['id']}/", HTTP_X_ROLE="Transporteur").status_code, 403)

    def test_role_inconnu_refuse(self):
        self.assertEqual(self.api.get(URL, HTTP_X_ROLE="Pirate").status_code, 403)

    def test_acteur_journalise(self):
        d = self.api.post(URL, self.payload(), format="json", HTTP_X_USER="Yasmine",
                          HTTP_X_ROLE="Manager Logistique").data
        self.assertEqual(d["created_by"], "Yasmine")
        self.assertEqual(d["historique"][0]["acteur"], "Yasmine")


class KpiTests(BaseLivraisonTest):
    def test_kpis(self):
        now = timezone.now()
        # une livraison à l'heure et complète, une en retard, une annulée, une en retard non reçue
        a = self.creer(date_prevue=(now + timedelta(days=5)).isoformat())
        b = self.creer(date_prevue=(now + timedelta(days=5)).isoformat(), mode_transport="Mer")
        c = self.creer()
        e = self.creer(date_prevue=(now + timedelta(days=5)).isoformat())
        for x in (a, b):
            for act in ("envoyer", "arrivee"):
                self.action(x["id"], act)
        self.action(a["id"], "reception", {"quantite_acceptee": "40"})
        self.action(b["id"], "reception", {"quantite_acceptee": "30"})  # incomplète -> pas OTIF
        self.action(c["id"], "annuler", {"raison": "test"})
        Livraison.objects.filter(pk=e["id"]).update(date_prevue=now - timedelta(days=1))

        k = self.api.get(URL + "kpis/").data
        self.assertEqual(k["total"], 4)
        self.assertEqual(k["par_statut"]["REÇUE"], 2)
        self.assertEqual(k["taux_reussite"], round(2 / 3 * 100, 1))
        self.assertEqual(k["otif"], 50.0)
        self.assertEqual(k["nombre_en_retard"], 1)
        self.assertEqual(k["en_cours"], 1)
        self.assertEqual({m["mode_transport"] for m in k["par_mode_transport"]}, {"Route", "Mer"})
        self.assertEqual(len(k["par_mois"]), 1)
        self.assertIsNotNone(k["delai_moyen_jours"])

    def test_kpis_base_vide(self):
        k = self.api.get(URL + "kpis/").data
        self.assertEqual(k["total"], 0)
        self.assertIsNone(k["taux_reussite"])
        self.assertIsNone(k["otif"])
