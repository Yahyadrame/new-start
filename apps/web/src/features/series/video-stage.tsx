'use client';

import type { Episode } from '@newstart/shared';
import { useId, type ReactNode } from 'react';
import type { Mood } from '../../shared/character/pose';
import { TalkingCharacter, type Speech } from '../../shared/character/talking-character';
import { StreetBack, StreetFront } from './street-set';

type Speaker = Episode['lines'][number]['speaker'];

// Les décors dessinés, chacun avec les visages qu'on sait y faire jouer (NS-806).
const SETS: Record<string, readonly Speaker[]> = {
  cafe: ['toi', 'sam'],
  adventure: ['toi', 'sam', 'jade'],
};

export const hasVideoStage = ({ sceneType, lines }: Episode) =>
  lines.every(({ speaker }) => SETS[sceneType]?.includes(speaker));

// Places dans l'image de 960 × 540 de la maquette (design/animations/scene.js).
const TOI = { yaw: 0.45, ending: 'happy', left: '8.3%', top: '15.9%', width: '40.6%' } as const;
const GUESTS = {
  sam: { yaw: -0.45, ending: 'wave', left: '56.3%', top: '23.7%', width: '36.5%' },
  jade: { yaw: -0.45, ending: 'wave', left: '54.2%', top: '18.5%', width: '38.5%' },
} as const;

/** Qui fait face à « toi » : la dernière personne à avoir parlé, sinon la première à venir. */
export function guestAt(lines: Episode['lines'], at: number) {
  const other = ({ speaker }: Episode['lines'][number]) => speaker !== 'toi';
  const line = lines.slice(0, at + 1).findLast(other) ?? lines.find(other);
  return line?.speaker === 'jade' ? 'jade' : 'sam';
}

// La caméra, dans le repère de l'image : point visé et grossissement.
const CLOSE = { left: [275, 301, 1.42], right: [715, 322, 1.42] } as const;

/** Gros plan sur la personne qui parle, plan large une réplique sur trois et à la fin. */
export function cameraShot(speaker: Speaker, at: number, ended: boolean) {
  if (ended) return [480, 270, 1] as const;
  if (at % 3 === 2) return [480, 260, 1.12] as const;
  return CLOSE[speaker === 'toi' ? 'left' : 'right'];
}

/** Une couche glisse plus ou moins selon sa profondeur (`depth`) : la parallaxe. */
function Plane({
  shot: [fx, fy, z],
  depth,
  children,
}: Readonly<{ shot: ReturnType<typeof cameraShot>; depth: number; children: ReactNode }>) {
  const move = `translate(${((480 - fx) * depth) / 9.6}%, ${((270 - fy) * depth) / 5.4}%)`;
  return (
    <div
      className="absolute inset-0 transition-transform duration-1000 ease-out motion-reduce:transition-none"
      style={{ transform: `scale(${1 + (z - 1) * depth}) ${move}` }}
    >
      {children}
    </div>
  );
}

const CUPS = ['#ccff00', '#fff', '#e98f6b', '#fff'];
const PRICES = [
  ['COFFEE', '2.50'],
  ['LATTE', '3.50'],
  ['TEA', '2.00'],
] as const;

const Layer = ({ children }: Readonly<{ children: ReactNode }>) => (
  <svg
    viewBox="0 0 960 540"
    aria-hidden="true"
    className="absolute inset-0 size-full overflow-visible"
  >
    {children}
  </svg>
);

