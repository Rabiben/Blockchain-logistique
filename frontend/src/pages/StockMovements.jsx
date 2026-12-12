import { useState, useEffect } from 'react'
import CrudPage from '../components/CrudPage.jsx'

const columns = [
  { key: 'date_mouvement', label: 'Date', render: (r) => new Date(r.date_mouvement).toLocaleString('fr-FR') },
  { key: 'matiere_nom', label: 'Matière' },
  { key: 'type_mouvement', label: 'Type', render: (r) => (
    <span className={`px-2 py-1 rounded-full text-xs font-bold ${r.type_mouvement === 'ENTREE' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
      {r.type_mouvement}
    </span>
  )},
  { key: 'quantite', label: 'Quantité' },
  { key: 'lot', label: 'Lot' },
  { key: 'commentaire', label: 'Commentaire' },
]

export default function StockMovements() {
  const [data, setData] = useState([])
  const [matieres, setMatieres] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Charger l'historique des mouvements
    const fetchMovements = fetch('/api/mouvements-stock/').then(res => res.json())
    // Charger les matières pour le sélecteur du formulaire
    const fetchMatieres = fetch('/api/matieres-premieres/?page_size=100').then(res => res.json())

    Promise.all([fetchMovements, fetchMatieres])
      .then(([movementsData, matieresData]) => {
        setData(movementsData.results || movementsData)
        setMatieres((matieresData.results || matieresData).map(m => ({ label: m.nom, value: m.id })))
        setLoading(false)
      })
      .catch(err => {
        console.error("Erreur de chargement:", err)
        setLoading(false)
      })
  }, [])

  const fields = [
    {
      key: 'matiere',
      label: 'Matière Première',
      type: 'select',
      options: matieres.map(m => m.value),
      labels: matieres
    },
    { key: 'type_mouvement', label: 'Type', type: 'select', options: ['ENTREE', 'SORTIE'] },
    { key: 'quantite', label: 'Quantité', type: 'number' },
    { key: 'lot', label: 'Numéro de Lot' },
    { key: 'commentaire', label: 'Commentaire' },
  ]

  if (loading) return <div className="p-10 text-center text-white">Chargement des mouvements...</div>

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="panel p-6 bg-green-500/10 border-green-500/20">
          <h3 className="text-sm font-medium text-green-400 uppercase tracking-wider">Dernière Entrée</h3>
          <p className="mt-2 text-2xl font-bold text-white">
            {data.find(m => m.type_mouvement === 'ENTREE')?.quantite || 0} unité(s)
          </p>
        </div>
        <div className="panel p-6 bg-red-500/10 border-red-500/20">
          <h3 className="text-sm font-medium text-red-400 uppercase tracking-wider">Dernière Sortie</h3>
          <p className="mt-2 text-2xl font-bold text-white">
            {data.find(m => m.type_mouvement === 'SORTIE')?.quantite || 0} unité(s)
          </p>
        </div>
        <div className="panel p-6 bg-brand/10 border-brand/20">
          <h3 className="text-sm font-medium text-brand-cyan uppercase tracking-wider">Total Mouvements</h3>
          <p className="mt-2 text-2xl font-bold text-white">{data.length}</p>
        </div>
      </div>

      <CrudPage
        title="Historique des Mouvements"
        subtitle="Suivez toutes les entrées et sorties de matières premières."
        addLabel="Enregistrer un mouvement"
        initialData={data}
        columns={columns}
        fields={fields}
        apiEndpoint="/api/mouvements-stock/"
      />
    </div>
  )
}