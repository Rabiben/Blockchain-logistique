// PERSONNE 4 : formulaire de création d'une livraison
import PageHeader from '../components/PageHeader.jsx'
import LivraisonForm from '../components/livraisons/LivraisonForm.jsx'

export default function NouvelleLivraison() {
  return (
    <>
      <PageHeader title="Nouvelle livraison" subtitle="Le stock n'est déplacé qu'au départ de la marchandise (étape « Expédier »)." />
      <LivraisonForm />
    </>
  )
}
