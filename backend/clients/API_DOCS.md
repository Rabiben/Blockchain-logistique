# API Clients — Documentation

Module : `backend/clients/` · Python + Django REST Framework

## Installation

Le module est déjà déclaré dans `config/settings.py` (`"clients"`) et `config/urls.py` (`path("api/", include("clients.urls"))`). Depuis `backend/` :

```bash
python manage.py migrate      # crée la table clients_client (migration 0001 fournie)
python manage.py runserver
python manage.py test clients # 29 tests
```

## Modèle `Client`

| Champ        | Type          | Obligatoire | Remarques                                   |
|--------------|---------------|-------------|---------------------------------------------|
| `id`         | entier        | auto        | lecture seule                               |
| `nom`        | texte (100)   | oui         |                                             |
| `prenom`     | texte (100)   | oui         |                                             |
| `entreprise` | texte (150)   | non         |                                             |
| `telephone`  | texte (20)    | oui         | chiffres, espaces, `+ - ( )`, 6 à 20 car.   |
| `email`      | email         | oui         | unique (insensible à la casse), en minuscules |
| `adresse`    | texte long    | non         |                                             |
| `created_at` | date-heure    | auto        | lecture seule                               |
| `updated_at` | date-heure    | auto        | lecture seule                               |

## Authentification

Pour l'instant la connexion du frontend est fictive : l'API est donc **ouverte** (`AllowAny`). Quand l'authentification Django sera en place, remplacer `permission_classes` par `[IsAuthenticated]` dans `views.py` (et adapter le test `test_api_accessible_sans_connexion`).

## Endpoints

Base : `/api/clients/`

| Méthode | URL                  | Action                        | Succès |
|---------|----------------------|-------------------------------|--------|
| GET     | `/api/clients/`      | Liste (pagination, recherche, tri) | 200 |
| POST    | `/api/clients/`      | Ajouter un client             | 201    |
| GET     | `/api/clients/{id}/` | Détail d'un client            | 200    |
| PUT     | `/api/clients/{id}/` | Modifier (tous les champs)    | 200    |
| PATCH   | `/api/clients/{id}/` | Modifier (champs partiels)    | 200    |
| DELETE  | `/api/clients/{id}/` | Supprimer                     | 204    |

### Ajouter — `POST /api/clients/`

```json
{
  "nom": "Alaoui",
  "prenom": "Youssef",
  "entreprise": "Atlas Conseil",
  "telephone": "+212 6 12 34 56 78",
  "email": "youssef.alaoui@example.com",
  "adresse": "12 rue Mohammed V, Marrakech"
}
```

Réponse `201` :

```json
{
  "id": 1,
  "nom": "Alaoui",
  "prenom": "Youssef",
  "entreprise": "Atlas Conseil",
  "telephone": "+212 6 12 34 56 78",
  "email": "youssef.alaoui@example.com",
  "adresse": "12 rue Mohammed V, Marrakech",
  "created_at": "2026-12-04T10:00:00Z",
  "updated_at": "2026-12-04T10:00:00Z"
}
```

### Liste — `GET /api/clients/`

Paramètres de requête :

| Paramètre   | Exemple              | Description                                           |
|-------------|----------------------|-------------------------------------------------------|
| `search`    | `?search=atlas`      | Recherche (insensible à la casse) dans nom, prénom, entreprise, téléphone, email, adresse |
| `ordering`  | `?ordering=-nom`     | Tri ; préfixe `-` = décroissant. Champs : `nom`, `prenom`, `entreprise`, `email`, `created_at` |
| `page`      | `?page=2`            | Numéro de page (10 résultats par page par défaut)     |
| `page_size` | `?page_size=25`      | Taille de page (max 100)                              |

Réponse `200` :

```json
{
  "count": 1,
  "next": null,
  "previous": null,
  "results": [ { "id": 1, "nom": "Alaoui", "...": "..." } ]
}
```

### Rechercher un client

`GET /api/clients/?search=alaoui` — combinable avec `ordering` et `page`.

### Modifier — `PUT` / `PATCH /api/clients/{id}/`

`PUT` exige tous les champs obligatoires ; `PATCH` accepte seulement ceux à changer :

```json
{ "adresse": "Casablanca" }
```

### Supprimer — `DELETE /api/clients/{id}/`

Réponse `204` sans contenu.

## Erreurs

| Code | Cas                                               |
|------|---------------------------------------------------|
| 400  | Données invalides (champ manquant, email/téléphone invalide, email déjà utilisé) |
| 404  | Client introuvable                                |

Exemple de réponse `400` :

```json
{
  "email": ["Un client avec cet email existe déjà."],
  "telephone": ["Numéro de téléphone invalide (ex. : +212 6 12 34 56 78)."]
}
```

## Exemples curl

```bash
# Ajouter
curl -X POST http://localhost:8000/api/clients/ \
  -H "Content-Type: application/json" \
  -d '{"nom":"Alaoui","prenom":"Youssef","telephone":"0612345678","email":"y@example.com"}'

# Rechercher
curl "http://localhost:8000/api/clients/?search=alaoui"

# Modifier
curl -X PATCH http://localhost:8000/api/clients/1/ \
  -H "Content-Type: application/json" \
  -d '{"entreprise":"Nouvelle SARL"}'

# Supprimer
curl -X DELETE http://localhost:8000/api/clients/1/
```

## Tests

`tests.py` contient 29 tests : modèle, accès, ajout (valide, champs manquants, email/téléphone invalides, doublon), liste et pagination, détail, modification (PUT/PATCH, doublon, 404), suppression, recherche (nom, entreprise, email, téléphone, casse, aucun résultat) et tri.

```bash
python manage.py test clients
```
