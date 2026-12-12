import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { livraisonsApi, listerMatieres, listerClients } from '../../services/livraisonsApi.js'
import { api } from '../../services/api.js'
import { ENTREPOTS, MODES_TRANSPORT, fmtNum } from './constants.jsx'

const VIDE = {
  matiere_premiere: '', reference_livraison: '', destinataire: '', transporteur: '', quantite_livree: '',
  entrepot_destination: '', mode_transport: 'Route', date_prevue: '', numero_affaire: '', numero_connaissement: '',
  numero_bon_livraison: '', poids_brut: '', poids_net: '', cout_transport: '0', frais_accessoires: '0',
  commentaires: '', notes_interne: '',
}
// Champs qu'on ne peut plus modifier une fois la livraison expédiée (voir backend)
const VERROUILLES = ['matiere_premiere', 'quantite_livree', 'entrepot_destination']

const toLocalInput = (iso) => (iso ? new Date(new Date(iso) - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '')

// Champ de formulaire. Défini HORS du composant parent : sinon React le recréerait à chaque
// frappe et l'input perdrait le focus.
function Champ({ ctx, k, label, type = 'text', required, children, ...rest }) {
  const { form, set, champs, bloque } = ctx
  return (
    <div>
      <label className="label" htmlFor={k}>{label}{required && ' *'}</label>
      {children || <input id={k} className="input" type={type} required={required} disabled={bloque(k)} value={form[k]} onChange={set(k)} {...rest} />}
      {champs[k] && <p className="mt-1 text-xs text-brand-red">{[].concat(champs[k]).join(' ')}</p>}
    </div>
  )
}

// Formulaire partagé par « Nouvelle livraison » et « Modifier la livraison »
export default function LivraisonForm({ livraison }) {
  const navigate = useNavigate()
  const edition = Boolean(livraison)
  const verrouille = edition && livraison.statut !== 'EN_PREPARATION'
  const [matieres, setMatieres] = useState([])
  const [clients, setClients] = useState([])
  const [form, setForm] = useState(VIDE)
  const [documents, setDocuments] = useState([]) // [{nom, valeur}]
  const [erreur, setErreur] = useState(null)
  const [champs, setChamps] = useState({})
  const [envoi, setEnvoi] = useState(false)

  useEffect(() => {
    listerMatieres().then(setMatieres).catch(() => setErreur('Impossible de charger les matières premières.'))
    listerClients().then(setClients).catch(() => {})
  }, [])

  useEffect(() => {
    if (!livraison) return
    const f = { ...VIDE }
    Object.keys(VIDE).forEach((k) => { if (livraison[k] != null) f[k] = livraison[k] })
    f.date_prevue = toLocalInput(livraison.date_prevue)
    setForm(f)
    setDocuments(Object.entries(livraison.documents_joints || {}).map(([nom, valeur]) => ({ nom, valeur })))
  }, [livraison])

  // Trouver la matière sélectionnée
const matiere = useMemo(() => matieres.find((m) => String(m.id) === String(form.matiere_premiere)), [matieres, form.matiere_premiere])

// Trouver le QR Code associé au lot de cette matière (s'il existe)
const [qrCode, setQrCode] = useState(null)
useEffect(() => {
  if (matiere?.reference) {
    // Charger le QR Code pour ce lot via l'API
    const loadQr = async () => {
      try {
        const data = await api.list('qr-codes')
        // Les données de api.list sont soit un tableau, soit un objet avec results
        const list = Array.isArray(data) ? data : (data.results || [])
        const found = list.find(q => q.lot === matiere.reference)
        setQrCode(found)
      } catch (e) {
        console.error('QR Code non trouvé', e)
      }
    }
    loadQr()
  }
}, [matiere])
  const qte = Number(form.quantite_livree) || 0
  const stockApres = matiere ? Number(matiere.quantite) - qte : null
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const bloque = (k) => verrouille && VERROUILLES.includes(k)

  const soumettre = async (e) => {
    e.preventDefault()
    setErreur(null); setChamps({}); setEnvoi(true)
    const body = { ...form }
    // Les champs vides facultatifs sont retirés (le backend applique ses valeurs par défaut)
    ;['reference_livraison', 'date_prevue', 'poids_brut', 'poids_net'].forEach((k) => { if (body[k] === '') delete body[k] })
    if (body.date_prevue) body.date_prevue = new Date(body.date_prevue).toISOString()
    body.documents_joints = Object.fromEntries(documents.filter((d) => d.nom.trim()).map((d) => [d.nom.trim(), d.valeur]))
    if (edition) body.reference_livraison = livraison.reference_livraison
    try {
      const res = edition ? await livraisonsApi.update(livraison.id, body) : await livraisonsApi.create(body)
      navigate(`/livraisons/${res.id}`)
    } catch (err) {
      setErreur(err.status === 400 ? 'Veuillez corriger les champs en erreur.' : err.message)
      setChamps(err.fields || {})
      if (err.fields?.non_field_errors) setErreur(err.fields.non_field_errors.join(' '))
      if (err.fields?.detail) setErreur(String(err.fields.detail))
    } finally { setEnvoi(false) }
  }

  const ctx = { form, set, champs, bloque }

  return (
    <form onSubmit={soumettre} className="space-y-6">
      {erreur && <div className="rounded border border-red-500/50 bg-red-500/20 p-3 text-sm text-red-400">{erreur}</div>}
      {verrouille && <div className="rounded border border-brand-amber/40 bg-brand-amber/10 p-3 text-sm text-brand-amber">Livraison déjà expédiée : matière, quantité et entrepôts ne sont plus modifiables.</div>}

      <section className="panel p-6">
        <h2 className="mb-4 font-bold text-white">Matière et quantité</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Champ ctx={ctx} k="matiere_premiere" label="Matière première" required>
            <select id="matiere_premiere" className="input" required disabled={bloque('matiere_premiere')} value={form.matiere_premiere} onChange={set('matiere_premiere')}>
              <option value="">Choisir…</option>
              {matieres.map((m) => <option key={m.id} value={m.id}>{m.reference} – {m.nom} ({m.entrepot})</option>)}
            </select>
          </Champ>
          <div>
            <label className="label">Entrepôt source (auto)</label>
            <input className="input" disabled value={matiere ? matiere.entrepot : livraison?.entrepot_source || ''} />
          </div>
          <div>
            <label className="label">Stock disponible</label>
            <input className="input" disabled value={matiere ? `${fmtNum(matiere.quantite)} ${matiere.unite}` : '—'} />
          </div>
          <Champ ctx={ctx} k="quantite_livree" label={`Quantité livrée${matiere ? ` (${matiere.unite})` : ''}`} type="number" required step="0.001" min="0.001" />
          <Champ ctx={ctx} k="entrepot_destination" label="Entrepôt destination" required list="entrepots" />
          <div className="flex flex-col gap-2">
            {qrCode && (
              <div className="rounded-xl bg-white p-2 flex flex-col items-center">
                <img src={qrCode.image_url} alt="QR Code" className="w-24 h-24" />
                <span className="text-xs font-bold text-black mt-1">Lot: {qrCode.lot}</span>
              </div>
            )}
            <button
              type="button"
              className="btn-ghost text-xs"
              onClick={async () => {
                try {
                  const data = await api.list('qr-codes')
                  const list = Array.isArray(data) ? data : (data.results || [])
                  const found = list.find(q => q.lot === matiere.reference)
                  setQrCode(found)
                } catch (e) { console.error('Erreur actualisation', e) }
              }}
            >
              Actualiser le QR
            </button>
          </div>
          <datalist id="entrepots">{ENTREPOTS.filter((e) => e.toLowerCase() !== matiere?.entrepot?.toLowerCase()).map((e) => <option key={e} value={e} />)}</datalist>
          {stockApres !== null && qte > 0 && (
            <div className="self-end pb-2 text-sm">
              <span className={stockApres < 0 ? 'text-brand-red' : stockApres <= Number(matiere.seuil_alerte) ? 'text-brand-amber' : 'text-brand-green'}>
                Stock source après expédition : {fmtNum(stockApres)} {matiere.unite}{stockApres < 0 ? ' (insuffisant)' : stockApres <= Number(matiere.seuil_alerte) ? ' (sous le seuil d\'alerte)' : ''}
              </span>
            </div>
          )}
        </div>
      </section>

      <section className="panel p-6">
        <h2 className="mb-4 font-bold text-white">Parties et transport</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Champ ctx={ctx} k="destinataire" label="Destinataire" required>
            <div className="space-y-1">
              <input
                id="destinataire"
                className="input"
                required
                list="clients_list"
                placeholder="Nom du destinataire ou client…"
                value={form.destinataire}
                onChange={set('destinataire')}
              />
              <datalist id="clients_list">
                {clients.map((c) => {
                  const nomComplet = `${c.prenom} ${c.nom}`.trim()
                  const label = c.entreprise ? `${nomComplet} (${c.entreprise})` : nomComplet
                  return <option key={c.id} value={label} />
                })}
              </datalist>
            </div>
          </Champ>
          <Champ ctx={ctx} k="transporteur" label="Transporteur" required />
          <Champ ctx={ctx} k="mode_transport" label="Mode de transport" required>
            <select id="mode_transport" className="input" value={form.mode_transport} onChange={set('mode_transport')}>
              {MODES_TRANSPORT.map((m) => <option key={m}>{m}</option>)}
            </select>
          </Champ>
          <Champ ctx={ctx} k="date_prevue" label="Date de livraison prévue" type="datetime-local" />
          <Champ ctx={ctx} k="numero_affaire" label="N° d'affaire" />
          <Champ ctx={ctx} k="numero_connaissement" label="N° de connaissement" />
          <Champ ctx={ctx} k="numero_bon_livraison" label="N° bon de livraison" />
          <Champ ctx={ctx} k="reference_livraison" label="Référence (auto si vide)" disabled={edition} placeholder="LIV-2026-0001" />
        </div>
      </section>

      <section className="panel p-6">
        <h2 className="mb-4 font-bold text-white">Poids et coûts</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Champ ctx={ctx} k="poids_brut" label="Poids brut" type="number" step="0.001" min="0" />
          <Champ ctx={ctx} k="poids_net" label="Poids net" type="number" step="0.001" min="0" />
          <Champ ctx={ctx} k="cout_transport" label="Coût transport" type="number" step="0.001" min="0" />
          <Champ ctx={ctx} k="frais_accessoires" label="Frais accessoires" type="number" step="0.001" min="0" />
        </div>
      </section>

      <section className="panel p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold text-white">Documents joints</h2>
          <button type="button" className="btn-ghost !py-1.5" onClick={() => setDocuments([...documents, { nom: '', valeur: '' }])}><Plus size={16} /> Ajouter</button>
        </div>
        {documents.length === 0 && <p className="text-sm text-slate-500">Aucun document. Indiquez le nom et la référence (ou le lien) de chaque pièce : bon de livraison, facture, certificat…</p>}
        {documents.map((d, i) => (
          <div key={i} className="mb-2 flex gap-2">
            <input className="input" placeholder="Nom (ex. Facture)" value={d.nom} onChange={(e) => setDocuments(documents.map((x, j) => (j === i ? { ...x, nom: e.target.value } : x)))} />
            <input className="input" placeholder="Référence ou lien" value={d.valeur} onChange={(e) => setDocuments(documents.map((x, j) => (j === i ? { ...x, valeur: e.target.value } : x)))} />
            <button type="button" className="btn-ghost !p-2.5" aria-label="Retirer" onClick={() => setDocuments(documents.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
          </div>
        ))}
        {champs.documents_joints && <p className="mt-1 text-xs text-brand-red">{[].concat(champs.documents_joints).join(' ')}</p>}
      </section>

      <section className="panel p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="commentaires">Commentaires</label><textarea id="commentaires" rows={3} className="input" value={form.commentaires} onChange={set('commentaires')} /></div>
          <div><label className="label" htmlFor="notes_interne">Notes internes</label><textarea id="notes_interne" rows={3} className="input" value={form.notes_interne} onChange={set('notes_interne')} /></div>
        </div>
      </section>

      <div className="flex justify-end gap-3">
        <button type="button" className="btn-ghost" onClick={() => navigate(edition ? `/livraisons/${livraison.id}` : '/livraisons')}>Annuler</button>
        <button type="submit" className="btn-primary" disabled={envoi}>{envoi ? 'Enregistrement…' : edition ? 'Enregistrer les modifications' : 'Créer la livraison'}</button>
      </div>
    </form>
  )
}
