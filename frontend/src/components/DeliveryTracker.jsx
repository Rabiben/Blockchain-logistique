import React from 'react';
import { Check } from 'lucide-react';

const steps = ['Confirmée', 'Préparation', 'Transit', 'Livrée'];

export default function DeliveryTracker({ currentStatus }) {
  const currentIndex = steps.indexOf(currentStatus);

  return (
    <div className="w-full py-4">
      <div className="flex items-center justify-between relative">
        {/* Barre de fond */}
        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-ink-700 -translate-y-1/2 z-0" />
        {/* Barre de progression */}
        <div
          className="absolute top-1/2 left-0 h-0.5 bg-brand z-0 transition-all duration-500"
          style={{ width: `${(currentIndex / (steps.length - 1)) * 100}%` }}
        />

        {steps.map((step, index) => {
          const isCompleted = index <= currentIndex;
          return (
            <div key={step} className="relative z-10 flex flex-col items-center gap-2">
              <div className={`h-6 w-6 rounded-full flex items-center justify-center border-2 transition-colors duration-300 ${
                isCompleted ? 'bg-brand border-brand text-white' : 'bg-ink-900 border-ink-700 text-ink-500'
              }`}>
                {isCompleted ? <Check size={14} strokeWidth={3} /> : <div className="h-2 w-2 rounded-full bg-ink-700" />}
              </div>
              <span className={`text-[10px] font-bold uppercase ${isCompleted ? 'text-brand' : 'text-ink-500'}`}>
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
