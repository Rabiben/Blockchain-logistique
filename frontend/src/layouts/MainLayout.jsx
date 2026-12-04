import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import Topbar from '../components/Topbar.jsx'

// Structure commune à toutes les pages (sauf connexion) : sidebar + barre du haut + contenu
export default function MainLayout() {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,#0d2a5e_0%,transparent_55%)]">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setOpen(true)} />
        <main className="px-4 pb-10 lg:px-8"><Outlet /></main>
      </div>
    </div>
  )
}
