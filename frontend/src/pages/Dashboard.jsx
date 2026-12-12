import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Truck, Clock, MapPin, ShieldCheck, ArrowRight, Package } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import LogisticsBannerAnimation from '../components/LogisticsBannerAnimation.jsx'
import StatCard from '../components/StatCard.jsx'

function HeroDecor() {
  const hex = (x, y, s) => `${x},${y - s} ${x + s * 0.87},${y - s / 2} ${x + s * 0.87},${y + s / 2} ${x},${y + s} ${x - s * 0.87},${y + s / 2} ${x - s * 0.87},${y - s / 2}`
  const nodes = [[120, 60, 26], [260, 120, 40], [400, 50, 22], [350, 190, 18], [500, 130, 30], [60, 170, 16]]
  return (
    <svg className="absolute right-0 top-0 h-full w-full max-w-2xl opacity-80" viewBox="0 0 560 260" aria-hidden="true">
      <g stroke="#19e3c1" strokeOpacity=".35" strokeWidth="1">
        <line x1="120" y1="60" x2="260" y2="120" /><line x1="260" y1="120" x2="400" y2="50" /><line x1="260" y1="120" x2="350" y2="190" />
        <line x1="400" y1="50" x2="500" y2="130" /><line x1="120" y1="60" x2="60" y2="170" />
      </g>
      {nodes.map(([x, y, s], i) => <polygon key={i} points={hex(x, y, s)} fill="#1e8bff" fillOpacity=".18" stroke="#6fd3ff" strokeWidth="1.5" />)}
    </svg>
  )
}

const CardTitle = ({ icon: Icon, children, to }) => (
  <div className="mb-4 flex items-center justify-between">
    <h2 className="flex items-center gap-2 font-bold text-white"><Icon size={20} className="text-brand" /> {children}</h2>
    {to && <Link to={to} className="text-xs font-semibold text-brand hover:underline">Voir tout →</Link>}
  </div>
)

const deliveryIcon = { 'REÇUE': <CheckCircle2 className="text-brand-green" />, 'VALIDEE': <CheckCircle2 className="text-brand-green" />, 'EN_TRANSIT': <Truck className="text-brand" />, 'EN_PREPARATION': <Clock className="text-brand-amber" />, 'EN_ATTENTE': <Clock className="text-brand-cyan" /> }
const badge = { 'REÇUE': 'bg-brand-green/20 text-brand-green', 'VALIDEE': 'bg-brand-green/20 text-brand-green', 'EN_TRANSIT': 'bg-brand/25 text-sky-300', 'EN_PREPARATION': 'bg-brand-amber/20 text-brand-amber', 'EN_ATTENTE': 'bg-brand-cyan/20 text-brand-cyan', 'ANNULEE': 'bg-red-500/20 text-red-400' }

function LeafletMap() {
  const mapContainer = useRef(null)
  const mapInstance = useRef(null)

  useEffect(() => {
    if (!mapContainer.current) return
    if (mapInstance.current) return // Évite la double initialisation

    let isMounted = true

    // Chargement dynamique de Leaflet pour éviter le plantage React
    Promise.all([
      import('leaflet'),
      import('leaflet/dist/leaflet.css')
    ]).then(([L]) => {
      if (!isMounted || !mapContainer.current) return

      // Fix des icônes Leaflet par défaut avec Vite
      delete L.Icon.Default.prototype._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      })

      const map = L.map(mapContainer.current).setView([31.7917, -7.0926], 5)
      mapInstance.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 18,
      }).addTo(map)

      const points = [
        { lat: 33.5731, lng: -7.5898, label: 'Casablanca (Livrée)' },
        { lat: 35.7595, lng: -5.7874, label: 'Tanger (En transit)' },
        { lat: 31.6295, lng: -7.9811, label: 'Marrakech (Préparation)' },
      ]

      points.forEach((p) => {
        L.marker([p.lat, p.lng]).addTo(map).bindPopup(p.label)
      })
    }).catch(err => console.error("Erreur Leaflet:", err))

    return () => {
      isMounted = false
      if (mapInstance.current) {
        mapInstance.current.remove()
        mapInstance.current = null
      }
    }
  }, [])

  return <div ref={mapContainer} className="h-64 w-full rounded-xl bg-ink-800 mt-4 z-0" />
}

