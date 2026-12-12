# ARYMAK – Supply Chain (SmartChain Lite)

Application web de **gestion et traçabilité logistique** : clients, matières premières, stocks, livraisons, QR Code par lot et historique des opérations. La traçabilité par Blockchain (Solidity) sera ajoutée dans une deuxième étape.

## Technologies
- Frontend : React + Vite + Tailwind CSS
- Backend : Python + Django REST Framework
- Base de données : SQLite
- QR Code : bibliothèque Python `qrcode`
- Blockchain : Solidity (étape 2)

## Structure
```
SmartChain-Lite/
├── frontend/      React (components, pages, layouts, services, data, assets)
├── backend/       Django (config, clients, stocks, deliveries, tracking)
├── blockchain/    contracts/ et tests/ (étape 2)
├── documentation/ répartition de l'équipe et règles Git
└── README.md
```

## Prérequis
Node.js 18+ et Python 3.10+.

## Lancer le frontend
```bash
cd frontend
npm install
npm run dev
```
Ouvrir http://localhost:5173 (les données sont fictives pour l'instant).

## Lancer le backend
```bash
cd backend
python -m venv .venv
# Windows : .venv\Scripts\activate      Mac/Linux : source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```
Tester : http://127.0.0.1:8000/api/health/
Tests backend : `python manage.py test`

## Pages du frontend
Connexion (`/connexion`), Dashboard, Matières premières, Stocks, Clients, Livraisons (`/livraisons`, `/livraisons/nouvelle`, `/livraisons/:id`, `/livraisons/:id/edit`), QR Code, Traçabilité, Notifications, Paramètres.

## Équipe
Voir `documentation/README.md` pour la répartition des 6 membres et les règles Git.
