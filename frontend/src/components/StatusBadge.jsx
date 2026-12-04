// Pastille de statut colorée (Livrée, En transit, En préparation, ...)
const styles = {
  'Livrée': 'bg-brand-green/15 text-brand-green',
  'En transit': 'bg-brand/20 text-sky-300',
  'En préparation': 'bg-brand-amber/15 text-brand-amber',
  'Stock bas': 'bg-brand-red/15 text-brand-red',
  'OK': 'bg-brand-green/15 text-brand-green',
}
export default function StatusBadge({ children }) {
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[children] || 'bg-ink-600 text-slate-300'}`}>{children}</span>
}
