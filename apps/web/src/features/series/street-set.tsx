/** La rue de nuit du « Sac perdu » : fond et premier plan, repris de design/animations/scene.js. */
const BUILDINGS = [
  [-120, 150, 170],
  [60, 210, 120],
  [190, 120, 150],
  [700, 170, 150],
  [840, 100, 200],
  [990, 200, 140],
] as const;

const WINDOWS = BUILDINGS.flatMap(([x, y, width], b) =>
  Array.from({ length: 6 * Math.floor(width / 40) }, (_, i) => {
    const columns = Math.floor(width / 40);
    const [r, c] = [Math.floor(i / columns), i % columns];
    return (r * 7 + c * 3 + b) % 4 === 0
      ? null
      : { x: x + 14 + c * 40, y: y + 20 + r * 44, opacity: 0.5 + ((r + c) % 3) * 0.2 };
  }),
).filter((w) => w !== null);

export function StreetBack({ id }: Readonly<{ id: string }>) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b3762" />
          <stop offset="1" stopColor="#56679e" />
        </linearGradient>
        <radialGradient id={`${id}c`} cx=".5" cy="0" r="1">
          <stop offset="0" stopColor="#ffe696" stopOpacity=".22" />
          <stop offset="1" stopColor="#ffe696" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-200" y="-100" width="1360" height="740" fill={`url(#${id}k)`} />
      <circle cx="560" cy="90" r="34" fill="#f6f2de" />
      {BUILDINGS.map(([x, y, width], i) => (
        <rect
          key={x}
          x={x}
          y={y}
          width={width}
          height={600 - y}
          fill={i % 2 ? '#2d365c' : '#212846'}
        />
      ))}
      {WINDOWS.map((w) => (
        <rect key={`${w.x} ${w.y}`} {...w} width="18" height="24" rx="2" fill="#ffd97a" />
      ))}
      <rect x="-200" y="440" width="1360" height="200" fill="#1b1f33" />
      <rect x="476" y="150" width="8" height="300" fill="#151515" />
      <path d="M462 150h36l-6-22h-24z" fill="#151515" />
      <circle cx="480" cy="156" r="7" fill="#fff4c8" />
      <path d="M480 156L300 560H660z" fill={`url(#${id}c)`} />
    </>
  );
}

export function StreetFront() {
  return (
    <>
      <path d="M-60 600v-60q40-40 90-10q40-30 80 10v60z" fill="#0d1020" opacity=".9" />
      <path d="M820 600v-50q50-40 110-6q40-14 70 10v46z" fill="#0d1020" opacity=".9" />
    </>
  );
}
