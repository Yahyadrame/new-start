import type { ReactNode } from 'react';

// Couleurs du dessin, identiques dans les deux thèmes ; seul le fond change (`logo-bg`).
const GREEN = '#ccff00';
const WHITE = '#fff';
const INK = '#000';
const stroke = (color: string, width: number) => ({
  stroke: color,
  strokeWidth: width,
  fill: 'none',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

// Un logo par jeu (décision du 2026-11-30) : un nouveau jeu arrive avec le sien.
const DRAWINGS = {
  'true-false': (
    <>
      <g transform="rotate(-8 21 26)">
        <rect x="7" y="9" width="28" height="34" rx="7" fill={WHITE} />
        <path d="M13 25l5 5 9-10" {...stroke(INK, 5)} />
      </g>
      <g transform="rotate(8 43 39)">
        <rect x="29" y="22" width="28" height="34" rx="7" fill={GREEN} />
        <path d="M38 34l10 10M48 34L38 44" {...stroke(INK, 5)} />
      </g>
    </>
  ),
  match: (
    <>
      <path d="M15 14h15v12a8 8 0 1 1 0 12v12H15a5 5 0 0 1-5-5V19a5 5 0 0 1 5-5z" fill={GREEN} />
      <path d="M33 14h16a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5H33v-7.2a11 11 0 1 0 0-21.6z" fill={WHITE} />
    </>
  ),
  'missing-word': (
    <>
      <rect x="8" y="12" width="48" height="40" rx="8" fill={WHITE} />
      <path d="M16 26h14M38 26h10M16 38h8" {...stroke(INK, 5)} />
      <rect x="27" y="33" width="21" height="10" rx="5" fill={GREEN} />
    </>
  ),
  listen: (
    <>
      <path d="M10 26h11l14-11v34L21 38H10z" fill={WHITE} />
      <path d="M42 24a11 11 0 0 1 0 16M48 17a20 20 0 0 1 0 30" {...stroke(GREEN, 5)} />
    </>
  ),
  stress: (
    <>
      <rect x="9" y="30" width="12" height="22" rx="6" fill={WHITE} />
      <rect x="26" y="10" width="12" height="42" rx="6" fill={GREEN} />
      <rect x="43" y="34" width="12" height="18" rx="6" fill={WHITE} />
    </>
  ),
  'say-it': (
    <>
      <rect x="23" y="8" width="18" height="31" rx="9" fill={WHITE} />
      <path d="M15 30a17 17 0 0 0 34 0M32 47v9" {...stroke(GREEN, 5)} />
    </>
  ),
  'time-attack': (
    <>
      <rect x="26" y="6" width="12" height="7" rx="3" fill={GREEN} />
      <path d="M48 15l5 5" {...stroke(GREEN, 5)} />
      <circle cx="32" cy="36" r="22" fill={GREEN} />
      <path d="M32 36V19a17 17 0 0 1 17 17z" fill={INK} />
      <path d="M32 36l-8 8" {...stroke(INK, 4)} />
      <circle cx="32" cy="36" r="4" fill={INK} />
    </>
  ),
  line: (
    <>
      <path
        d="M8 15a7 7 0 0 1 7-7h22a7 7 0 0 1 7 7v12a7 7 0 0 1-7 7H20l-10 8v-9a7 7 0 0 1-2-5z"
        fill={WHITE}
      />
      <path
        d="M22 31a7 7 0 0 1 7-7h20a7 7 0 0 1 7 7v13a7 7 0 0 1-2 5v9l-10-7H29a7 7 0 0 1-7-7z"
        fill={GREEN}
      />
      <text
        x="39"
        y="46"
        className="font-display"
        fontSize="22"
        fontWeight="700"
        textAnchor="middle"
        fill={INK}
      >
        ?
      </text>
    </>
  ),
  dictation: (
    <>
      <path d="M12 38v-6a20 20 0 0 1 40 0v6" {...stroke(GREEN, 6)} />
      <rect x="8" y="34" width="13" height="21" rx="6" fill={GREEN} />
      <rect x="43" y="34" width="13" height="21" rx="6" fill={GREEN} />
      <path d="M27 41v8M32 35v20M37 41v8" {...stroke(WHITE, 3.5)} />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type GameLogoName = keyof typeof DRAWINGS;

/** Le logo d'un jeu, comme une icône d'application sur un téléphone. */
export function GameLogo({ game, className }: { game: GameLogoName; className: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={className}>
      <rect width="64" height="64" rx="15" className="fill-logo-bg" />
      {DRAWINGS[game]}
    </svg>
  );
}
