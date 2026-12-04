import { useState } from 'react'
import { Plus, Pencil, Trash2, Eye, X } from 'lucide-react'
import PageHeader from './PageHeader.jsx'

// Page de gestion réutilisable : tableau + boutons Ajouter / Consulter / Modifier / Supprimer.
// Chaque membre l'utilise en lui donnant ses colonnes (columns) et ses champs de formulaire (fields).
// Les données restent en mémoire (useState) tant que le backend n'est pas branché.
export default function CrudPage({ title, subtitle, addLabel, initialData, columns, fields }) {
  const [rows, setRows] = useState(initialData)
  const [modal, setModal] = useState(null) // { mode: 'add' | 'edit' | 'view', row }
  const [form, setForm] = useState({})

  const open = (mode, row = {}) => { setForm(row); setModal({ mode, row }) }
  const close = () => setModal(null)

  const save = (e) => {
    e.preventDefault()
    if (modal.mode === 'add') setRows([...rows, { ...form, id: Date.now() }])
    else setRows(rows.map((r) => (r.id === form.id ? form : r)))
    close()
  }
  const remove = (row) => {
    if (window.confirm('Supprimer cet élément ?')) setRows(rows.filter((r) => r.id !== row.id))
  }

  const readOnly = modal?.mode === 'view'

  return (
    <>
      <PageHeader title={title} subtitle={subtitle}>
        <button className="btn-primary" onClick={() => open('add')}><Plus size={18} /> {addLabel}</button>
      </PageHeader>

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-700 text-xs text-slate-400">
              {columns.map((c) => <th key={c.key} className="px-5 py-4 font-medium">{c.label}</th>)}
              <th className="px-5 py-4 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-ink-700/50 last:border-0 hover:bg-ink-700/30">
                {columns.map((c) => (
                  <td key={c.key} className="px-5 py-4 text-slate-200">{c.render ? c.render(row) : row[c.key]}</td>
                ))}
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-1">
                    <button className="rounded-lg p-2 text-slate-400 hover:bg-ink-600 hover:text-white" onClick={() => open('view', row)} aria-label="Consulter"><Eye size={17} /></button>
                    <button className="rounded-lg p-2 text-slate-400 hover:bg-ink-600 hover:text-brand-cyan" onClick={() => open('edit', row)} aria-label="Modifier"><Pencil size={17} /></button>
                    <button className="rounded-lg p-2 text-slate-400 hover:bg-ink-600 hover:text-brand-red" onClick={() => remove(row)} aria-label="Supprimer"><Trash2 size={17} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={columns.length + 1} className="px-5 py-10 text-center text-slate-500">Aucun élément. Utilisez le bouton « {addLabel} » pour commencer.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={close}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="panel w-full max-w-lg bg-ink-800 p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {modal.mode === 'add' ? addLabel : modal.mode === 'edit' ? 'Modifier' : 'Détails'}
              </h2>
              <button type="button" onClick={close} className="text-slate-400 hover:text-white" aria-label="Fermer"><X size={20} /></button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.key}>
                  <label className="label" htmlFor={f.key}>{f.label}</label>
                  {f.options ? (
                    <select id={f.key} className="input" disabled={readOnly} value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>
                      <option value="">Choisir…</option>
                      {f.options.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input id={f.key} className="input" required type={f.type || 'text'} disabled={readOnly} value={form[f.key] ?? ''}
                      onChange={(e) => setForm({ ...form, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value })} />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className="btn-ghost" onClick={close}>{readOnly ? 'Fermer' : 'Annuler'}</button>
              {!readOnly && <button type="submit" className="btn-primary">Enregistrer</button>}
            </div>
          </form>
        </div>
      )}
    </>
  )
}
