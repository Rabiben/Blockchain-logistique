// Point d'entrée unique pour parler au backend Django.
// Pour l'instant les pages utilisent data/mockData.js ; chaque membre branchera ses appels ici.
const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error(`Erreur ${res.status}`)
  return res.status === 204 ? null : res.json()
}

export const api = {
  list: (resource) => request(`/${resource}/`),
  create: (resource, data) => request(`/${resource}/`, { method: 'POST', body: JSON.stringify(data) }),
  update: (resource, id, data) => request(`/${resource}/${id}/`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (resource, id) => request(`/${resource}/${id}/`, { method: 'DELETE' }),

  // Traçabilité (Personne 5) : endpoints Django spécifiques, hors CRUD.
  operationsParLot: (lot) => request(`/operations-par-lot/?lot=${encodeURIComponent(lot)}`),
  verifyProof: (hash) => request(`/verifier-preuve/?hash=${encodeURIComponent(hash)}`),
}
