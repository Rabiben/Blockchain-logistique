import React from 'react';
import { Package, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';

function formatNumber(n) {
  return Number(n).toLocaleString('fr-FR');
}

export default function StockCardOverview({ statsData }) {
  // Valeurs par défaut si pas de données
  const nbRef = statsData?.total_references ?? 1240;
  const totalQuantite = statsData?.total_quantite ?? '1 240';
  const entrees30j = statsData?.entrees_30j ?? '340';
  const sorties30j = statsData?.sorties_30j ?? '215';
  const variation = statsData?.variation_mensuelle ?? '0';
  const alertesStock = statsData?.alertes_stock ?? 3;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
      <div className="panel p-5 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-brand/10 text-brand">
          <Package size={24} />
        </div>
        <div>
          <p className="text-xs text-slate-400">Total Références</p>
          <h4 className="text-2xl font-bold text-white">{formatNumber(nbRef)}</h4>
          <span className="text-xs text-brand-green flex items-center gap-1 mt-0.5">
            <TrendingUp size={12} /> +12% ce mois
          </span>
        </div>
      </div>

      <div className="panel p-5 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-brand-green/10 text-brand-green">
          <TrendingUp size={24} />
        </div>
        <div>
          <p className="text-xs text-slate-400">Entrées Récentes</p>
          <h4 className="text-2xl font-bold text-white">{formatNumber(entrees30j)} u.</h4>
          <span className="text-xs text-brand-green flex items-center gap-1 mt-0.5">
            +5% vs hier
          </span>
        </div>
      </div>

      <div className="panel p-5 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-brand-amber/10 text-brand-amber">
          <TrendingDown size={24} />
        </div>
        <div>
          <p className="text-xs text-slate-400">Sorties Logistiques</p>
          <h4 className="text-2xl font-bold text-white">{formatNumber(sorties30j)} u.</h4>
          <span className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
            Stable sur la période
          </span>
        </div>
      </div>

      <div className="panel p-5 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-brand-red/10 text-brand-red">
          <AlertTriangle size={24} />
        </div>
        <div>
          <p className="text-xs text-slate-400">Alertes Stock Bas</p>
          <h4 className="text-2xl font-bold text-white">{alertesStock}</h4>
          <span className="text-xs text-brand-red flex items-center gap-1 mt-0.5">
            Action requise
          </span>
        </div>
      </div>
    </div>
  )
}