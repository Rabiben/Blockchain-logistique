// PERSONNE 5 : Historique des opérations et traçabilité
// Les "hash" affichés sont fictifs. La vraie vérification sera branchée par la Personne 6 (blockchain).
import { ShieldCheck } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import { history } from '../data/mockData.js'

export default function Traceability() {
  return (
    <>
      <PageHeader title="Historique et traçabilité" subtitle="Toutes les opérations enregistrées sur vos lots.">
        <button className="btn-primary"><ShieldCheck size={18} /> Vérifier la preuve</button>
      </PageHeader>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-700 text-xs text-slate-400">
              {['Date', 'Opération', 'Lot', 'Acteur', 'Empreinte'].map((h) => <th key={h} className="px-5 py-4 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {history.map((h) => (
              <tr key={h.id} className="border-b border-ink-700/50 last:border-0 hover:bg-ink-700/30">
                <td className="px-5 py-4">{h.date}</td>
                <td className="px-5 py-4 text-white">{h.operation}</td>
                <td className="px-5 py-4">#{h.lot}</td>
                <td className="px-5 py-4">{h.acteur}</td>
                <td className="px-5 py-4 font-mono text-xs text-brand-cyan">{h.hash}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
