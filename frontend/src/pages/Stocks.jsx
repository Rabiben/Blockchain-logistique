// PERSONNE 3 : Gestion des stocks (quantités, entrées et sorties)
import CrudPage from '../components/CrudPage.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { stocks } from '../data/mockData.js'

const columns = [
  { key: 'lot', label: 'Lot', render: (r) => `#${r.lot}` },
  { key: 'matiere', label: 'Matière' },
  { key: 'quantite', label: 'Quantité disponible', render: (r) => r.quantite.toLocaleString('fr-FR') },
  { key: 'entrepot', label: 'Entrepôt' },
  { key: 'date', label: 'Dernier mouvement' },
  // Le statut est calculé : stock bas si la quantité est sous le seuil
  { key: 'statut', label: 'Statut', render: (r) => <StatusBadge>{r.quantite < r.seuil ? 'Stock bas' : 'OK'}</StatusBadge> },
]
const fields = [
  { key: 'lot', label: 'Numéro de lot' },
  { key: 'matiere', label: 'Matière' },
  { key: 'quantite', label: 'Quantité', type: 'number' },
  { key: 'seuil', label: "Seuil d'alerte", type: 'number' },
  { key: 'entrepot', label: 'Entrepôt', options: ['Casablanca', 'Marrakech', 'Tanger', 'Agadir'] },
  { key: 'date', label: 'Date', type: 'date' },
]

export default function Stocks() {
  return <CrudPage title="Gestion des stocks" subtitle="Consultez les quantités et gérez les entrées et sorties." addLabel="Entrée de stock" initialData={stocks} columns={columns} fields={fields} />
}
