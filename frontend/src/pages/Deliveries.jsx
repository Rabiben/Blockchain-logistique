// PERSONNE 4 : Gestion des livraisons (page « LivraisonsPage » : KPI, filtres, liste)
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Eye, Pencil, Trash2, Search, Truck, Clock, Gauge, AlertTriangle } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import { LivraisonBadge, STATUTS, fmtDate, fmtNum } from '../components/livraisons/constants.jsx'
import { livraisonsApi } from '../services/livraisonsApi.js'

function Kpi({ icon: Icon, label, value, hint, color = 'text-brand' }) {
  return (
    <div className="panel flex items-center gap-4 p-5">
      <Icon size={34} className={color} strokeWidth={1.5} />
      <div>
        <div className="text-2xl font-extrabold text-white">{value}</div>
        <div className="text-xs text-slate-400">{label}</div>
        {hint && <div className="text-[11px] text-slate-500">{hint}</div>}
      </div>
    </div>
  )
}

const pct = (v) => (v == null ? '—' : `${v} %`)

export default function Deliveries() {
  const navigate = useNavigate()
  const [kpis, setKpis] = useState(null)
  const [rows, setRows] = useState([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [recherche, setRecherche] = useState('')
  const [statut, setStatut] = useState('')
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState(null)

  const charger = useCallback(() => {
    setChargement(true)
    Promise.all([livraisonsApi.list({ page, search: recherche, statut }), livraisonsApi.kpis()])
      .then(([liste, k]) => { setRows(liste.results || liste); setCount(liste.count ?? (liste.results || liste).length); setKpis(k); setErreur(null) })
      .catch((e) => setErreur(e.message))
      .finally(() => setChargement(false))
  }, [page, recherche, statut])

  useEffect(() => { const t = setTimeout(charger, 250); return () => clearTimeout(t) }, [charger])

  const supprimer = async (l) => {
    if (!window.confirm(`Supprimer la livraison ${l.reference_livraison} ?`)) return
    try { await livraisonsApi.remove(l.id); charger() } catch (e) { setErreur(e.message) }
  }

  const maxMois = Math.max(1, ...(kpis?.par_mois || []).map((m) => Number(m.volume)))
  const maxMode = Math.max(1, ...(kpis?.par_mode_transport || []).map((m) => m.nombre))
  const pages = Math.max(1, Math.ceil(count / 10))

  return (
    <>
      <PageHeader title="Gestion des livraisons" subtitle="Créez, suivez et validez les livraisons entre entrepôts.">
        <button className="btn-primary" onClick={() => navigate('/livraisons/nouvelle')}><Plus size={18} /> Créer une livraison</button>
      </PageHeader>

      {erreur && <div className="mb-4 rounded border border-red-500/50 bg-red-500/20 p-3 text-sm text-red-400">{erreur}</div>}

      {kpis && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <Kpi icon={Truck} label="Livraisons en cours" value={kpis.en_cours} hint={`${kpis.en_attente_reception} en attente de réception`} />
            <Kpi icon={Gauge} label="Taux de réussite" value={pct(kpis.taux_reussite)} color="text-brand-green" />
            <Kpi icon={Clock} label="Délai moyen" value={kpis.delai_moyen_jours == null ? '—' : `${kpis.delai_moyen_jours} j`} color="text-brand-cyan" />
            <Kpi icon={Gauge} label="OTIF (à temps et complètes)" value={pct(kpis.otif)} color="text-brand-violet" />
            <Kpi icon={AlertTriangle} label="En retard" value={kpis.nombre_en_retard} color={kpis.nombre_en_retard ? 'text-brand-red' : 'text-slate-500'} />
          </div>

          <div className="mb-6 grid gap-6 lg:grid-cols-2">
            <section className="panel p-5">
              <h2 className="mb-3 text-sm font-bold text-white">Volume livré par mois</h2>
              {kpis.par_mois.length === 0 ? <p className="text-sm text-slate-500">Aucune donnée.</p> : (
                <div className="flex h-28 items-end gap-3">
                  {kpis.par_mois.map((m) => (
                    <div key={m.mois} className="flex flex-1 flex-col items-center gap-1" title={`${m.nombre} livraison(s)`}>
                      <span className="text-[10px] text-slate-400">{fmtNum(m.volume)}</span>
                      <div className="w-full rounded-t bg-gradient-to-t from-brand to-brand-cyan" style={{ height: `${Math.max(6, (Number(m.volume) / maxMois) * 70)}px` }} />
                      <span className="text-[10px] text-slate-500">{m.mois}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section className="panel p-5">
              <h2 className="mb-3 text-sm font-bold text-white">Répartition par mode de transport</h2>
              {kpis.par_mode_transport.length === 0 ? <p className="text-sm text-slate-500">Aucune donnée.</p> : kpis.par_mode_transport.map((m) => (
                <div key={m.mode_transport} className="mb-2 flex items-center gap-3 text-xs">
                  <span className="w-16 text-slate-300">{m.mode_transport}</span>
                  <div className="h-2 flex-1 rounded-full bg-ink-700"><div className="h-2 rounded-full bg-brand" style={{ width: `${(m.nombre / maxMode) * 100}%` }} /></div>
                  <span className="w-6 text-right text-slate-400">{m.nombre}</span>
                </div>
              ))}
            </section>
          </div>

          {kpis.nombre_en_retard > 0 && (
            <div className="mb-6 rounded border border-brand-red/40 bg-brand-red/10 p-3 text-sm text-brand-red">
              <strong className="flex items-center gap-2"><AlertTriangle size={16} /> Livraisons en retard :</strong>
              <div className="mt-1 flex flex-wrap gap-2">
                {kpis.en_retard.map((l) => <Link key={l.id} to={`/livraisons/${l.id}`} className="underline">{l.reference_livraison}</Link>)}
              </div>
            </div>
          )}
        </>
      )}

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input !pl-10" placeholder="Référence, matière, transporteur, destinataire…" value={recherche} onChange={(e) => { setPage(1); setRecherche(e.target.value) }} />
        </div>
        <select className="input !w-auto" value={statut} onChange={(e) => { setPage(1); setStatut(e.target.value) }}>
          <option value="">Tous les statuts</option>
          {Object.entries(STATUTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-700 text-xs text-slate-400">
              {['Référence', 'Matière', 'Trajet', 'Quantité', 'Transporteur', 'Date prévue', 'Statut'].map((h) => <th key={h} className="px-5 py-4 font-medium">{h}</th>)}
              <th className="px-5 py-4 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} className="border-b border-ink-700/50 last:border-0 hover:bg-ink-700/30">
                <td className="px-5 py-4 font-semibold text-white"><Link to={`/livraisons/${l.id}`} className="hover:text-brand-cyan">{l.reference_livraison}</Link></td>
                <td className="px-5 py-4 text-slate-200">{l.matiere_nom}</td>
                <td className="px-5 py-4 text-slate-200">{l.entrepot_source} → {l.entrepot_destination}</td>
                <td className="px-5 py-4 text-slate-200">{fmtNum(l.quantite_livree)} {l.unite}</td>
                <td className="px-5 py-4 text-slate-200">{l.transporteur}</td>
                <td className="px-5 py-4 text-slate-200">{fmtDate(l.date_prevue)}</td>
                <td className="px-5 py-4"><LivraisonBadge statut={l.statut} /></td>
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-1">
                    <Link className="rounded-lg p-2 text-slate-400 hover:bg-ink-600 hover:text-white" to={`/livraisons/${l.id}`} aria-label="Consulter"><Eye size={17} /></Link>
                    {!['VALIDEE', 'ANNULEE'].includes(l.statut) && <Link className="rounded-lg p-2 text-slate-400 hover:bg-ink-600 hover:text-brand-cyan" to={`/livraisons/${l.id}/edit`} aria-label="Modifier"><Pencil size={17} /></Link>}
                    {['EN_PREPARATION', 'ANNULEE'].includes(l.statut) && <button className="rounded-lg p-2 text-slate-400 hover:bg-ink-600 hover:text-brand-red" onClick={() => supprimer(l)} aria-label="Supprimer"><Trash2 size={17} /></button>}
                  </div>
                </td>
              </tr>
            ))}
            {!chargement && rows.length === 0 && (
              <tr><td colSpan={8} className="px-5 py-10 text-center text-slate-500">Aucune livraison. Utilisez « Créer une livraison » pour commencer.</td></tr>
            )}
            {chargement && rows.length === 0 && <tr><td colSpan={8} className="px-5 py-10 text-center text-slate-500">Chargement…</td></tr>}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-3 text-sm text-slate-400">
          <button className="btn-ghost !py-1.5" disabled={page <= 1} onClick={() => setPage(page - 1)}>Précédent</button>
          <span>Page {page} / {pages}</span>
          <button className="btn-ghost !py-1.5" disabled={page >= pages} onClick={() => setPage(page + 1)}>Suivant</button>
        </div>
      )}
    </>
  )
}
