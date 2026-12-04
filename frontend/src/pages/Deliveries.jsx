// PERSONNE 4 : Gestion des livraisons
import CrudPage from '../components/CrudPage.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { deliveries } from '../data/mockData.js'

const columns = [
  { key: 'reference', label: 'Commande' },
  { key: 'client', label: 'Client' },
  { key: 'destination', label: 'Destination' },
  { key: 'date', label: 'Date' },
  { key: 'statut', label: 'Statut', render: (r) => <StatusBadge>{r.statut}</StatusBadge> },
]
const fields = [
  { key: 'reference', label: 'Référence' },
  { key: 'client', label: 'Client' },
  { key: 'destination', label: 'Destination' },
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'statut', label: 'Statut', options: ['En préparation', 'En transit', 'Livrée'] },
]

export default function Deliveries() {
  return <CrudPage title="Gestion des livraisons" subtitle="Créez et suivez vos livraisons." addLabel="Créer une livraison" initialData={deliveries} columns={columns} fields={fields} />
}
