// PERSONNE 1 : Dashboard (design général et statistiques)
import { Link } from 'react-router-dom'
import { CheckCircle2, Truck, Clock, MapPin, ShieldCheck, ArrowRight } from 'lucide-react'
import StatCard from '../components/StatCard.jsx'
import { notifIcons } from './Notifications.jsx'
import { stats, weekActivity, stockByCategory, deliveries, notifications } from '../data/mockData.js'

// Petit titre de carte réutilisé dans le dashboard
const CardTitle = ({ icon: Icon, children, to }) => (
  <div className="mb-4 flex items-center justify-between">
    <h2 className="flex items-center gap-2 font-bold text-white"><Icon size={20} className="text-brand" /> {children}</h2>
    {to && <Link to={to} className="text-xs font-semibold text-brand hover:underline">Voir tout →</Link>}
  </div>
)

// Hexagones décoratifs du bandeau (SVG simple)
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

// Courbe d'activité (SVG fait main, pas de bibliothèque)
function ActivityChart() {
  const W = 560, H = 190, max = 1000
  const pts = weekActivity.map((d, i) => [30 + (i * (W - 50)) / (weekActivity.length - 1), H - 20 - (d.value / max) * (H - 40)])
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H + 20}`} className="w-full" role="img" aria-label="Activité des 7 derniers jours">
      <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#19e3c1" stopOpacity=".35" /><stop offset="1" stopColor="#19e3c1" stopOpacity="0" /></linearGradient></defs>
      {[0, 250, 500, 750, 1000].map((v) => {
        const y = H - 20 - (v / max) * (H - 40)
        return <g key={v}><line x1="30" x2={W} y1={y} y2={y} stroke="#13244d" /><text x="0" y={y + 4} fontSize="10" fill="#64748b">{v}</text></g>
      })}
      <path d={`${line} L${pts.at(-1)[0]},${H - 20} L${pts[0][0]},${H - 20} Z`} fill="url(#area)" />
      <path d={line} fill="none" stroke="#19e3c1" strokeWidth="2.5" strokeLinejoin="round" />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill="#19e3c1" />)}
      {weekActivity.map((d, i) => <text key={d.day} x={pts[i][0]} y={H + 12} fontSize="11" textAnchor="middle" fill="#64748b">{d.day}</text>)}
    </svg>
  )
}

// Anneau "Stock par catégorie"
function Donut() {
  const r = 52, c = 2 * Math.PI * r
  let offset = 0
  return (
    <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90" role="img" aria-label="Stock par catégorie">
      {stockByCategory.map((s) => {
        const len = (s.value / 100) * c
        const el = <circle key={s.name} cx="70" cy="70" r={r} fill="none" stroke={s.color} strokeWidth="16" strokeDasharray={`${len - 3} ${c - len + 3}`} strokeDashoffset={-offset} />
        offset += len
        return el
      })}
    </svg>
  )
}

const deliveryIcon = { 'Livrée': <CheckCircle2 className="text-brand-green" />, 'En transit': <Truck className="text-brand" />, 'En préparation': <Clock className="text-brand-amber" /> }
const badge = { 'Livrée': 'bg-brand-green/20 text-brand-green', 'En transit': 'bg-brand/25 text-sky-300', 'En préparation': 'bg-brand-amber/20 text-brand-amber' }

export default function Dashboard() {
  return (
    <div className="space-y-5">
      {/* Bandeau de bienvenue */}
      <section className="panel relative overflow-hidden px-6 py-8 sm:px-8">
        <HeroDecor />
        <div className="relative max-w-xl">
          <p className="text-lg font-semibold text-brand-cyan">Bienvenue sur</p>
          <h1 className="mt-1 text-4xl font-extrabold text-white sm:text-5xl">ARYMAK <span className="text-brand-cyan">Supply Chain</span></h1>
          <p className="mt-3 text-slate-300">Gestion intelligente et traçabilité logistique par Blockchain</p>
          <Link to="/tracabilite" className="btn-primary mt-6">Découvrir le projet <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* Cartes statistiques */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => <StatCard key={s.label} {...s} />)}
      </section>

      {/* Ligne 2 */}
      <section className="grid gap-5 xl:grid-cols-3">
        <div className="panel p-5">
          <CardTitle icon={MapPin}>Vue d'ensemble</CardTitle>
          <ActivityChart />
        </div>
        <div className="panel p-5">
          <CardTitle icon={Truck} to="/livraisons">Suivi des livraisons</CardTitle>
          <ul className="space-y-4">
            {deliveries.slice(0, 3).map((d) => (
              <li key={d.id} className="flex items-center gap-3">
                {deliveryIcon[d.statut]}
                <div className="flex-1 text-sm"><div className="font-semibold text-white">Commande #{d.reference}</div><div className="text-xs text-slate-400">{d.client} – {d.destination}</div></div>
                <span className={`rounded-lg px-3 py-1 text-xs font-bold ${badge[d.statut]}`}>{d.statut}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel p-5">
          <CardTitle icon={ShieldCheck}>Traçabilité Blockchain</CardTitle>
          <p className="text-sm text-slate-300">Vérifiez l'authenticité d'une opération grâce à la Blockchain.</p>
          <Link to="/tracabilite" className="btn-primary mt-6">Vérifier la preuve <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* Ligne 3 */}
      <section className="grid gap-5 xl:grid-cols-3">
        <div className="panel p-5">
          <CardTitle icon={MapPin}>Carte des livraisons</CardTitle>
          <div className="relative h-40 overflow-hidden rounded-xl bg-ink-800">
            <svg viewBox="0 0 300 160" className="h-full w-full" aria-hidden="true">
              <path d="M30 120 L70 70 L130 55 L190 30 L250 45 L270 90 L220 130 L140 140 Z" fill="#13244d" stroke="#1e8bff" strokeOpacity=".5" />
              <circle cx="110" cy="85" r="6" fill="#22d36b" /><circle cx="190" cy="60" r="6" fill="#1e8bff" /><circle cx="150" cy="115" r="6" fill="#f5a524" />
            </svg>
            <span className="absolute left-[34%] top-[40%] rounded-lg bg-ink-950/80 px-2 py-1 text-xs font-bold text-white">Marrakech</span>
          </div>
          <div className="mt-3 flex gap-4 text-xs text-slate-300">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-brand-green" />Livrée</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-brand" />En transit</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-brand-amber" />En préparation</span>
          </div>
        </div>
        <div className="panel p-5">
          <CardTitle icon={MapPin}>Stock par catégorie</CardTitle>
          <div className="flex items-center gap-5">
            <div className="relative">
              <Donut />
              <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-extrabold text-white">72%</span><span className="text-[10px] text-slate-400">Stock actif</span></div>
            </div>
            <ul className="flex-1 space-y-3 text-sm">
              {stockByCategory.map((s) => (
                <li key={s.name} className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><i className="h-3 w-3 rounded" style={{ background: s.color }} />{s.name}</span><b className="text-white">{s.value}%</b></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="panel p-5">
          <CardTitle icon={MapPin} to="/notifications">Notifications récentes</CardTitle>
          <ul className="space-y-4">
            {notifications.map((n) => (
              <li key={n.id} className="flex items-center gap-3 text-sm">{notifIcons[n.type]}<span className="flex-1 text-white">{n.text}</span><span className="text-xs text-slate-500">{n.time}</span></li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
