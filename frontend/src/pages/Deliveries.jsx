// PERSONNE 4 : Gestion des livraisons (branchée sur l'API Django : /api/livraisons/)
import { useEffect, useRef, useState } from 'react'
import { Plus, Trash2, X, Search, Truck, PackageCheck, MapPin, BadgeCheck, Ban } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import DeliveryTracker from '../components/DeliveryTracker.jsx'

const URL = '/api/livraisons/'
const URL_MATIERES = '/api/matieres-premieres/?page_size=100'

const STATUTS = [
  ['', 'Tous les statuts'], ['EN_PREPARATION', 'En préparation'], ['EN_TRANSIT', 'En transit'],
  ['EN_ATTENTE', 'En attente de réception'], ['REÇUE', 'Reçue'], ['VALIDEE', 'Validée'], ['ANNULEE', 'Annulée'],
]
// Étape du suivi visuel (DeliveryTracker) selon le statut de la livraison
const ETAPE = { EN_PREPARATION: 'Préparation', EN_TRANSIT: 'Transit', EN_ATTENTE: 'Transit', 'REÇUE': 'Livrée', VALIDEE: 'Livrée' }

const fields = [
  { key: 'reference_livraison', label: 'Référence', required: true },
  { key: 'fournisseur', label: 'Fournisseur', required: true },
  { key: 'destinataire', label: 'Destinataire', required: true },
  { key: 'transporteur', label: 'Transporteur', required: true },
  { key: 'mode_transport', label: 'Mode de transport', required: true },
  { key: 'entrepot_source', label: 'Entrepôt source', required: true },
  { key: 'entrepot_destination', label: 'Entrepôt destination', required: true },
  { key: 'quantite_livree', label: 'Quantité livrée', type: 'number', step: '0.001', required: true },
  { key: 'unite', label: 'Unité', required: true },
  { key: 'cout_transport', label: 'Coût du transport', type: 'number', step: '0.001' },
  { key: 'frais_accessoires', label: 'Frais accessoires', type: 'number', step: '0.001' },
  { key: 'numero_bon_livraison', label: 'N° bon de livraison' },
]
const VIDE = { matiere_premiere: '', ...Object.fromEntries(fields.map((f) => [f.key, ''])) }

// Appel à l'API qui garde les messages d'erreur renvoyés par Django.
async function appeler(url, options = {}) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options })
  if (res.status === 204) return null
  let data = null
  try { data = await res.json() } catch { /* réponse sans JSON */ }
  if (!res.ok) {
    const err = new Error(`Erreur ${res.status}`)
    err.details = data && typeof data === 'object' ? data : {}
    throw err
  }
  return data
}

function messageErreur(err) {
  const lignes = Object.entries(err.details || {}).map(([cle, val]) => {
    const label = fields.find((f) => f.key === cle)?.label
    const texte = Array.isArray(val) ? val.join(' ') : String(val)
    return label ? `${label} : ${texte}` : texte
  })
  if (lignes.length) return lignes.join(' • ')
  return err instanceof TypeError ? 'Serveur injoignable. Vérifiez que le backend Django est lancé.' : err.message
}

