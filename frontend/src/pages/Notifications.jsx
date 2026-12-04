import { CheckCircle2, Info, AlertTriangle } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import { notifications } from '../data/mockData.js'

export const notifIcons = {
  success: <CheckCircle2 className="text-brand-green" size={22} />,
  info: <Info className="text-brand" size={22} />,
  warning: <AlertTriangle className="text-brand-amber" size={22} />,
}

export default function Notifications() {
  return (
    <>
      <PageHeader title="Notifications" subtitle="Les dernières alertes de votre chaîne logistique." />
      <div className="panel divide-y divide-ink-700/60">
        {notifications.map((n) => (
          <div key={n.id} className="flex items-center gap-4 p-5">
            {notifIcons[n.type]}
            <span className="flex-1 text-white">{n.text}</span>
            <span className="text-xs text-slate-500">{n.time}</span>
          </div>
        ))}
      </div>
    </>
  )
}
