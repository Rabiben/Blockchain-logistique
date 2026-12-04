import { useNavigate } from 'react-router-dom'
import Logo from '../components/Logo.jsx'

// Connexion fictive : n'importe quel identifiant mène au Dashboard (l'authentification viendra avec Django)
export default function Login() {
  const navigate = useNavigate()
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,#0d2a5e_0%,#050b1c_65%)] p-4">
      <form className="panel w-full max-w-md p-8" onSubmit={(e) => { e.preventDefault(); navigate('/') }}>
        <Logo size={64} />
        <h1 className="mt-6 text-center text-xl font-bold text-white">Connexion</h1>
        <p className="mb-6 text-center text-sm text-slate-400">Accédez à votre espace de traçabilité.</p>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" required className="input mb-4" placeholder="vous@entreprise.ma" />
        <label className="label" htmlFor="pwd">Mot de passe</label>
        <input id="pwd" type="password" required className="input mb-6" placeholder="••••••••" />
        <button className="btn-primary w-full">Se connecter</button>
      </form>
    </div>
  )
}
