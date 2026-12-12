import { NavLink } from 'react-router-dom'
import { Home, Package, Boxes, Users, Truck, ScanLine, ShieldCheck, Bell, Settings } from 'lucide-react'
import Logo from './Logo.jsx'

// Pour ajouter une page au menu : une ligne ici + une route dans App.jsx
const links = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/matieres-premieres', label: 'Matières premières', icon: Package },
  { to: '/stocks', label: 'Stocks', icon: Boxes },
  { to: '/mouvements-stock', label: 'Entrées/Sorties', icon: Truck },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/livraisons', label: 'Livraisons', icon: Truck },
  { to: '/qr-code', label: 'QR Code', icon: ScanLine },
  { to: '/tracabilite', label: 'Traçabilité Blockchain', icon: ShieldCheck },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/parametres', label: 'Paramètres', icon: Settings },
]

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {/* Fond sombre sur mobile quand le menu est ouvert */}
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-ink-700 bg-ink-900 px-4 py-6 transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Logo size={52} />
        <nav className="mt-8 flex-1 space-y-1 overflow-y-auto">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? 'border-l-4 border-brand-cyan bg-gradient-to-r from-brand/40 to-brand/10 text-white'
                    : 'text-slate-400 hover:bg-ink-700/60 hover:text-white'
                }`
              }
            >
              <Icon size={20} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="panel mt-4 flex items-center gap-3 p-4">
          <ShieldCheck className="text-brand-green" size={30} />
          <p className="text-xs font-semibold text-white">Transparent.<br />Sécurisé. Fiable.</p>
        </div>
        <p className="mt-4 text-center text-[11px] text-slate-500">© 2026 – Tous droits réservés</p>
      </aside>
    </>
  )
}
