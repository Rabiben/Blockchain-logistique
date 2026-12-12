# Documentation

## Répartition de l'équipe

| Personne | Responsabilité | Fichiers principaux |
|---|---|---|
| 1 BENSADDIK rabi | Design, frontend React, intégration générale | `frontend/src/{layouts,components,pages/Dashboard.jsx,pages/Login.jsx,pages/Settings.jsx}`, `services/api.js` |
| 2 AMECHRHAL aicha| Gestion des clients | `frontend/src/pages/Clients.jsx`, `backend/clients/` |
| 3 BAHSAIN mohamed| Matières premières et stocks | `pages/RawMaterials.jsx`, `pages/Stocks.jsx`, `backend/stocks/` |
| 4 JEBBOUR Yasmine | Livraisons | `pages/Deliveries.jsx`, `backend/deliveries/` |
| 5 BOUDARJA khaoula| QR Code et historique de traçabilité | `pages/QRCodePage.jsx`, `pages/Traceability.jsx`, `backend/tracking/` |
| 6 JANI amine | Blockchain et tests | `blockchain/` |

## Règles Git simples
1. Une branche par personne : `git checkout -b feature/clients`.
2. Commits petits et clairs, `git pull` avant de pousser.
3. Pull Request relue par la Personne 1 avant fusion dans `main`.
4. Ne pas modifier les fichiers d'un autre membre sans le prévenir.

## Brancher une page sur l'API
1. Le backend expose `/api/<ressource>/` (voir `urls.py` de l'application).
2. Dans la page, remplacer les données de `data/mockData.js` par `api.list('<ressource>')` (voir `services/api.js`).

## Livraisons (Personne 4)
- Backend : `backend/deliveries/` (modèles, `services.py` = logique métier et stock, `permissions.py`, `API_DOCS.md` = documentation complète de l'API).
- Frontend : `pages/Deliveries.jsx` (liste + KPI), `NouvelleLivraison.jsx`, `DetailLivraison.jsx`, `EditLivraison.jsx`, `components/livraisons/`, `services/livraisonsApi.js`.
- Le stock (`backend/stocks/`) n'est pas modifié : les livraisons créent des `MouvementStock` et mettent à jour `MatierePremiere.quantite` via `services.py`.
- Tests : `cd backend && python manage.py test deliveries`.
