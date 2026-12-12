import React from 'react';
import { ShieldCheck, ArrowDown } from 'lucide-react';

export default function BlockchainTimeline({ events }) {
  return (
    <div className="relative border-l-2 border-brand/30 ml-4 my-4 space-y-6">
      {events.map((event, index) => (
        <div key={event.id || index} className="relative pl-6">
          {/* Point d'ancrage avec icône */}
          <div className="absolute -left-3 top-1 flex items-center justify-center w-6 h-6 rounded-full bg-ink-900 border-2 border-brand text-brand">
            <ShieldCheck size={12} />
          </div>

          {/* Carte d'événement */}
          <div className="bg-ink-800/60 border border-ink-700/50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between items-start">
              <span className="font-semibold text-white text-sm">{event.operation}</span>
              <span className="text-xs text-slate-400">{event.date}</span>
            </div>

            <div className="text-xs text-slate-300 flex gap-4">
              <span>Lot: <strong className="text-white">#{event.lot}</strong></span>
              <span>Acteur: <strong className="text-white">{event.acteur}</strong></span>
            </div>

            {/* Empreinte / Hash stylisée */}
            <div className="mt-2 bg-ink-950/40 rounded p-2 border border-ink-800 flex items-center justify-between">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider">Hash SHA-256</span>
              <code className="text-xs text-brand-cyan font-mono">{event.hash}</code>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
