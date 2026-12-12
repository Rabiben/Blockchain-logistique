// Libellés et couleurs des statuts de livraison (valeurs identiques au backend)
export const STATUTS = {
  EN_PREPARATION: { label: 'En préparation', style: 'bg-brand-amber/15 text-brand-amber' },
  EN_TRANSIT: { label: 'En transit', style: 'bg-brand/20 text-sky-300' },
  EN_ATTENTE: { label: 'En attente de réception', style: 'bg-brand-violet/20 text-violet-300' },
  'REÇUE': { label: 'Reçue', style: 'bg-brand-cyan/15 text-brand-cyan' },
  VALIDEE: { label: 'Validée', style: 'bg-brand-green/15 text-brand-green' },
  ANNULEE: { label: 'Annulée', style: 'bg-brand-red/15 text-brand-red' },
}

export const ENTREPOTS = ['Casablanca', 'Tanger', 'Marrakech', 'Agadir']
export const MODES_TRANSPORT = ['Route', 'Rail', 'Mer', 'Air']

export function LivraisonBadge({ statut }) {
  const s = STATUTS[statut] || { label: statut, style: 'bg-ink-600 text-slate-300' }
  return <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${s.style}`}>{s.label}</span>
}

export const fmtDate = (d) => (d ? new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—')
export const fmtNum = (n) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 3 })
