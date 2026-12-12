import React from 'react'

export default function LogisticsBannerAnimation() {
  return (
    <div className="relative w-full h-44 md:h-52 flex items-center justify-center overflow-hidden">
      <svg
        viewBox="0 0 460 200"
        className="w-full h-full max-w-md"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="orbitGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e8bff" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#19e3c1" stopOpacity="0.2" />
          </linearGradient>

          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <style>
          {`
            @keyframes spinSlow {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
            @keyframes spinReverse {
              0% { transform: rotate(360deg); }
              100% { transform: rotate(0deg); }
            }
            @keyframes floatIcon {
              0%, 100% { transform: translateY(0px) scale(1); }
              50% { transform: translateY(-6px) scale(1.03); }
            }
            @keyframes pulseRing {
              0% { transform: scale(0.95); opacity: 0.4; }
              50% { transform: scale(1.1); opacity: 0.8; }
              100% { transform: scale(0.95); opacity: 0.4; }
            }
            .anim-spin {
              animation: spinSlow 20s linear infinite;
              transform-origin: 230px 100px;
            }
            .anim-spin-rev {
              animation: spinReverse 15s linear infinite;
              transform-origin: 230px 100px;
            }
            .anim-float {
              animation: floatIcon 4s ease-in-out infinite;
              transform-origin: center;
            }
            .anim-pulse-ring {
              animation: pulseRing 3s ease-in-out infinite;
              transform-origin: 230px 100px;
            }
          `}
        </style>

        {/* Cercles d'ondes lumineux en arrière-plan */}
        <circle cx="230" cy="100" r="75" stroke="#1e8bff" strokeWidth="1" strokeOpacity="0.2" className="anim-pulse-ring" />
        <circle cx="230" cy="100" r="55" stroke="#19e3c1" strokeWidth="1" strokeOpacity="0.3" className="anim-pulse-ring" style={{ animationDelay: '1s' }} />

        {/* Orbites tournantes techniques */}
        <g className="anim-spin">
          <circle cx="230" cy="100" r="65" stroke="url(#orbitGrad)" strokeWidth="1.5" strokeDasharray="6 10" />
          <circle cx="230" cy="35" r="5" fill="#19e3c1" filter="url(#glow)" />
          <circle cx="285" cy="140" r="4" fill="#1e8bff" />
        </g>

        <g className="anim-spin-rev">
          <circle cx="230" cy="100" r="45" stroke="#19e3c1" strokeWidth="1" strokeOpacity="0.4" strokeDasharray="4 8" />
          <circle cx="185" cy="135" r="3" fill="#22d36b" />
        </g>

        {/* Groupe Central : Icône / Badge Logistique & Blockchain Flottant */}
        <g className="anim-float">
          {/* Hexagone de fond */}
          <polygon
            points="230,60 265,80 265,120 230,140 195,120 195,80"
            fill="#0c1a3a"
            stroke="#19e3c1"
            strokeWidth="2"
            filter="url(#glow)"
          />
          <polygon
            points="230,65 260,82 260,118 230,135 200,118 200,82"
            fill="#08112a"
            stroke="#1e8bff"
            strokeWidth="1"
          />

          {/* Symbole Camion / Colis central (Stylisé en SVG) */}
          <g transform="translate(213, 84)">
            {/* Conteneur / Colis */}
            <rect x="2" y="6" width="30" height="18" rx="2" fill="#1e8bff" fillOpacity="0.2" stroke="#19e3c1" strokeWidth="1.5" />
            <line x1="12" y1="6" x2="12" y2="24" stroke="#19e3c1" strokeWidth="1" />
            <line x1="22" y1="6" x2="22" y2="24" stroke="#19e3c1" strokeWidth="1" />
            {/* Roues ou points de connexion */}
            <circle cx="10" cy="27" r="3" fill="#19e3c1" />
            <circle cx="24" cy="27" r="3" fill="#19e3c1" />
          </g>
        </g>

        {/* Petits badges satellites (Sécurité & Traçabilité) */}
        <g transform="translate(135, 55)" className="anim-float" style={{ animationDelay: '1.2s' }}>
          <rect x="0" y="0" width="70" height="22" rx="11" fill="#08112a" stroke="#22d36b" strokeWidth="1" />
          <circle cx="10" cy="11" r="3" fill="#22d36b" />
          <text x="18" y="14" fill="#22d36b" fontSize="8" fontWeight="bold" fontFamily="sans-serif">SÉCURISÉ</text>
        </g>

        <g transform="translate(265, 135)" className="anim-float" style={{ animationDelay: '2.4s' }}>
          <rect x="0" y="0" width="75" height="22" rx="11" fill="#08112a" stroke="#1e8bff" strokeWidth="1" />
          <circle cx="10" cy="11" r="3" fill="#1e8bff" />
          <text x="18" y="14" fill="#1e8bff" fontSize="8" fontWeight="bold" fontFamily="sans-serif">BLOCKCHAIN</text>
        </g>
      </svg>
    </div>
  )
}
