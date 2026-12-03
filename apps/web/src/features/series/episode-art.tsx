const GREEN = '#ccff00';
const WHITE = '#fff';
const line = (color: string) => ({
  stroke: color,
  strokeWidth: 5,
  fill: 'none',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

// Un dessin par épisode, dans l'ordre de la semaine : porte, café, pâtes, éclair, fête, sac, lettre.
const DRAWINGS = [
  <>
    <rect x="18" y="10" width="28" height="44" rx="3" fill={WHITE} />
    <circle cx="39" cy="33" r="3.5" fill="#000" />
    <path d="M12 54h40" {...line(GREEN)} />
  </>,
  <>
    <path d="M14 28h28v14a10 10 0 0 1-10 10h-8a10 10 0 0 1-10-10z" fill={WHITE} />
    <path d="M42 31h3a6 6 0 0 1 0 12h-3" {...line(WHITE)} />
    <path d="M22 12v8M33 12v8" {...line(GREEN)} />
  </>,
  <>
    <path d="M12 32h40v10a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10z" fill={GREEN} />
    <path d="M8 32h48M24 24q-4-6 0-12M40 24q-4-6 0-12" {...line(WHITE)} />
  </>,
  <path d="M36 6L16 36h13l-3 22 22-32H34z" fill={GREEN} />,
  <>
    <path d="M12 54l12-30 18 18z" fill={WHITE} />
    <path d="M34 20l4-9M42 28l10-6M46 40h10" {...line(GREEN)} />
  </>,
  <>
    <rect x="12" y="22" width="40" height="32" rx="8" fill={WHITE} />
    <path d="M24 22v-4a8 8 0 0 1 16 0v4" {...line(WHITE)} />
    <path d="M27 34a5 5 0 1 1 5 6v2M32 49h.01" {...line('#000')} />
  </>,
  <>
    <rect x="9" y="16" width="46" height="32" rx="5" fill={WHITE} />
    <path d="M13 21l19 15 19-15" {...line('#000')} />
    <circle cx="49" cy="46" r="9" fill={GREEN} />
  </>,
];

export function EpisodeArt({ day }: Readonly<{ day: number }>) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className="size-16 shrink-0">
      <rect width="64" height="64" rx="15" className="fill-logo-bg" />
      {DRAWINGS[day - 1]}
    </svg>
  );
}