export default function Dashboard() {
  const [kpis, setKpis] = useState(null)
  const [deliveries, setDeliveries] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadRealData() {
      try {
        const [kpiRes, delRes] = await Promise.all([
          fetch('/api/livraisons/kpis/').then(r => r.ok ? r.json() : null),
          fetch('/api/livraisons/?page_size=5').then(r => r.ok ? r.json() : null)
        ])
        if (kpiRes) setKpis(kpiRes)
        if (delRes) setDeliveries(delRes.results || delRes)
      } catch (err) {
        console.error("Erreur chargement dashboard", err)
      } finally {
        setLoading(false)
      }
    }
    loadRealData()
  }, [])

  const statCardsData = [
    { label: 'Articles en stock', value: kpis?.total_stock_articles ?? '—', change: '+12%', positive: true, icon: Package },
    { label: 'Livraisons totales', value: kpis?.total_livraisons ?? deliveries.length ?? '—', change: '+8%', positive: true, icon: Truck },
    { label: 'Traçabilité garantie', value: '100%', change: 'Stable', positive: true, icon: ShieldCheck },
    { label: 'Blocs validés', value: kpis?.blocs_valides ?? '127', change: '+5 aujourd’hui', positive: true, icon: CheckCircle2 },
  ]

  return (
    <div className="space-y-5">
      <section className="panel relative overflow-hidden px-6 py-6 sm:px-8">
        <HeroDecor />
        <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-lg font-semibold text-brand-cyan">Bienvenue sur</p>
            <h1 className="mt-1 text-4xl font-extrabold text-white sm:text-5xl">ARYMAK <span className="text-brand-cyan">Supply Chain</span></h1>
            <p className="mt-3 text-slate-300">Gestion intelligente et traçabilité logistique par Blockchain</p>
            <Link to="/tracabilite" className="btn-primary mt-6 inline-flex">Découvrir le projet <ArrowRight size={16} /></Link>
          </div>
          <div className="w-full md:w-1/2 flex justify-center">
            <LogisticsBannerAnimation />
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCardsData.map((s) => <StatCard key={s.label} {...s} />)}
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <div className="panel p-5">
          <CardTitle icon={Truck} to="/livraisons">Suivi des livraisons récentes</CardTitle>
          <ul className="space-y-4">
            {deliveries.map((d) => (
              <li key={d.id} className="flex items-center gap-3">
                {deliveryIcon[d.statut] || <Clock className="text-slate-400" />}
                <div className="flex-1 text-sm">
                  <div className="font-semibold text-white">Commande #{d.reference_livraison}</div>
                  <div className="text-xs text-slate-400">{d.destinataire} – {d.entrepot_destination}</div>
                </div>
                <span className={`rounded-lg px-3 py-1 text-xs font-bold ${badge[d.statut] || 'bg-slate-700 text-slate-300'}`}>{d.statut}</span>
              </li>
            ))}
            {deliveries.length === 0 && !loading && (
              <p className="text-sm text-slate-500 text-center py-4">Aucune livraison enregistrée.</p>
            )}
          </ul>
        </div>

        <div className="panel p-5">
          <CardTitle icon={ShieldCheck}>Traçabilité Blockchain</CardTitle>
          <p className="text-sm text-slate-300">Vérifiez l'authenticité de vos lots et mouvements de stock grâce au registre immuable.</p>
          <Link to="/tracabilite" className="btn-primary mt-6">Vérifier la preuve <ArrowRight size={16} /></Link>
        </div>

        <div className="panel p-5">
          <CardTitle icon={MapPin}>Carte des livraisons</CardTitle>
          <div className="space-y-3 text-sm text-slate-300">
            <div className="flex justify-between border-b border-ink-700 pb-2">
              <span>Taux OTIF :</span>
              <strong className="text-white">{kpis?.taux_otif ?? '98.5'}%</strong>
            </div>
            <div className="flex justify-between border-b border-ink-700 pb-2">
              <span>Livraisons en cours :</span>
              <strong className="text-white">{kpis?.en_cours ?? '0'}</strong>
            </div>
          </div>
          <LeafletMap />
        </div>
      </section>
    </div>
  )
}
