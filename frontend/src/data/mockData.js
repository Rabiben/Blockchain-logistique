// Données fictives pour la démonstration.
// Quand le backend sera prêt, chaque membre remplace sa partie par un appel dans services/api.js

export const stats = [
  { label: 'Articles en stock', value: '1,250', trend: '+12%', icon: 'box', color: 'brand' },
  { label: 'Livraisons totales', value: '458', trend: '+8%', icon: 'truck', color: 'brand' },
  { label: 'Traçabilité garantie', value: '100%', icon: 'shield', color: 'violet' },
  { label: 'Blocs validés', value: '127', icon: 'cube', color: 'cyan' },
]

export const weekActivity = [
  { day: 'Lun', value: 380 }, { day: 'Mar', value: 500 }, { day: 'Mer', value: 620 },
  { day: 'Jeu', value: 510 }, { day: 'Ven', value: 742 }, { day: 'Sam', value: 650 }, { day: 'Dim', value: 830 },
]

export const stockByCategory = [
  { name: 'Matières premières', value: 52, color: '#1e8bff' },
  { name: 'Produits finis', value: 34, color: '#22d36b' },
  { name: 'Autres', value: 14, color: '#7c4dff' },
]

export const clients = [
  { id: 1, nom: 'Atlas Industrie', contact: 'Youssef El Amrani', email: 'contact@atlas-industrie.ma', ville: 'Casablanca', telephone: '0522 00 11 22' },
  { id: 2, nom: 'Sahara Foods', contact: 'Salma Bennani', email: 'achats@saharafoods.ma', ville: 'Marrakech', telephone: '0524 11 22 33' },
  { id: 3, nom: 'Rif Textiles', contact: 'Omar Tahiri', email: 'omar@riftextiles.ma', ville: 'Tanger', telephone: '0539 22 33 44' },
  { id: 4, nom: 'Souss Agro', contact: 'Khadija Idrissi', email: 'k.idrissi@soussagro.ma', ville: 'Agadir', telephone: '0528 33 44 55' },
]

export const rawMaterials = [
  { id: 1, reference: 'MP-001', nom: 'Blé tendre', unite: 'kg', fournisseur: 'Meknès Céréales', prix: 3.2 },
  { id: 2, reference: 'MP-002', nom: "Huile d'olive", unite: 'L', fournisseur: 'Oliveraie Atlas', prix: 42 },
  { id: 3, reference: 'MP-003', nom: 'Coton brut', unite: 'kg', fournisseur: 'Rif Coton', prix: 18.5 },
  { id: 4, reference: 'MP-004', nom: 'Emballage carton', unite: 'pièce', fournisseur: 'Cartonnerie du Nord', prix: 2.1 },
]

export const stocks = [
  { id: 1, lot: 'A-4587', matiere: 'Blé tendre', quantite: 5400, seuil: 1000, entrepot: 'Casablanca', date: '2026-12-04' },
  { id: 2, lot: 'A-4586', matiere: "Huile d'olive", quantite: 820, seuil: 900, entrepot: 'Marrakech', date: '2026-12-02' },
  { id: 3, lot: 'A-4585', matiere: 'Coton brut', quantite: 2300, seuil: 500, entrepot: 'Tanger', date: '2026-11-29' },
  { id: 4, lot: 'A-4584', matiere: 'Emballage carton', quantite: 12000, seuil: 3000, entrepot: 'Casablanca', date: '2026-11-25' },
]

export const deliveries = [
  { id: 1, reference: 'CMD-2026-001', client: 'Atlas Industrie', destination: 'Casablanca', statut: 'Livrée', date: '2026-12-01' },
  { id: 2, reference: 'CMD-2026-002', client: 'Sahara Foods', destination: 'Marrakech', statut: 'En transit', date: '2026-12-02' },
  { id: 3, reference: 'CMD-2026-003', client: 'Rif Textiles', destination: 'Tanger', statut: 'En préparation', date: '2026-12-03' },
  { id: 4, reference: 'CMD-2026-004', client: 'Souss Agro', destination: 'Agadir', statut: 'En préparation', date: '2026-12-04' },
]

export const history = [
  { id: 1, date: '2026-12-04 09:12', operation: 'Enregistrement du lot', lot: 'A-4587', acteur: 'Rabi Ben Saddik', hash: '0x9f3a…c21e' },
  { id: 2, date: '2026-12-03 16:40', operation: 'Sortie de stock', lot: 'A-4585', acteur: 'Entrepôt Tanger', hash: '0x41bd…07aa' },
  { id: 3, date: '2026-12-02 11:05', operation: 'Départ de livraison', lot: 'A-4586', acteur: 'Transport Atlas', hash: '0xd802…93f0' },
  { id: 4, date: '2026-12-01 08:30', operation: 'Livraison confirmée', lot: 'A-4584', acteur: 'Atlas Industrie', hash: '0x77ce…1b64' },
]

export const notifications = [
  { id: 1, type: 'success', text: 'Nouveau lot enregistré (Lot #A-4587)', time: 'Il y a 5 min' },
  { id: 2, type: 'info', text: 'Livraison en transit : CMD-2026-002', time: 'Il y a 12 min' },
  { id: 3, type: 'warning', text: 'Retard détecté sur CMD-2026-003', time: 'Il y a 1 h' },
]
