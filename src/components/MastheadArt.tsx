/** Line-drawn masthead: sun, mountains, a train on a viaduct. Pure SVG, theme-aware. */
export function MastheadArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 420 170" aria-hidden="true" fill="none" stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="300" cy="58" r="30" fill="var(--accent)" stroke="none" opacity="0.9" />
      <path d="M0 118 L60 62 L88 86 L130 38 L178 92 L210 70 L250 104" />
      <path d="M118 52 l12 -14 l14 16 M120 56 l10 4 l10 -4" strokeWidth="1.2" />
      <path d="M232 110 L290 70 L322 92 L360 56 L420 108" />
      <path d="M350 66 l10 -10 l12 14 M352 70 l8 3 l8 -3" strokeWidth="1.2" />
      {/* pines */}
      {[18, 34, 392, 406].map((x) => (
        <path key={x} d={`M${x} 140 l-7 0 l7 -12 l-5 0 l5 -10 l5 10 l-5 0 l7 12 z M${x} 140 v6`} strokeWidth="1.2" />
      ))}
      {/* viaduct */}
      <path d="M40 132 H390" strokeWidth="2" />
      {[60, 110, 160, 210, 260, 310, 360].map((x) => (
        <path key={x} d={`M${x - 22} 168 V150 A22 18 0 0 1 ${x + 22} 150 V168`} strokeWidth="1.3" />
      ))}
      <path d="M40 136 H390" strokeWidth="1" />
      {/* train */}
      <g transform="translate(112 102)">
        <path d="M0 28 V8 Q0 2 6 2 H150 Q176 2 190 22 L192 28 Z" fill="var(--surface)" />
        <path d="M0 18 H188" stroke="var(--accent)" strokeWidth="2.4" />
        {[12, 36, 60, 84, 108, 132].map((x) => (
          <rect key={x} x={x} y="7" width="16" height="7" rx="1.5" fill="var(--blue-soft)" />
        ))}
        <path d="M158 8 Q172 8 180 18 H158 Z" fill="var(--blue-soft)" />
        <path d="M60 2 V28 M120 2 V28" strokeWidth="1" />
      </g>
      <path d="M12 98 q16 -6 30 0 M370 30 q14 -6 28 0" strokeWidth="1" opacity="0.6" />
    </svg>
  );
}

export function Swash({ className = 'underline-swash' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 140 10" aria-hidden="true">
      <path d="M2 7 C 40 2, 90 2, 138 5" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}
