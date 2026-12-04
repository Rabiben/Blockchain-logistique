// PERSONNE 3 : Gestion des matières premières
import CrudPage from '../components/CrudPage.jsx'
import { rawMaterials } from '../data/mockData.js'

const columns = [
  { key: 'reference', label: 'Référence' },
  { key: 'nom', label: 'Matière première' },
  { key: 'unite', label: 'Unité' },
  { key: 'fournisseur', label: 'Fournisseur' },
  { key: 'prix', label: 'Prix unitaire (MAD)', render: (r) => `${r.prix} MAD` },
]
const fields = [
  { key: 'reference', label: 'Référence' },
  { key: 'nom', label: 'Nom' },
  { key: 'unite', label: 'Unité', options: ['kg', 'L', 'pièce', 'tonne'] },
  { key: 'fournisseur', label: 'Fournisseur' },
  { key: 'prix', label: 'Prix unitaire (MAD)', type: 'number' },
]

export default function RawMaterials() {
  return <CrudPage title="Matières premières" subtitle="Enregistrez les matières utilisées dans votre chaîne." addLabel="Ajouter une matière" initialData={rawMaterials} columns={columns} fields={fields} />
}
