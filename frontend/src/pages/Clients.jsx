// PERSONNE 2 : Gestion des clients (branchée sur l'API Django : /api/clients/)
import { useEffect, useRef, useState } from 'react'
import { Plus, Pencil, Trash2, Eye, X, Search } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'

const URL = '/api/clients/'

const fields = [
  { key: 'nom', label: 'Nom', required: true },
  { key: 'prenom', label: 'Prénom', required: true },
  { key: 'entreprise', label: 'Entreprise' },
  { key: 'telephone', label: 'Téléphone', type: 'tel', required: true },
  { key: 'email', label: 'Email', type: 'email', required: true },
  { key: 'adresse', label: 'Adresse' },
]
const VIDE = Object.fromEntries(fields.map((f) => [f.key, '']))

// Appel à l'API qui garde les messages d'erreur renvoyés par Django (ex. email déjà utilisé).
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
  const details = err.details || {}
  const lignes = Object.entries(details).map(([cle, val]) => {
    const label = fields.find((f) => f.key === cle)?.label
    const texte = Array.isArray(val) ? val.join(' ') : String(val)
    return label ? `${label} : ${texte}` : texte
  })
  if (lignes.length) return lignes.join(' • ')
  return err instanceof TypeError ? 'Serveur injoignable. Vérifiez que le backend Django est lancé.' : err.message
}

export default function Clients() {
  const [clients, setClients] = useState([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [erreur, setErreur] = useState('')
  const [modal, setModal] = useState(null) // { mode: 'add' | 'edit' | 'view' }
  const [form, setForm] = useState(VIDE)
  const [erreurForm, setErreurForm] = useState('')
  const [saving, setSaving] = useState(false)
  const dernier = useRef(0)

  const charger = async (q = search) => {
    const num = ++dernier.current
    setLoading(true)
    try {
      const params = new URLSearchParams({ page_size: '100' })
      if (q.trim()) params.set('search', q.trim())
      const data = await appeler(`${URL}?${params}`)
      if (num !== dernier.current) return // une recherche plus récente est en cours
      const liste = data.results ?? data
      setClients(liste)
      setTotal(data.count ?? liste.length)
      setErreur('')
    } catch (err) {
      if (num === dernier.current) setErreur(messageErreur(err))
    } finally {
      if (num === dernier.current) setLoading(false)
    }
  }

  // Recherche : on attend 300 ms après la dernière frappe avant d'interroger l'API.
  useEffect(() => {
    const t = setTimeout(() => charger(search), 300)
    return () => clearTimeout(t)
  }, [search])

  const open = (mode, row = VIDE) => { setForm({ ...VIDE, ...row }); setErreurForm(''); setModal({ mode }) }
  const close = () => setModal(null)

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErreurForm('')
    try {
      const payload = Object.fromEntries(fields.map((f) => [f.key, form[f.key]]))
      if (modal.mode === 'add') await appeler(URL, { method: 'POST', body: JSON.stringify(payload) })
      else await appeler(`${URL}${form.id}/`, { method: 'PUT', body: JSON.stringify(payload) })
      close()
      await charger()
    } catch (err) {
      setErreurForm(messageErreur(err))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (row) => {
    if (!window.confirm(`Supprimer le client ${row.prenom} ${row.nom} ?`)) return
    try {
      await appeler(`${URL}${row.id}/`, { method: 'DELETE' })
      await charger()
    } catch (err) {
      setErreur(messageErreur(err))
    }
  }

  const readOnly = modal?.mode === 'view'
  const colonnes = ['Client', 'Entreprise', 'Téléphone', 'Adresse']

  return (
    <>
      <PageHeader title="Gestion des clients" subtitle="Ajoutez, recherchez et suivez vos clients.">
        <button className="btn-primary" onClick={() => open('add')}><Plus size={18} /> Ajouter un client</button>
      </PageHeader>

      <div className="relative mb-4 max-w-md">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input pl-9" type="search" placeholder="Rechercher (nom, entreprise, email, téléphone…)"
          value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Rechercher un client" />
      </div>

      {erreur && <p className="mb-4 rounded-lg border border-brand-red/40 bg-brand-red/10 px-4 py-3 text-sm text-brand-red" role="alert">{erreur}</p>}

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-700 text-xs text-slate-400">
              {colonnes.map((c) => <th key={c} className="px-5 py-4 font-medium">{c}</th>)}
              <th className="px-5 py-4 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((row) => (
              <tr key={row.id} className="group border-b border-ink-700/50 last:border-0 hover:bg-ink-700/30">
                <td className="px-5 py-4 text-slate-200">
                  <div className="font-medium text-white">{row.prenom} {row.nom}</div>
                  <div className="text-xs text-slate-500">{row.email}</div>
                </td>
                <td className="px-5 py-4 text-slate-200">{row.entreprise || '—'}</td>
                <td className="px-5 py-4 text-slate-200">{row.telephone}</td>
                <td className="px-5 py-4 text-slate-200 max-w-[200px] truncate" title={row.adresse}>{row.adresse || '—'}</td>
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <button className="rounded-lg p-2 text-slate-400 hover:bg-ink-600 hover:text-white" onClick={() => open('view', row)} aria-label="Consulter"><Eye size={17} /></button>
                    <button className="rounded-lg p-2 text-slate-400 hover:bg-ink-600 hover:text-brand-cyan" onClick={() => open('edit', row)} aria-label="Modifier"><Pencil size={17} /></button>
                    <button className="rounded-lg p-2 text-slate-400 hover:bg-ink-600 hover:text-brand-red" onClick={() => remove(row)} aria-label="Supprimer"><Trash2 size={17} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && clients.length === 0 && !erreur && (
              <tr><td colSpan={colonnes.length + 1} className="px-5 py-10 text-center text-slate-500">
                {search.trim() ? 'Aucun client ne correspond à votre recherche.' : 'Aucun client. Utilisez le bouton « Ajouter un client » pour commencer.'}
              </td></tr>
            )}
            {loading && clients.length === 0 && (
              <tr><td colSpan={colonnes.length + 1} className="px-5 py-10 text-center text-slate-500">Chargement…</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {total > clients.length && (
        <p className="mt-3 text-xs text-slate-500">{clients.length} clients affichés sur {total} : affinez la recherche pour voir les autres.</p>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={close}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="panel w-full max-w-lg bg-ink-800 p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {modal.mode === 'add' ? 'Ajouter un client' : modal.mode === 'edit' ? 'Modifier le client' : 'Détails du client'}
              </h2>
              <button type="button" onClick={close} className="text-slate-400 hover:text-white" aria-label="Fermer"><X size={20} /></button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.key} className={f.key === 'adresse' ? 'sm:col-span-2' : ''}>
                  <label className="label" htmlFor={f.key}>{f.label}</label>
                  <input id={f.key} className="input" type={f.type || 'text'} required={f.required} disabled={readOnly}
                    value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                </div>
              ))}
            </div>
            {erreurForm && <p className="mt-4 text-sm text-brand-red" role="alert">{erreurForm}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className="btn-ghost" onClick={close}>{readOnly ? 'Fermer' : 'Annuler'}</button>
              {!readOnly && <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>}
            </div>
          </form>
        </div>
      )}
    </>
  )
}
