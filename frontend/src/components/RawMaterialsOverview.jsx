import React from 'react';
import { Scale, Factory, DollarSign, Package } from 'lucide-react';

export default function RawMaterialsOverview({ stats }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
      <div className="panel p-5 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-brand/10 text-brand">
          <Factory size={24} />
        </div>
        <div>
          <p className="text-xs text-slate-400">Total Références</p>
          <h4 className="text-2xl font-bold text-white">48</h4>
        </div>
      </div>

      <div className="panel p-5 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-brand-green/10 text-brand-green">
          <Package size={24} />
        </div>
        <div>
          <p className="text-xs text-slate-400">Matières actives</p>
          <h4 className="text-2xl font-bold text-white">42</h4>
        </div>
      </div>

      <div className="panel p-5 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-brand-amber/10 text-brand-amber">
          <Scale size={24} />
        </div>
        <div>
          <p className="text-xs text-slate-400">Unités gérées</p>
          <h4 className="text-2xl font-bold text-white">4</h4>
        </div>
      </div>

      <div className="panel p-5 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-brand-cyan/10 text-brand-cyan">
          <DollarSign size={24} />
        </div>
        <div>
          <p className="text-xs text-slate-400">Prix moyen</p>
          <h4 className="text-2xl font-bold text-white">124 MAD</h4>
        </div>
      </div>
    </div>
  );
}
