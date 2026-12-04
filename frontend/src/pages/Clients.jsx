// PERSONNE 2 : Gestion des clients
import CrudPage from '../components/CrudPage.jsx'
import { clients } from '../data/mockData.js'

const columns = [
  { key: 'nom', label: 'Client' },
  { key: 'contact', label: 'Contact' },
  { key: 'email', label: 'Email' },
  { key: 'ville', label: 'Ville' },
  { key: 'telephone', label: 'Téléphone' },
]
const fields = [
  { key: 'nom', label: 'Nom du client' },
  { key: 'contact', label: 'Personne de contact' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'ville', label: 'Ville' },
  { key: 'telephone', label: 'Téléphone' },
]

export default function Clients() {
  return <CrudPage title="Gestion des clients" subtitle="Ajoutez et suivez vos clients." addLabel="Ajouter un client" initialData={clients} columns={columns} fields={fields} />
}
