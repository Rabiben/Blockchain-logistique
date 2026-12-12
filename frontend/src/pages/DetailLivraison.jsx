// PERSONNE 4 : détail d'une livraison, timeline et actions du workflow
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, Check, Pencil, Truck, PackageCheck, BadgeCheck, XCircle, MapPinned } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import { LivraisonBadge, fmtDate, fmtNum } from '../components/livraisons/constants.jsx'
import { livraisonsApi } from '../services/livraisonsApi.js'

const ETAPES = [
  { statut: 'EN_PREPARATION', label: 'Préparation' },
  { statut: 'EN_TRANSIT', label: 'Transit' },
  { statut: 'EN_ATTENTE', label: 'Attente réception' },
  { statut: 'REÇUE', label: 'Reçue' },
  { statut: 'VALIDEE', label: 'Validée' },
]
const ACTIONS_LIBELLES = {
  CREATION: 'Création', MODIFICATION: 'Modification', EXPEDITION: 'Expédition', ARRIVEE: 'Arrivée',
  RECEPTION: 'Réception', RECLAMATION: 'Réclamation', VALIDATION: 'Validation', ANNULATION: 'Annulation',
}

function Info({ label, children }) {
  return <div><dt className="text-xs text-slate-400">{label}</dt><dd className="mt-0.5 text-sm font-medium text-white">{children || '—'}</dd></div>
}

