import { Box, Truck, ShieldCheck, Hexagon } from 'lucide-react'

const icons = { box: Box, truck: Truck, shield: ShieldCheck, cube: Hexagon }
const colors = { brand: 'text-brand', violet: 'text-brand-violet', cyan: 'text-brand-cyan' }

// Carte de statistique (chiffre clé + tendance)
export default function StatCard({ label, value, trend, icon, color }) {
  const Icon = icons[icon] || Box
  return (
    <div className="panel flex items-center gap-4 p-5">
      <Icon size={42} className={colors[color]} strokeWidth={1.5} />
      <div className="flex-1">
        <div className="text-3xl font-extrabold text-white">{value}</div>
        <div className="text-sm text-slate-400">{label}</div>
      </div>
      {trend && <span className="self-start text-xs font-bold text-brand-green">↑ {trend}</span>}
    </div>
  )
}
