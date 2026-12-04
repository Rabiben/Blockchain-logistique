// Logo ARYMAK en SVG (aucune image à charger)
export default function Logo({ size = 44, showText = true }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="logoGrad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#1e8bff" />
            <stop offset="1" stopColor="#19e3c1" />
          </linearGradient>
        </defs>
        <path d="M32 6 6 58h14l12-26 12 26h14z" fill="url(#logoGrad)" />
      </svg>
      {showText && (
        <div className="text-center leading-tight">
          <div className="text-xl font-extrabold tracking-wide text-white">ARYMAK</div>
          <div className="text-xs text-slate-300">Supply Chain</div>
        </div>
      )}
    </div>
  )
}
