import { Search, Bell, Menu, ChevronDown, LogOut } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

export default function Topbar({ onMenu }) {
  const navigate = useNavigate()
  return (
    <header className="flex items-center gap-3 px-4 py-4 lg:px-8">
      <button className="btn-ghost !p-2.5 lg:hidden" onClick={onMenu} aria-label="Ouvrir le menu"><Menu size={20} /></button>
      <div className="relative max-w-md flex-1">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input !rounded-full !pl-11" placeholder="Rechercher une référence, un lot..." />
      </div>
      <div className="flex-1" />
      <Link to="/notifications" className="relative rounded-full p-2 hover:bg-ink-700" aria-label="Notifications">
        <Bell size={22} />
        <span className="absolute right-0.5 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-brand-red text-[10px] font-bold text-white">3</span>
      </Link>
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-cyan font-bold text-white">RB</div>
        <div className="hidden text-sm leading-tight sm:block">
          <div className="font-semibold text-white">Rabi Ben Saddik</div>
          <div className="text-xs text-slate-400">Administrateur</div>
        </div>
        <ChevronDown size={16} className="hidden text-slate-400 sm:block" />
      </div>
      <button className="btn-ghost !p-2.5" onClick={() => navigate('/connexion')} aria-label="Se déconnecter"><LogOut size={18} /></button>
    </header>
  )
}
