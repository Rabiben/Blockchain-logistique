// PERSONNE 5 : Historique des opérations et traçabilité
// Les "hash" sont calculés localement. La vraie vérification blockchain sera branchée par la Personne 6.
import { useState, useEffect } from 'react'
import { ShieldCheck, List, GitCommit } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import BlockchainTimeline from '../components/BlockchainTimeline.jsx'
import { api } from '../services/api.js'

export default function Traceability() {
  const [viewMode, setViewMode] = useState('timeline') // 'table' ou 'timeline'
  const [history, setHistory] = useState([])

  useEffect(() => {
    api.list('scan-history')
      .then((data) => {
        const list = Array.isArray(data) ? data : data.results || []
        setHistory(list.map((s) => ({
          id: s.id,
          date: new Date(s.timestamp).toLocaleString('fr-FR'),
          operation: 'Scan du QR Code',
          lot: s.lot,
          acteur: s.source_page || s.matiere_nom,
          hash: s.empreinte,
        })))
      })
      .catch((err) => console.error('Erreur historique :', err))
  }, [])

  return (
    <>
      <PageHeader title="Historique et traçabilité" subtitle="Toutes les opérations enregistrées sur vos lots.">
        <div className="flex gap-2">
          <div className="flex bg-ink-800 rounded-lg p-1 border border-ink-700">
            <button
              onClick={() => setViewMode('timeline')}
              className={`p-1.5 rounded ${viewMode === 'timeline' ? 'bg-brand text-white' : 'text-slate-400 hover:text-white'}`}
              title="Vue Chronologique"
            >
              <GitCommit size={18} />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded ${viewMode === 'table' ? 'bg-brand text-white' : 'text-slate-400 hover:text-white'}`}
              title="Vue Tableau"
            >
              <List size={18} />
            </button>
          </div>
          <button className="btn-primary"><ShieldCheck size={18} /> Vérifier la preuve</button>
        </div>
      </PageHeader>

      {viewMode === 'timeline' ? (
        <div className="panel p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Registre immuable des transactions</h3>
          <BlockchainTimeline events={history} />
        </div>
      ) : (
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
      )}
    </>
  )
}
