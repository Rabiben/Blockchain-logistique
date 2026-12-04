import PageHeader from '../components/PageHeader.jsx'

export default function Settings() {
  return (
    <>
      <PageHeader title="Paramètres" subtitle="Gérez votre profil et vos préférences." />
      <form className="panel grid max-w-2xl gap-4 p-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <div><label className="label" htmlFor="nom">Nom complet</label><input id="nom" className="input" defaultValue="Rabi Ben Saddik" /></div>
        <div><label className="label" htmlFor="role">Rôle</label><input id="role" className="input" defaultValue="Administrateur" disabled /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="mail">Email</label><input id="mail" type="email" className="input" defaultValue="rabi@arymak.ma" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="lang">Langue</label>
          <select id="lang" className="input"><option>Français</option><option>العربية</option><option>English</option></select></div>
        <div className="sm:col-span-2 flex justify-end"><button className="btn-primary">Enregistrer</button></div>
      </form>
    </>
  )
}
