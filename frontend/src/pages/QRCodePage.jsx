// PERSONNE 5 : QR Code des lots
// Aperçu visuel fictif. Le vrai QR Code sera généré par Django (bibliothèque qrcode) via l'API.
import { useState } from 'react'
import { Download } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import { stocks } from '../data/mockData.js'

// Génère une grille pseudo-aléatoire stable à partir du texte du lot (juste pour la démo)
function fakeGrid(text, n = 21) {
  let seed = [...text].reduce((a, c) => a + c.charCodeAt(0), 7)
  const cells = []
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    seed = (seed * 9301 + 49297) % 233280
    const finder = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)
    const edge = (v) => v === 0 || v === 6
    const inFinder = (fx, fy) => edge(fx) || edge(fy) || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4)
    let on = seed / 233280 > 0.5
    if (finder) {
      const fx = x % (n - 7) < 7 && x >= n - 7 ? x - (n - 7) : x
      const fy = y >= n - 7 ? y - (n - 7) : y
      on = inFinder(fx, fy)
    }
    if (on) cells.push([x, y])
  }
  return cells
}

export default function QRCodePage() {
  const [lot, setLot] = useState(stocks[0].lot)
  const url = `https://arymak.ma/lot/${lot}`
  return (
    <>
      <PageHeader title="QR Code" subtitle="Générez un QR Code pour chaque lot." />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="panel p-6">
          <label className="label" htmlFor="lot">Lot</label>
          <select id="lot" className="input" value={lot} onChange={(e) => setLot(e.target.value)}>
            {stocks.map((s) => <option key={s.id} value={s.lot}>#{s.lot} – {s.matiere}</option>)}
          </select>
          <p className="mt-4 break-all text-sm text-slate-400">Contenu du code : <span className="text-brand-cyan">{url}</span></p>
        </div>
        <div className="panel flex flex-col items-center p-6">
          <div className="rounded-xl bg-white p-4">
            <svg width="210" height="210" viewBox="0 0 21 21" shapeRendering="crispEdges" role="img" aria-label={`QR Code du lot ${lot}`}>
              {fakeGrid(lot).map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#050b1c" />)}
            </svg>
          </div>
          <button className="btn-primary mt-5"><Download size={18} /> Télécharger</button>
        </div>
      </div>
    </>
  )
}
