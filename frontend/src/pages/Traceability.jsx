// PERSONNE 5 : Historique des opérations et traçabilité
// Branché sur le backend Django : QR codes générés + scans + livraisons.
// La vérification d'empreinte passe par l'API /api/verifier-preuve/
// (plus tard, Personne 6 la branchera sur le smart contract blockchain).
import { useState, useEffect } from 'react'
import { ShieldCheck, List, GitCommit, RefreshCw } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import BlockchainTimeline from '../components/BlockchainTimeline.jsx'
import { api } from '../services/api.js'

export default function Traceability() {
  const [viewMode, setViewMode] = useState('table') // 'table' ou 'timeline'
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Champ de vérification de preuve
  const [proofHash, setProofHash] = useState('')
  const [proofResult, setProofResult] = useState(null)
  const [checking, setChecking] = useState(false)

  // Convertit la liste des QR codes (backend) en lignes d'historique
  async function load() {
    setLoading(true)
    setError('')
    try {
      const data = await api.list('qr-codes')
      const items = Array.isArray(data) ? data : data.results || []
      setRows(
        items.map((q) => ({
          id: q.id,
          date: (q.dernier_scan || q.date_generation || '').slice(0, 16).replace('T', ' '),
          operation: q.nb_scans > 0 ? 'Scan QR Code' : 'Génération QR Code',
          lot: q.lot,
          acteur: q.matiere_nom ? `Lot ${q.matiere_nom}` : 'Système',
          hash: `QR-${String(q.id).padStart(4, '0')}`,
          nb_scans: q.nb_scans || 0,
        }))
      )
    } catch (err) {
      console.error(err)
      setError('Impossible de charger l\'historique. Le backend est-il démarré (port 8000) ?')
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  // Vérifie l'empreinte sur le backend
  async function checkProof() {
    if (!proofHash.trim()) return
    setChecking(true)
    setProofResult(null)
    try {
      const result = await api.verifyProof(proofHash.trim())
      setProofResult(result)
    } catch (err) {
      console.error(err)
      setProofResult({ existe: false, detail: 'Erreur de vérification (backend inconnu)' })
    } finally {
      setChecking(false)
    }
  }

  return (
    <>
      <PageHeader title="Historique et traçabilité" subtitle="Toutes les opérations enregistrées sur vos lots.">
        <div className="flex gap-2">
          <div className="flex bg-ink-800 rounded-lg p-1 border border-ink-700">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded ${viewMode === 'table' ? 'bg-brand text-white' : 'text-slate-400 hover:text-white'}`}
              title="Vue Tableau"
            >
              <List size={18} />
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`p-1.5 rounded ${viewMode === 'timeline' ? 'bg-brand text-white' : 'text-slate-400 hover:text-white'}`}
              title="Vue Chronologique"
            >
              <GitCommit size={18} />
            </button>
          </div>
          <button className="btn-ghost" onClick={load} title="Actualiser">
            <RefreshCw size={18} />
          </button>
        </div>
      </PageHeader>

      {error && (
        <div className="panel p-4 mb-4 text-sm text-red-300 border-red-500/30 border">
          {error}
        </div>
      )}

      {viewMode === 'timeline' ? (
        <div className="panel p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Registre des transactions</h3>
          {loading ? (
            <p className="text-slate-400 text-sm">Chargement…</p>
          ) : rows.length ? (
            <BlockchainTimeline events={rows} />
          ) : (
            <p className="text-slate-400 text-sm">
              Aucune opération trouvée. Générez d'abord des QR codes (bouton « Générer les QR codes » de la page QR Code).
            </p>
          )}
        </div>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-ink-700 text-xs text-slate-400">
                {['Date', 'Opération', 'Lot', 'Acteur', 'Empreinte', 'Scans'].map((h) => (
                  <th key={h} className="px-5 py-4 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-5 py-4 text-slate-400">Chargement…</td></tr>
              ) : rows.length ? (
                rows.map((h) => (
                  <tr key={h.id} className="border-b border-ink-700/50 last:border-0 hover:bg-ink-700/30">
                    <td className="px-5 py-4">{h.date}</td>
                    <td className="px-5 py-4 text-white">{h.operation}</td>
                    <td className="px-5 py-4">#{h.lot}</td>
                    <td className="px-5 py-4">{h.acteur}</td>
                    <td className="px-5 py-4 font-mono text-xs text-brand-cyan">{h.hash}</td>
                    <td className="px-5 py-4">{h.nb_scans}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={6} className="px-5 py-4 text-slate-400">Aucune opération enregistrée.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Vérification de preuve d'intégrité */}
      <div className="panel p-6 mt-4">
        <h3 className="text-sm font-semibold text-slate-300 mb-4">Vérifier la preuve d'intégrité</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={proofHash}
            onChange={(e) => setProofHash(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && checkProof()}
            className="flex-1 bg-ink-800 border border-ink-700 rounded-lg px-3 py-2 text-sm text-white focus:border-brand focus:outline-none placeholder:text-slate-500"
            placeholder="Numéro de lot (ex. A-4587) ou référence livraison (ex. LIV-2026-0001)"
          />
          <button className="btn-primary" onClick={checkProof} disabled={checking}>
            <ShieldCheck size={18} /> {checking ? 'Vérification…' : 'Vérifier'}
          </button>
        </div>

        {proofResult && (
          <div className={`mt-4 rounded-lg border p-4 text-sm ${proofResult.existe ? 'border-green-500/40 bg-green-500/10' : 'border-red-500/40 bg-red-500/10'}`}>
            {proofResult.existe ? (
              <div className="text-green-300 space-y-1">
                <div className="font-semibold">✓ Empreinte trouvée</div>
                <div>Lot : <span className="font-mono">{proofResult.lot}</span></div>
                <div>Enregistré le : {proofResult.timestamp}</div>
                <div>Acteur : {proofResult.acteur}</div>
                {typeof proofResult.nb_scans === 'number' && <div>Nombre de scans : {proofResult.nb_scans}</div>}
              </div>
            ) : (
              <div className="text-red-300 font-semibold">✗ Empreinte introuvable — traçabilité non vérifiée</div>
            )}
          </div>
        )}
      </div>
    </>
  )
}
