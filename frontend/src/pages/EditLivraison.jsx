// PERSONNE 4 : modification d'une livraison
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import LivraisonForm from '../components/livraisons/LivraisonForm.jsx'
import { livraisonsApi } from '../services/livraisonsApi.js'

export default function EditLivraison() {
  const { id } = useParams()
  const [livraison, setLivraison] = useState(null)
  const [erreur, setErreur] = useState(null)

  useEffect(() => { livraisonsApi.get(id).then(setLivraison).catch((e) => setErreur(e.message)) }, [id])

  if (erreur) return <div className="rounded border border-red-500/50 bg-red-500/20 p-3 text-sm text-red-400">{erreur}</div>
  if (!livraison) return <div className="p-10 text-center text-white">Chargement…</div>
  if (['VALIDEE', 'ANNULEE'].includes(livraison.statut)) {
    return <div className="panel p-6 text-slate-300">Une livraison {livraison.statut === 'VALIDEE' ? 'validée' : 'annulée'} ne peut plus être modifiée.</div>
  }
  return (
    <>
      <PageHeader title={`Modifier ${livraison.reference_livraison}`} subtitle="Modification d'une livraison existante." />
      <LivraisonForm livraison={livraison} />
    </>
  )
}
