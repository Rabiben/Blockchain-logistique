import { useState, useEffect } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import CrudPage from '../components/CrudPage.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import StockCardOverview from '../components/StockCardOverview.jsx'

const columns = [
  { key: 'reference', label: 'Référence' },
  { key: 'nom', label: 'Matière' },
  { key: 'quantite', label: 'Stock Actuel', render: (r) => (
    <span className="font-bold text-white">
      {Number(r.quantite).toLocaleString('fr-FR')} {r.unite}
    </span>
  )},
  { key: 'entrepot', label: 'Entrepôt' },
  { key: 'seuil_alerte', label: 'Seuil' },
  { key: 'statut', label: 'Statut', render: (r) => {
    const q = Number(r.quantite)
    const s = Number(r.seuil_alerte)
    if (q <= 0) return <StatusBadge color="red">Rupture</StatusBadge>
    if (q <= s) return <StatusBadge color="yellow">Critique</StatusBadge>
    return <StatusBadge color="green">OK</StatusBadge>
  }},
]

export default function Stocks() {
  const [data, setData] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const loadAll = async () => {
      try {
        const [stocksRes, kpisRes] = await Promise.all([
          fetch('/api/matieres-premieres/'),
          fetch('/api/matieres-premieres/kpis/'),
        ])
        const stocksData = await stocksRes.json()
        setData(stocksData.results || stocksData)

        if (kpisRes.ok) {
          setStats(await kpisRes.json())
        }
      } catch (err) {
        console.error('Erreur de chargement des stocks:', err)
      } finally {
        setLoading(false)
      }
    }
    loadAll()
  }, [])

  if (loading) return <div className="p-10 text-center text-white">Chargement de l'inventaire...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Gestion de l'Inventaire</h1>
          <p className="text-slate-400 text-sm">Surveillance en temps réel des quantités et alertes.</p>
        </div>
        <button
          onClick={() => navigate('/mouvements-stock')}
          className="btn-primary flex items-center gap-2"
        >
          <ArrowLeftRight size={18} />
          Gérer les Entrées/Sorties
        </button>
      </div>

      <StockCardOverview statsData={stats} />

      <CrudPage
        title="État des Stocks"
        subtitle="Détail par emplacement et seuils de réapprovisionnement."
        addLabel="Ajouter Article"
        initialData={data}
        columns={columns}
        fields={[
          { key: 'reference', label: 'Référence' },
          { key: 'nom', label: 'Nom' },
          { key: 'quantite', label: 'Quantité Initiale', type: 'number' },
          { key: 'unite', label: 'Unité', options: ['kg', 'L', 'pièce', 'tonne'] },
          { key: 'entrepot', label: 'Entrepôt', options: ['Casablanca', 'Tanger', 'Marrakech', 'Agadir'] },
          { key: 'seuil_alerte', label: 'Seuil d\'Alerte', type: 'number' },
        ]}
        apiEndpoint="/api/matieres-premieres/"
      />
    </div>
  )
}
