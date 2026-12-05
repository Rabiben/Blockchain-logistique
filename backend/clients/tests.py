from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Client


def donnees_client(**surcharge):
    donnees = {
        "nom": "Alaoui",
        "prenom": "Youssef",
        "entreprise": "Atlas Conseil",
        "telephone": "+212 6 12 34 56 78",
        "email": "youssef.alaoui@example.com",
        "adresse": "12 rue Mohammed V, Marrakech",
    }
    donnees.update(surcharge)
    return donnees


class ClientModelTests(APITestCase):
    def test_str(self):
        client = Client.objects.create(**donnees_client())
        self.assertEqual(str(client), "Youssef Alaoui")

    def test_email_normalise_a_l_enregistrement(self):
        client = Client.objects.create(**donnees_client(email="  Test@Example.COM "))
        self.assertEqual(client.email, "test@example.com")


class ClientAPITests(APITestCase):
    def setUp(self):
        self.url_liste = reverse("clients:client-list")

    def url_detail(self, pk):
        return reverse("clients:client-detail", args=[pk])

    # ---- Accès ----
    def test_api_accessible_sans_connexion(self):
        # Le frontend n'a pas encore d'authentification réelle.
        reponse = self.client.get(self.url_liste)
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)

    # ---- Ajout ----
    def test_creer_client(self):
        reponse = self.client.post(self.url_liste, donnees_client(), format="json")
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Client.objects.count(), 1)
        self.assertEqual(reponse.data["nom"], "Alaoui")
        self.assertIn("id", reponse.data)

    def test_creer_client_sans_entreprise_ni_adresse(self):
        donnees = donnees_client()
        del donnees["entreprise"], donnees["adresse"]
        reponse = self.client.post(self.url_liste, donnees, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)

    def test_creer_client_champs_obligatoires_manquants(self):
        reponse = self.client.post(self.url_liste, {}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        for champ in ("nom", "prenom", "telephone", "email"):
            self.assertIn(champ, reponse.data)

    def test_creer_client_email_invalide(self):
        reponse = self.client.post(
            self.url_liste, donnees_client(email="pas-un-email"), format="json"
        )
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", reponse.data)

    def test_creer_client_telephone_invalide(self):
        reponse = self.client.post(
            self.url_liste, donnees_client(telephone="abc"), format="json"
        )
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("telephone", reponse.data)

    def test_creer_client_email_en_double_insensible_a_la_casse(self):
        self.client.post(self.url_liste, donnees_client(), format="json")
        reponse = self.client.post(
            self.url_liste,
            donnees_client(email="YOUSSEF.ALAOUI@example.com"),
            format="json",
        )
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", reponse.data)
        self.assertEqual(Client.objects.count(), 1)

    # ---- Liste ----
    def test_liste_paginee(self):
        for i in range(12):
            Client.objects.create(
                **donnees_client(nom=f"Nom{i:02d}", email=f"c{i}@example.com")
            )
        reponse = self.client.get(self.url_liste)
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertEqual(reponse.data["count"], 12)
        self.assertEqual(len(reponse.data["results"]), 10)
        page2 = self.client.get(self.url_liste, {"page": 2})
        self.assertEqual(len(page2.data["results"]), 2)

    def test_liste_taille_de_page_personnalisee(self):
        for i in range(5):
            Client.objects.create(**donnees_client(email=f"c{i}@example.com"))
        reponse = self.client.get(self.url_liste, {"page_size": 2})
        self.assertEqual(len(reponse.data["results"]), 2)

    def test_liste_vide(self):
        reponse = self.client.get(self.url_liste)
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertEqual(reponse.data["count"], 0)

    # ---- Détail ----
    def test_detail_client(self):
        client = Client.objects.create(**donnees_client())
        reponse = self.client.get(self.url_detail(client.pk))
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertEqual(reponse.data["email"], "youssef.alaoui@example.com")

    def test_detail_client_inexistant(self):
        reponse = self.client.get(self.url_detail(9999))
        self.assertEqual(reponse.status_code, status.HTTP_404_NOT_FOUND)

    # ---- Modification ----
    def test_modifier_client_put(self):
        client = Client.objects.create(**donnees_client())
        nouvelles = donnees_client(entreprise="Nouvelle SARL", telephone="0612345678")
        reponse = self.client.put(self.url_detail(client.pk), nouvelles, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        client.refresh_from_db()
        self.assertEqual(client.entreprise, "Nouvelle SARL")
        self.assertEqual(client.telephone, "0612345678")

    def test_modifier_client_patch(self):
        client = Client.objects.create(**donnees_client())
        reponse = self.client.patch(
            self.url_detail(client.pk), {"adresse": "Casablanca"}, format="json"
        )
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        client.refresh_from_db()
        self.assertEqual(client.adresse, "Casablanca")
        self.assertEqual(client.nom, "Alaoui")  # inchangé

    def test_modifier_client_garde_son_propre_email(self):
        client = Client.objects.create(**donnees_client())
        reponse = self.client.put(
            self.url_detail(client.pk), donnees_client(nom="Autre"), format="json"
        )
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)

    def test_modifier_client_email_deja_pris(self):
        Client.objects.create(**donnees_client())
        autre = Client.objects.create(**donnees_client(email="autre@example.com"))
        reponse = self.client.patch(
            self.url_detail(autre.pk),
            {"email": "youssef.alaoui@example.com"},
            format="json",
        )
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_modifier_client_inexistant(self):
        reponse = self.client.patch(self.url_detail(9999), {"nom": "X"}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_404_NOT_FOUND)

    # ---- Suppression ----
    def test_supprimer_client(self):
        client = Client.objects.create(**donnees_client())
        reponse = self.client.delete(self.url_detail(client.pk))
        self.assertEqual(reponse.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Client.objects.filter(pk=client.pk).exists())

    def test_supprimer_client_inexistant(self):
        reponse = self.client.delete(self.url_detail(9999))
        self.assertEqual(reponse.status_code, status.HTTP_404_NOT_FOUND)

    # ---- Recherche et tri ----
    def _creer_jeu_de_donnees(self):
        Client.objects.create(**donnees_client())
        Client.objects.create(
            **donnees_client(
                nom="Benani",
                prenom="Salma",
                entreprise="Sahara Tech",
                telephone="0522000000",
                email="salma@sahara.ma",
                adresse="Casablanca",
            )
        )
        Client.objects.create(
            **donnees_client(
                nom="Cherkaoui",
                prenom="Omar",
                entreprise="Atlas Conseil",
                telephone="0537111111",
                email="omar@atlas.ma",
                adresse="Rabat",
            )
        )

    def test_recherche_par_nom(self):
        self._creer_jeu_de_donnees()
        reponse = self.client.get(self.url_liste, {"search": "Benani"})
        self.assertEqual(reponse.data["count"], 1)
        self.assertEqual(reponse.data["results"][0]["prenom"], "Salma")

    def test_recherche_par_entreprise(self):
        self._creer_jeu_de_donnees()
        reponse = self.client.get(self.url_liste, {"search": "Atlas"})
        self.assertEqual(reponse.data["count"], 2)

    def test_recherche_par_email(self):
        self._creer_jeu_de_donnees()
        reponse = self.client.get(self.url_liste, {"search": "sahara.ma"})
        self.assertEqual(reponse.data["count"], 1)

    def test_recherche_par_telephone(self):
        self._creer_jeu_de_donnees()
        reponse = self.client.get(self.url_liste, {"search": "0537"})
        self.assertEqual(reponse.data["count"], 1)

    def test_recherche_insensible_a_la_casse(self):
        self._creer_jeu_de_donnees()
        reponse = self.client.get(self.url_liste, {"search": "casablanca"})
        self.assertEqual(reponse.data["count"], 1)

    def test_recherche_sans_resultat(self):
        self._creer_jeu_de_donnees()
        reponse = self.client.get(self.url_liste, {"search": "zzzzz"})
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertEqual(reponse.data["count"], 0)

    def test_tri_par_defaut_par_nom(self):
        self._creer_jeu_de_donnees()
        reponse = self.client.get(self.url_liste)
        noms = [c["nom"] for c in reponse.data["results"]]
        self.assertEqual(noms, ["Alaoui", "Benani", "Cherkaoui"])

    def test_tri_decroissant(self):
        self._creer_jeu_de_donnees()
        reponse = self.client.get(self.url_liste, {"ordering": "-nom"})
        noms = [c["nom"] for c in reponse.data["results"]]
        self.assertEqual(noms, ["Cherkaoui", "Benani", "Alaoui"])