// Barre de progression des étapes (une livraison annulée n'affiche que le badge rouge)
function Etapes({ statut }) {
  const index = ETAPES.findIndex((e) => e.statut === statut)
  return (
    <div className="flex items-start justify-between">
      {ETAPES.map((e, i) => {
        const fait = index >= i
        return (
          <div key={e.statut} className="relative flex flex-1 flex-col items-center gap-2">
            {i > 0 && <div className={`absolute right-1/2 top-3 h-0.5 w-full ${index >= i ? 'bg-brand' : 'bg-ink-700'}`} />}
            <div className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 ${fait ? 'border-brand bg-brand text-white' : 'border-ink-700 bg-ink-900'}`}>
              {fait && <Check size={14} strokeWidth={3} />}
            </div>
            <span className={`text-center text-[10px] font-bold uppercase ${fait ? 'text-brand' : 'text-slate-500'}`}>{e.label}</span>
          </div>
        )
      })}
    </div>
  )
}

export default function DetailLivraison() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [l, setL] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [alertes, setAlertes] = useState([])
  const [panneau, setPanneau] = useState(null) // 'reception' | 'annulation'
  const [qteAcceptee, setQteAcceptee] = useState('')
  const [texte, setTexte] = useState('')
  const [occupe, setOccupe] = useState(false)

  const charger = useCallback(() => livraisonsApi.get(id).then(setL).catch((e) => setErreur(e.message)), [id])
  useEffect(() => { charger() }, [charger])

  const lancer = async (operation) => {
    setErreur(null); setOccupe(true)
    try {
      const res = await operation()
      setL(res.livraison); setAlertes(res.alertes || []); setPanneau(null); setTexte('')
    } catch (e) { setErreur(e.message) } finally { setOccupe(false) }
  }

  const supprimer = async () => {
    if (!window.confirm('Supprimer définitivement cette livraison ?')) return
    try { await livraisonsApi.remove(id); navigate('/livraisons') } catch (e) { setErreur(e.message) }
  }

  if (!l) return erreur ? <div className="rounded border border-red-500/50 bg-red-500/20 p-3 text-sm text-red-400">{erreur}</div> : <div className="p-10 text-center text-white">Chargement…</div>

  const peut = (s) => l.transitions_possibles.includes(s)
  const documents = Object.entries(l.documents_joints || {})

  return (
    <>
      <PageHeader title={l.reference_livraison} subtitle={`${l.matiere_nom} · ${fmtNum(l.quantite_livree)} ${l.unite} · ${l.entrepot_source} → ${l.entrepot_destination}`}>
        <LivraisonBadge statut={l.statut} />
        {!['VALIDEE', 'ANNULEE'].includes(l.statut) && <Link to={`/livraisons/${l.id}/edit`} className="btn-ghost"><Pencil size={16} /> Modifier</Link>}
        {['EN_PREPARATION', 'ANNULEE'].includes(l.statut) && <button className="btn-danger" onClick={supprimer}>Supprimer</button>}
        <Link to="/livraisons" className="btn-ghost">Retour</Link>
      </PageHeader>

      {erreur && <div className="mb-4 rounded border border-red-500/50 bg-red-500/20 p-3 text-sm text-red-400">{erreur}</div>}
      {alertes.map((a) => <div key={a} className="mb-4 flex items-center gap-2 rounded border border-brand-amber/40 bg-brand-amber/10 p-3 text-sm text-brand-amber"><AlertTriangle size={16} /> {a}</div>)}
      {l.ecart_quantite != null && Number(l.ecart_quantite) > 0 && (
        <div className="mb-4 flex items-center gap-2 rounded border border-brand-red/40 bg-brand-red/10 p-3 text-sm text-brand-red"><AlertTriangle size={16} /> Réclamation : {fmtNum(l.ecart_quantite)} {l.unite} manquants à la réception.</div>
      )}

      <section className="panel mb-6 p-6">
        {l.statut === 'ANNULEE' ? <p className="flex items-center gap-2 text-brand-red"><XCircle size={18} /> Livraison annulée</p> : <Etapes statut={l.statut} />}
        <div className="mt-6 flex flex-wrap gap-3 border-t border-ink-700 pt-5">
          {peut('EN_TRANSIT') && <button className="btn-primary" disabled={occupe} onClick={() => lancer(() => livraisonsApi.envoyer(l.id))}><Truck size={16} /> Envoyer en transport</button>}
          {peut('EN_ATTENTE') && <button className="btn-primary" disabled={occupe} onClick={() => lancer(() => livraisonsApi.arrivee(l.id))}><MapPinned size={16} /> Confirmer l'arrivée</button>}
          {peut('REÇUE') && <button className="btn-primary" disabled={occupe} onClick={() => { setPanneau('reception'); setQteAcceptee(l.quantite_livree) }}><PackageCheck size={16} /> Confirmer la réception</button>}
          {peut('VALIDEE') && <button className="btn-primary" disabled={occupe} onClick={() => lancer(() => livraisonsApi.valider(l.id))}><BadgeCheck size={16} /> Valider</button>}
          {peut('ANNULEE') && <button className="btn-danger" disabled={occupe} onClick={() => { setPanneau('annulation'); setTexte('') }}><XCircle size={16} /> Annuler</button>}
          {l.transitions_possibles.length === 0 && <p className="text-sm text-slate-400">Aucune action possible : livraison terminée.</p>}
        </div>

        {panneau === 'reception' && (
          <div className="mt-4 grid gap-3 rounded-xl bg-ink-800 p-4 sm:grid-cols-3">
            <div><label className="label">Quantité acceptée ({l.unite}) — max {fmtNum(l.quantite_livree)}</label>
              <input className="input" type="number" step="0.001" min="0" max={l.quantite_livree} value={qteAcceptee} onChange={(e) => setQteAcceptee(e.target.value)} /></div>
            <div className="sm:col-span-2"><label className="label">Commentaires (état, écart…)</label>
              <input className="input" value={texte} onChange={(e) => setTexte(e.target.value)} /></div>
            <div className="flex justify-end gap-2 sm:col-span-3">
              <button className="btn-ghost" onClick={() => setPanneau(null)}>Fermer</button>
              <button className="btn-primary" disabled={occupe || qteAcceptee === ''} onClick={() => lancer(() => livraisonsApi.reception(l.id, qteAcceptee, texte))}>Enregistrer la réception</button>
            </div>
          </div>
        )}
        {panneau === 'annulation' && (
          <div className="mt-4 grid gap-3 rounded-xl bg-ink-800 p-4">
            <div><label className="label">Raison de l'annulation *</label><input className="input" value={texte} onChange={(e) => setTexte(e.target.value)} /></div>
            <div className="flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setPanneau(null)}>Fermer</button>
              <button className="btn-danger" disabled={occupe || !texte.trim()} onClick={() => lancer(() => livraisonsApi.annuler(l.id, texte))}>Confirmer l'annulation</button>
            </div>
          </div>
        )}
      </section>

      <section className="panel p-6">
        <h2 className="mb-4 font-bold text-white">Client et contact</h2>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Info label="Destinataire"><span className="flex items-center gap-2"><span>{l.destinataire}</span></span></Info>
          <Info label="Téléphone">
            <a href={`tel:${l.destinataire}`} className="text-brand-cyan">📞 06 12 34 56 78</a>
          </Info>
          <Info label="Email">
            <a href={`mailto:${l.destinataire}@example.com`} className="text-brand-cyan">✉️ destinataire@exemple.com</a>
          </Info>
          <Info label="Entrepôt destination">{l.entrepot_destination}</Info>
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="panel p-6">
            <h2 className="mb-4 font-bold text-white">Informations</h2>
            <dl className="grid gap-4 sm:grid-cols-3">
              <Info label="Matière première">{l.matiere_reference} – {l.matiere_nom}</Info>
              <Info label="Fournisseur">{l.fournisseur}</Info>
              <Info label="Destinataire">{l.destinataire}</Info>
              <Info label="Transporteur">{l.transporteur}</Info>
              <Info label="Mode de transport">{l.mode_transport}</Info>
              <Info label="N° d'affaire">{l.numero_affaire}</Info>
              <Info label="N° de connaissement">{l.numero_connaissement}</Info>
              <Info label="N° bon de livraison">{l.numero_bon_livraison}</Info>
              <Info label="Créée par">{l.created_by}</Info>
              <Info label="Quantité livrée">{fmtNum(l.quantite_livree)} {l.unite}</Info>
              <Info label="Quantité acceptée">{l.quantite_acceptee != null && `${fmtNum(l.quantite_acceptee)} ${l.unite}`}</Info>
              <Info label="Stock source actuel">{fmtNum(l.quantite_disponible)} {l.unite}</Info>
              <Info label="Date de création">{fmtDate(l.date_livraison)}</Info>
              <Info label="Date prévue">{fmtDate(l.date_prevue)}</Info>
              <Info label="Date de réception">{fmtDate(l.date_reception)}</Info>
              <Info label="Poids brut / net">{l.poids_brut != null && `${fmtNum(l.poids_brut)} / ${l.poids_net != null ? fmtNum(l.poids_net) : '—'}`}</Info>
              <Info label="Coût transport">{fmtNum(l.cout_transport)}</Info>
              <Info label="Coût total (avec frais)">{fmtNum(l.cout_total)}</Info>
            </dl>
            {(l.commentaires || l.notes_interne) && (
              <div className="mt-5 grid gap-4 border-t border-ink-700 pt-4 sm:grid-cols-2">
                <Info label="Commentaires"><span className="whitespace-pre-line font-normal">{l.commentaires}</span></Info>
                <Info label="Notes internes"><span className="whitespace-pre-line font-normal">{l.notes_interne}</span></Info>
              </div>
            )}
          </section>
          {documents.length > 0 && (
            <section className="panel p-6">
              <h2 className="mb-3 font-bold text-white">Documents joints</h2>
              <ul className="space-y-1 text-sm">{documents.map(([nom, v]) => <li key={nom}><span className="text-slate-400">{nom} :</span> <span className="text-white">{String(v)}</span></li>)}</ul>
            </section>
          )}
        </div>

        <section className="panel p-6">
          <h2 className="mb-4 font-bold text-white">Historique</h2>
          <ol className="relative space-y-5 border-l border-ink-600 pl-5">
            {[...l.historique].reverse().map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute -left-[26px] top-1 h-3 w-3 rounded-full bg-brand ring-4 ring-ink-900" />
                <div className="text-sm font-semibold text-white">{ACTIONS_LIBELLES[h.action] || h.action}</div>
                <div className="text-xs text-slate-400">{fmtDate(h.date)}{h.acteur && ` · ${h.acteur}`}</div>
                {h.details && <div className="mt-1 text-xs text-slate-300">{h.details}</div>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  )
}
