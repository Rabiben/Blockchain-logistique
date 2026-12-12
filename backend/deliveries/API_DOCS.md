# API Livraisons (Personne 4)

Base : `http://127.0.0.1:8000/api/livraisons/` — JSON, liste paginée (`?page=`, `?page_size=`).

## Endpoints

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/livraisons/` | Liste. Filtres : `?search=`, `?statut=`, `?matiere_premiere=`, `?mode_transport=`, `?entrepot_source=`, `?entrepot_destination=`, `?ordering=` |
| POST | `/livraisons/` | Création (statut initial `EN_PREPARATION`) |
| GET | `/livraisons/{id}/` | Détail (avec `historique`) |
| PUT / PATCH | `/livraisons/{id}/` | Modification |
| DELETE | `/livraisons/{id}/` | Suppression (seulement `EN_PREPARATION` ou `ANNULEE`) |
| POST | `/livraisons/{id}/envoyer/` | `EN_PREPARATION → EN_TRANSIT` : **sortie du stock source** |
| POST | `/livraisons/{id}/arrivee/` | `EN_TRANSIT → EN_ATTENTE` |
| POST | `/livraisons/{id}/reception/` | `EN_ATTENTE → REÇUE` : **entrée dans l'entrepôt destination**. Corps : `{"quantite_acceptee": "35", "commentaires": "..."}` |
| POST | `/livraisons/{id}/valider/` | `REÇUE → VALIDEE` |
| POST | `/livraisons/{id}/annuler/` | Annulation avant réception. Corps : `{"raison": "..."}` |
| GET | `/livraisons/{id}/historique/` | Timeline des actions |
| GET | `/livraisons/kpis/` | Indicateurs (voir plus bas) |

Les actions du workflow renvoient `{"livraison": {...}, "alertes": ["Stock faible : ..."]}`.
Erreurs métier : HTTP 400 `{"detail": "..."}` ; erreurs de champ : HTTP 400 `{"champ": ["..."]}` ; rôle insuffisant : HTTP 403.

## Workflow et stock

```
EN_PREPARATION ──envoyer──▶ EN_TRANSIT ──arrivee──▶ EN_ATTENTE ──reception──▶ REÇUE ──valider──▶ VALIDEE
      │                          │                        │
      └──────────────────────────┴────────annuler─────────┴──▶ ANNULEE
```

| Étape | Effet sur le stock (application `stocks`) |
|---|---|
| Création / modification | Aucun (on vérifie seulement que le stock est suffisant) |
| `envoyer` | `MatierePremiere.quantite` de l'entrepôt source − quantité livrée ; `MouvementStock` SORTIE (lot = référence de livraison) |
| `reception` | + quantité **acceptée** dans l'entrepôt destination (ligne créée automatiquement si la matière n'y existe pas, référence `<REF>-<ENTREPOT>`) ; `MouvementStock` ENTREE. Si accepté < livré : écart journalisé comme `RECLAMATION` |
| `annuler` (après envoi) | Retour en stock source : `MouvementStock` ENTREE |

Chaque opération est atomique (transaction + verrou de ligne) : en cas d'erreur, ni le statut ni le stock ne changent.

## Validations

- matière première ↔ entrepôt source et unité cohérents (l'entrepôt source est celui de la matière) ;
- source ≠ destination ; quantité > 0 et ≤ stock disponible ; `quantite_acceptee` ≤ `quantite_livree` ;
- `date_prevue` pas dans le passé à la création ; `poids_net` ≤ `poids_brut` ; coûts positifs ;
- après expédition : matière, quantité, unité et entrepôts non modifiables ; livraison validée/annulée figée ;
- le `statut` ne change que par les actions ci-dessus (jamais par PUT/PATCH).

Champs par défaut (création) : `reference_livraison` = `LIV-AAAA-NNNN`, `unite`/`entrepot_source`/`fournisseur` repris de la matière première, `created_by` = en-tête `X-User`.
Champs calculés (lecture seule) : `cout_total`, `ecart_quantite`, `quantite_disponible`, `nom_fournisseur`, `matiere_nom`, `matiere_reference`, `statut_libelle`, `transitions_possibles`, `historique`.
Ajout par rapport au cahier des charges : `date_prevue` (nécessaire aux KPI OTIF et aux alertes de retard).

## Rôles et permissions

L'authentification Django n'existe pas encore : le rôle est lu dans l'en-tête `X-Role` (défaut : `Admin`, comme le reste de l'API qui est ouverte) et l'utilisateur dans `X-User`. Voir `permissions.py`.

| Rôle | view | create | approve (envoyer, arrivée, réception, annuler) | validate | delete |
|---|:-:|:-:|:-:|:-:|:-:|
| Admin | ✔ | ✔ | ✔ | ✔ | ✔ |
| Manager Logistique | ✔ | ✔ | ✔ | ✔ | ✔ |
| Responsable Entrepôt | ✔ | ✔ | ✔ | | |
| Transporteur | ✔ | | ✔ | | |
| Approbateur | ✔ | | ✔ | ✔ | |

## KPI (`GET /livraisons/kpis/`)

`total`, `par_statut`, `en_cours`, `en_attente_reception`, `taux_reussite` (reçues+validées / (reçues+validées+annulées)), `delai_moyen_jours` (création → réception), `otif` (reçues à temps **et** complètes / reçues ayant une `date_prevue`), `par_mode_transport`, `par_mois` (nombre et volume des 6 derniers mois), `en_retard` / `nombre_en_retard` (`date_prevue` dépassée, livraison non reçue).

## Exemples curl

```bash
# Créer
curl -X POST http://127.0.0.1:8000/api/livraisons/ -H "Content-Type: application/json" -H "X-User: Yasmine" \
  -d '{"matiere_premiere": 1, "destinataire": "Usine Tanger", "transporteur": "Transport Atlas",
       "quantite_livree": "4", "entrepot_destination": "Tanger", "mode_transport": "Route"}'
# Expédier, arrivée, réception partielle, validation
curl -X POST http://127.0.0.1:8000/api/livraisons/1/envoyer/
curl -X POST http://127.0.0.1:8000/api/livraisons/1/arrivee/
curl -X POST http://127.0.0.1:8000/api/livraisons/1/reception/ -H "Content-Type: application/json" -d '{"quantite_acceptee": "3.5"}'
curl -X POST http://127.0.0.1:8000/api/livraisons/1/valider/
# Tester un rôle
curl -H "X-Role: Transporteur" -X DELETE http://127.0.0.1:8000/api/livraisons/1/   # 403
```

## Tests

```bash
cd backend
python manage.py test deliveries -v 2   # 33 tests : CRUD, validations, workflow, intégrité du stock, rôles, KPI
python manage.py test                   # tout le projet
```