export default function Deliveries() {
  const [livraisons, setLivraisons] = useState([])
  const [matieres, setMatieres] = useState([])
  const [search, setSearch] = useState('')
  const [statut, setStatut] = useState('')
  const [loading, setLoading] = useState(true)
  const [erreur, setErreur] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(VIDE)
  const [erreurForm, setErreurForm] = useState('')
  const [saving, setSaving] = useState(false)
  const dernier = useRef(0)

  const charger = async () => {
    const num = ++dernier.current
    setLoading(true)
    try {
      const params = new URLSearchParams({ page_size: '100' })
      if (search.trim()) params.set('search', search.trim())
      if (statut) params.set('statut', statut)
      const data = await appeler(`${URL}?${params}`)
      if (num !== dernier.current) return
      setLivraisons(data.results ?? data)
      setErreur('')
    } catch (err) {
      if (num === dernier.current) setErreur(messageErreur(err))
    } finally {
      if (num === dernier.current) setLoading(false)
    }
  }

  useEffect(() => {
    const t = setTimeout(charger, 300)
    return () => clearTimeout(t)
  }, [search, statut])

  useEffect(() => {
    appeler(URL_MATIERES).then((d) => setMatieres(d.results ?? d)).catch(() => {})
  }, [])

  const ouvrir = () => { setForm(VIDE); setErreurForm(''); setModal(true) }

  const choisirMatiere = (id) => {
    const m = matieres.find((x) => String(x.id) === String(id))
    setForm({ ...form, matiere_premiere: id, ...(m ? { unite: m.unite, fournisseur: m.fournisseur, entrepot_source: m.entrepot } : {}) })
  }

  const creer = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErreurForm('')
    try {
      const payload = { matiere_premiere: Number(form.matiere_premiere) }
      fields.forEach((f) => { if (form[f.key] !== '') payload[f.key] = form[f.key] })
      await appeler(URL, { method: 'POST', body: JSON.stringify(payload) })
      setModal(false)
      await charger()
    } catch (err) {
      setErreurForm(messageErreur(err))
    } finally {
      setSaving(false)
    }
  }

  // Actions du workflow : envoyer, confirmer-arrivee, receptionner, valider, annuler
  const agir = async (row, action, body = {}) => {
    try {
      await appeler(`${URL}${row.id}/${action}/`, { method: 'POST', body: JSON.stringify(body) })
      await charger()
    } catch (err) {
      setErreur(messageErreur(err))
    }
  }

  const receptionner = (row) => {
    const saisie = window.prompt(`Quantité acceptée (livrée : ${row.quantite_livree} ${row.unite}) :`, row.quantite_livree)
    if (saisie === null) return
    agir(row, 'receptionner', { quantite_acceptee: saisie })
  }
  const annuler = (row) => {
    const raison = window.prompt(`Raison de l'annulation de ${row.reference_livraison} :`, '')
    if (raison === null) return
    agir(row, 'annuler', { raison })
  }
  const supprimer = async (row) => {
    if (!window.confirm(`Supprimer la livraison ${row.reference_livraison} ?`)) return
    try {
      await appeler(`${URL}${row.id}/`, { method: 'DELETE' })
      await charger()
    } catch (err) {
      setErreur(messageErreur(err))
    }
  }

  const btn = 'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-ink-600'
  const colonnes = ['Référence', 'Matière première', 'Quantité', 'Trajet', 'Suivi', 'Statut']

  return (
    <>
      <PageHeader title="Gestion des livraisons" subtitle="Créez, expédiez et réceptionnez vos livraisons de matières premières.">
        <button className="btn-primary" onClick={ouvrir}><Plus size={18} /> Créer une livraison</button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative w-full max-w-md">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" type="search" placeholder="Rechercher (référence, fournisseur, transporteur…)"
            value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Rechercher une livraison" />
        </div>
        <select className="input w-56" value={statut} onChange={(e) => setStatut(e.target.value)} aria-label="Filtrer par statut">
          {STATUTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {erreur && <p className="mb-4 rounded-lg border border-brand-red/40 bg-brand-red/10 px-4 py-3 text-sm text-brand-red" role="alert">{erreur}</p>}

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-700 text-xs text-slate-400">
              {colonnes.map((c) => <th key={c} className="px-5 py-4 font-medium">{c}</th>)}
              <th className="px-5 py-4 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {livraisons.map((row) => (
              <tr key={row.id} className="border-b border-ink-700/50 last:border-0 hover:bg-ink-700/30">
                <td className="px-5 py-4 font-medium text-white">{row.reference_livraison}<div className="text-xs font-normal text-slate-500">{row.transporteur}</div></td>
                <td className="px-5 py-4 text-slate-200">{row.matiere_nom}</td>
                <td className="px-5 py-4 text-slate-200">{row.quantite_livree} {row.unite}{row.quantite_acceptee !== null && <div className="text-xs text-slate-500">acceptée : {row.quantite_acceptee}</div>}</td>
                <td className="px-5 py-4 text-slate-200">{row.entrepot_source} → {row.entrepot_destination}</td>
                <td className="px-5 py-4">{ETAPE[row.statut] ? <div className="w-48"><DeliveryTracker currentStatus={ETAPE[row.statut]} /></div> : '—'}</td>
                <td className="px-5 py-4"><StatusBadge>{row.statut_label}</StatusBadge></td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap justify-end gap-1">
                    {row.statut === 'EN_PREPARATION' && <button className={btn} onClick={() => agir(row, 'envoyer')}><Truck size={14} /> Envoyer</button>}
                    {row.statut === 'EN_TRANSIT' && <button className={btn} onClick={() => agir(row, 'confirmer-arrivee')}><MapPin size={14} /> Arrivée</button>}
                    {row.statut === 'EN_ATTENTE' && <button className={btn} onClick={() => receptionner(row)}><PackageCheck size={14} /> Réceptionner</button>}
                    {row.statut === 'REÇUE' && <button className={btn} onClick={() => agir(row, 'valider')}><BadgeCheck size={14} /> Valider</button>}
                    {['EN_PREPARATION', 'EN_TRANSIT', 'EN_ATTENTE'].includes(row.statut) && <button className={`${btn} hover:text-brand-red`} onClick={() => annuler(row)}><Ban size={14} /> Annuler</button>}
                    {['EN_PREPARATION', 'ANNULEE'].includes(row.statut) && <button className={`${btn} hover:text-brand-red`} onClick={() => supprimer(row)} aria-label="Supprimer"><Trash2 size={14} /></button>}
                  </div>
                </td>
              </tr>
            ))}
            {!loading && livraisons.length === 0 && !erreur && (
              <tr><td colSpan={colonnes.length + 1} className="px-5 py-10 text-center text-slate-500">Aucune livraison. Utilisez « Créer une livraison » pour commencer.</td></tr>
            )}
            {loading && livraisons.length === 0 && (
              <tr><td colSpan={colonnes.length + 1} className="px-5 py-10 text-center text-slate-500">Chargement…</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setModal(false)}>
          <form onSubmit={creer} onClick={(e) => e.stopPropagation()} className="panel max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-ink-800 p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Créer une livraison</h2>
              <button type="button" onClick={() => setModal(false)} className="text-slate-400 hover:text-white" aria-label="Fermer"><X size={20} /></button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="matiere_premiere">Matière première</label>
                <select id="matiere_premiere" className="input" required value={form.matiere_premiere} onChange={(e) => choisirMatiere(e.target.value)}>
                  <option value="">Choisir…</option>
                  {matieres.map((m) => <option key={m.id} value={m.id}>{m.reference} - {m.nom} (stock : {m.quantite} {m.unite})</option>)}
                </select>
              </div>
              {fields.map((f) => (
                <div key={f.key}>
                  <label className="label" htmlFor={f.key}>{f.label}</label>
                  <input id={f.key} className="input" type={f.type || 'text'} step={f.step} min={f.type === 'number' ? '0' : undefined}
                    required={f.required} value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                </div>
              ))}
            </div>
            {erreurForm && <p className="mt-4 text-sm text-brand-red" role="alert">{erreurForm}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Annuler</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