/** Image 16:9 : décor, les deux personnages, premier plan, puis les sous-titres. */
export function VideoStage({
  episode,
  at,
  mouth,
  ended,
  full,
  reaction,
  children,
}: Readonly<{
  episode: Episode;
  /** Rang de la réplique, qui règle le cadrage. */
  at: number;
  mouth: Speech;
  ended: boolean;
  full: boolean;
  /** Réaction du personnage en face quand l'élève vient de parler (NS-807). */
  reaction?: Mood | undefined;
  children: ReactNode;
}>) {
  const id = useId().replaceAll(':', '');
  const speaker = (episode.lines[at] as Episode['lines'][number]).speaker;
  const shot = cameraShot(speaker, at, ended);
  const street = episode.sceneType === 'adventure';
  const guest = guestAt(episode.lines, at);
  const cast = [
    { who: 'toi', ...TOI },
    { who: guest, ...GUESTS[guest] },
  ] as const;
  return (
    <div
      data-testid="video-stage"
      data-set={episode.sceneType}
      className={`relative aspect-video overflow-hidden ${street ? 'bg-[#2b3762]' : 'bg-[#f1dcc4]'} ${full ? 'w-[min(100%,calc(100dvh*16/9))]' : 'w-full rounded-2xl'}`}
    >
      <Plane shot={shot} depth={0.4}>
        <Layer>
          {street ? (
            <StreetBack id={id} />
          ) : (
            <>
              <defs>
                <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f1dcc4" />
                  <stop offset="1" stopColor="#dcbf9f" />
                </linearGradient>
                <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#d8eef7" />
                  <stop offset="1" stopColor="#a8c8d8" />
                </linearGradient>
                <radialGradient id={`${id}g`}>
                  <stop offset="0" stopColor="#ffe2a0" stopOpacity=".45" />
                  <stop offset="1" stopColor="#ffdc96" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect x="-200" y="-100" width="1360" height="740" fill={`url(#${id}w)`} />
              <rect x="-200" y="400" width="1360" height="240" fill="#b98257" />
              <rect x="-200" y="372" width="1360" height="14" fill="#6a4a35" opacity=".5" />
              <g transform="translate(40 70)">
                <rect width="250" height="230" rx="12" fill="#6a4a35" />
                <rect x="12" y="12" width="226" height="206" rx="6" fill={`url(#${id}s)`} />
                <ellipse cx="70" cy="56" rx="34" ry="12" fill="#fff" opacity=".7" />
                <ellipse cx="170" cy="40" rx="24" ry="9" fill="#fff" opacity=".55" />
                <path d="M12 218v-70h30v-30h34v50h26v-80h40v90h28v-40h36v80z" fill="#a8c8d8" />
                <path d="M125 12v206M12 115h226" stroke="#6a4a35" strokeWidth="8" />
              </g>
              <g transform="translate(610 36)">
                <rect width="300" height="160" rx="10" fill="#1f2a24" />
                <g className="font-display font-bold" fontSize="24" fill="#e8f0e6">
                  {PRICES.map(([drink, price], i) => (
                    <g key={drink} transform={`translate(0 ${46 + i * 40})`}>
                      <text x="24">{drink}</text>
                      <text x="276" textAnchor="end">
                        {price}
                      </text>
                    </g>
                  ))}
                </g>
                <path d="M24 58h70" stroke="#ccff00" strokeWidth="3" strokeLinecap="round" />
              </g>
              <rect x="610" y="286" width="230" height="10" rx="3" fill="#6a4a35" />
              {CUPS.map((color, i) => (
                <path key={i} d={`M${640 + i * 46} 262h26v14q0 10-13 10t-13-10z`} fill={color} />
              ))}
              <path d="M420 0v84" stroke="#222" strokeWidth="3" />
              <path d="M392 112q0-28 28-28t28 28z" fill="#1e1e1e" />
              <ellipse cx="420" cy="120" rx="120" ry="80" fill={`url(#${id}g)`} />
              <circle cx="420" cy="114" r="8" fill="#ffe7a8" />
            </>
          )}
        </Layer>
      </Plane>
      <Plane shot={shot} depth={1}>
        {cast.map(({ who, yaw, ending, ...place }) => {
          const talking = who === speaker;
          const mood: Mood = ended
            ? ending
            : ((who === 'toi' ? undefined : reaction) ?? (talking ? 'idle' : 'listen'));
          return (
            <div key={who} className="absolute" style={place}>
              <TalkingCharacter
                who={who}
                yaw={yaw}
                mood={mood}
                speech={talking ? mouth : undefined}
                className="block w-full"
              />
            </div>
          );
        })}
      </Plane>
      <Plane shot={shot} depth={1.35}>
        <Layer>
          {street ? (
            <StreetFront />
          ) : (
            <>
              <rect x="430" y="470" width="730" height="70" fill="#8b5a3a" />
              <rect x="420" y="458" width="740" height="18" rx="5" fill="#b07a50" />
              <g transform="translate(560 420)">
                <path d="M0 0h40v24q0 16-20 16t-20-16z" fill="#fff" />
                <path d="M40 6h8q8 0 8 8t-8 8h-8" fill="none" stroke="#fff" strokeWidth="5" />
              </g>
            </>
          )}
        </Layer>
      </Plane>
      {/* La nuit teinte aussi les personnages. */}
      {street && <div className="pointer-events-none absolute inset-0 bg-[#0a1030] opacity-15" />}
      <div
        className={`absolute ${full ? 'bottom-28' : 'bottom-2'} left-1/2 flex w-max max-w-[94%] -translate-x-1/2 flex-col items-center rounded-xl bg-black/70 px-3 py-1 text-white [&_p]:leading-tight`}
      >
        {children}
      </div>
    </div>
  );
}
