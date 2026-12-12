// Appels API de la partie Livraisons (Personne 4).
// Les en-têtes X-Role / X-User sont facultatifs : tant que l'authentification Django n'existe pas,
// le backend considère le rôle « Admin ». Pour tester un autre rôle depuis la console du navigateur :
//   localStorage.setItem('arymak_role', 'Transporteur')
const BASE = '/api/livraisons'

function headers() {
  const h = { 'Content-Type': 'application/json' }
  const role = localStorage.getItem('arymak_role')
  const user = localStorage.getItem('arymak_user')
  if (role) h['X-Role'] = role
  if (user) h['X-User'] = user
  return h
}

// Transforme les erreurs DRF ({champ: ["message"]} ou {detail: "..."}) en une phrase lisible
function messageErreur(data, status) {
  if (!data || typeof data !== 'object') return `Erreur ${status}`
  if (data.detail) return Array.isArray(data.detail) ? data.detail.join(' ') : String(data.detail)
  return Object.entries(data).map(([k, v]) => `${k} : ${Array.isArray(v) ? v.join(' ') : v}`).join(' | ')
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, { headers: headers(), ...options })
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    const err = new Error(messageErreur(data, res.status))
    err.fields = data && typeof data === 'object' ? data : {}
    err.status = res.status
    throw err
  }
  return data
}

const post = (path, body) => request(path, { method: 'POST', body: JSON.stringify(body || {}) })

export const livraisonsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString()
    return request(`/${qs ? `?${qs}` : ''}`)
  },
  get: (id) => request(`/${id}/`),
  create: (data) => post('/', data),
  update: (id, data) => request(`/${id}/`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id) => request(`/${id}/`, { method: 'DELETE' }),
  kpis: () => request('/kpis/'),
  // actions du workflow : chacune renvoie { livraison, alertes }
  envoyer: (id) => post(`/${id}/envoyer/`),
  arrivee: (id) => post(`/${id}/arrivee/`),
  reception: (id, quantite_acceptee, commentaires = '') => post(`/${id}/reception/`, { quantite_acceptee, commentaires }),
  valider: (id) => post(`/${id}/valider/`),
  annuler: (id, raison) => post(`/${id}/annuler/`, { raison }),
}

// Matières premières (pour le formulaire) : on réutilise l'API de l'équipe Stocks
export async function listerMatieres() {
  const res = await fetch('/api/matieres-premieres/?page_size=100')
  const data = await res.json()
  return data.results || data
}

// Clients (pour le formulaire de livraison) : on réutilise l'API de l'équipe Clients
export async function listerClients() {
  const res = await fetch('/api/clients/?page_size=100')
  const data = await res.json()
  return data.results || data
}
