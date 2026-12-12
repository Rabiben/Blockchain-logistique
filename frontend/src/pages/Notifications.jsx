import { useState, useEffect, useCallback } from 'react'
import { CheckCircle2, Info, AlertTriangle, Check, Trash2, RefreshCw } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'

const API = '/api/notifications/'

export const notifIcons = {
  success: <CheckCircle2 className="text-brand-green" size={22} />,
  info: <Info className="text-brand" size={22} />,
  warning: <AlertTriangle className="text-brand-amber" size={22} />,
  error: <AlertTriangle className="text-brand-red" size={22} />,
}

export default function Notifications() {
  const [notifs, setNotifs] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  const loadNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(API)
      if (res.ok) {
        const data = await res.json()
        setNotifs(Array.isArray(data) ? data : (data.results || []))
      }
    } catch (err) {
      console.error('Chargement des notifications impossible', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadNotifications()
  }, [loadNotifications])

  const patch = async (id, body) => {
    const res = await fetch(`${API}${id}/`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    return res.ok
  }

  const markAllAsRead = async () => {
    const unread = notifs.filter(n => !n.est_lu)
    setNotifs(notifs.map(n => ({ ...n, est_lu: true })))
    await Promise.all(unread.map(n => patch(n.id, { est_lu: true })))
  }

  const markRead = async (n) => {
    if (n.est_lu) return
    setNotifs(prev => prev.map(x => (x.id === n.id ? { ...x, est_lu: true } : x)))
    await patch(n.id, { est_lu: true })
  }

  const deleteNotification = async (n) => {
    if (!window.confirm('Supprimer cette notification ?')) return
    const res = await fetch(`${API}${n.id}/`, { method: 'DELETE' })
    if (res.ok) setNotifs(prev => prev.filter(x => x.id !== n.id))
  }

  const clearAll = () => {
    if (window.confirm('Voulez-vous effacer toutes les notifications ?')) {
      const ids = notifs.map(n => n.id)
      setNotifs([])
      ids.forEach(id => fetch(`${API}${id}/`, { method: 'DELETE' }))
    }
  }

  const formatDate = (iso) => {
    if (!iso) return 'Récemment'
    const d = new Date(iso)
    if (isNaN(d.getTime())) return 'Récemment'
    return d.toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  }

  const unreadCount = notifs.filter(n => !n.est_lu).length

  const filteredNotifs = notifs.filter(n => {
    if (filter === 'warning') return n.niveau === 'warning' || n.niveau === 'error'
    if (filter === 'read') return n.est_lu
    return true
  })

  return (
    <>
      <PageHeader title="Centre de notifications" subtitle="Gérez et filtrez les alertes en temps réel de votre chaîne logistique.">
        <div className="flex gap-2">
          <button onClick={markAllAsRead} className="btn-ghost text-xs flex items-center gap-1.5 border border-ink-700">
            <Check size={14} /> Tout marquer comme lu
          </button>
          <button onClick={clearAll} className="btn-ghost text-xs text-brand-red flex items-center gap-1.5 border border-ink-700 hover:bg-brand-red/10">
            <Trash2 size={14} /> Effacer
          </button>
          <button onClick={loadNotifications} className="btn-ghost text-xs flex items-center gap-1.5 border border-ink-700">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </PageHeader>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${filter === 'all' ? 'bg-brand text-white' : 'bg-ink-800 text-slate-400 hover:text-white'}`}
        >
          Toutes ({notifs.length})
        </button>
        <button
          onClick={() => setFilter('warning')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${filter === 'warning' ? 'bg-brand-amber/20 text-brand-amber border border-brand-amber/30' : 'bg-ink-800 text-slate-400 hover:text-white'}`}
        >
          Alertes critiques
        </button>
        <button
          onClick={() => setFilter('read')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${filter === 'read' ? 'bg-brand text-white' : 'bg-ink-800 text-slate-400 hover:text-white'}`}
        >
          Lues ({notifs.length - unreadCount})
        </button>
      </div>

      <div className="panel divide-y divide-ink-700/60">
        {filteredNotifs.map((n) => (
          <div
            key={n.id}
            onClick={() => markRead(n)}
            className={`flex items-center gap-4 p-5 hover:bg-ink-700/20 transition-colors cursor-pointer ${n.est_lu ? 'opacity-60' : ''}`}
          >
            <div className="p-2 rounded-lg bg-ink-800 border border-ink-700/50">
              {notifIcons[n.niveau] || <Info className="text-brand" size={22} />}
            </div>
            <div className="flex-1">
              <span className="block text-sm font-medium text-white">
                {!n.est_lu && <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand mr-2 align-middle" />}
                {n.matiere_premiere_nom ? `${n.matiere_premiere_nom} — ` : ''}{n.message}
              </span>
              <span className="text-xs text-slate-400 capitalize">{n.niveau} · ARYMAK Supply Chain</span>
            </div>
            <span className="text-xs text-slate-500 bg-ink-800 px-2 py-1 rounded border border-ink-700/40">
              {formatDate(n.date_creation)}
            </span>
            <button
              onClick={(e) => { e.stopPropagation(); deleteNotification(n) }}
              className="text-slate-500 hover:text-brand-red transition-colors"
              title="Supprimer"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {filteredNotifs.length === 0 && !loading && (
          <div className="p-8 text-center text-slate-500 text-sm">
            Aucune notification à afficher pour l’instant.
          </div>
        )}
        {loading && (
          <div className="p-8 text-center text-slate-500 text-sm">Chargement des notifications…</div>
        )}
      </div>
    </>
  )
}
