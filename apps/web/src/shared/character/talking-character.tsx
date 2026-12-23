'use client';

import { useEffect, useId, useRef } from 'react';
import { useReducedMotion } from '../motion/motion';
import { MOODS, moodTargets, REST_POSE, stepPose, withSpeech, type Mood, type Pose } from './pose';
import { findParts, renderPose } from './render-pose';
import { addTicker } from './ticker';
import type { Mouth } from './visemes';

/** Couleurs de Kiki, le personnage de l'accueil : peau brune, cheveux bouclés, casque et sweat noir à liseré vert. */
const C = {
  skin: '#8d5b3e',
  skinL: '#b98260',
  skinD: '#5a3622',
  hair: '#22150e',
  hairL: '#4a2e1e',
  top: '#141414',
  topL: '#2e2e2e',
  iris: '#4a2a17',
  lip: '#6e3a2a',
  accent: '#ccff00',
};

/** Liseré du casque et du sweat de Kiki, visible sur fond noir. */
const RIM = '#5c5c5c';

/** Boucles des cheveux : un arc de cercles sur le front et le dessus de la tête. */
const CURLS = Array.from({ length: 13 }, (_, i) => {
  const a = ((192 + i * 13) * Math.PI) / 180;
  return { x: 100 + 50 * Math.cos(a), y: 78 + 46 * Math.sin(a) };
});

/** La forme de la bouche à cet instant, ou `null` quand la voix se tait. */
export type Speech = () => Mouth | null;

/** Sam, le serveur du café : les couleurs changent, les pièces du visage restent les mêmes. */
const SAM: typeof C = {
  skin: '#e2b08a',
  skinL: '#f6cfac',
  skinD: '#b07b56',
  hair: '#5a321c',
  hairL: '#8a5434',
  top: '#ecebe6',
  topL: '#ffffff',
  iris: '#3f6b4c',
  lip: '#b8655a',
  accent: '#2f4a3b',
};

/** Jade, la coloc : chignon et pull vert d'eau. */
const JADE: typeof C = {
  skin: '#f0c4a0',
  skinL: '#ffdcc2',
  skinD: '#c48f6a',
  hair: '#3a261c',
  hairL: '#6a4634',
  top: '#86b293',
  topL: '#a8cfb4',
  iris: '#3b2618',
  lip: '#c4706a',
  accent: '#86b293',
};

const LOOKS = { toi: C, sam: SAM, jade: JADE };
export type Who = keyof typeof LOOKS;

export function TalkingCharacter({
  who = 'toi',
  mood = 'idle',
  yaw = 0,
  speech,
  label,
  className,
}: Readonly<{
  who?: Who;
  mood?: Mood;
  /** Tourne le visage vers la gauche (-1) ou la droite (1). */
  yaw?: number;
  speech?: Speech | undefined;
  label?: string;
  className?: string;
}>) {
  const C = LOOKS[who];
  const sam = who === 'sam';
  const jade = who === 'jade';
  const id = useId().replaceAll(':', '');
  const svgRef = useRef<SVGSVGElement>(null);
  const live = useRef({ mood, yaw, speech, since: 0 });
  const reduced = useReducedMotion();

  useEffect(() => {
    live.current.speech = speech;
    live.current.yaw = yaw;
  }, [speech, yaw]);

  useEffect(() => {
    live.current.mood = mood;
    live.current.since = 0;
  }, [mood]);

  // Sans boucle d'image, chaque humeur est à redessiner ; sinon la pose glisse d'une humeur à l'autre.
  const still = reduced ? mood : null;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const parts = findParts(svg);
    if (reduced) {
      // Mouvement réduit : l'humeur s'affiche d'un coup, sans boucle.
      renderPose(parts, { ...moodTargets(live.current.mood, 1), yaw: live.current.yaw }, 0, 0);
      return;
    }
    let pose: Pose = REST_POSE;
    let blinkAt = 1 + Math.random() * 3;
    let visible = true;
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? undefined
        : new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? true;
          });
    observer?.observe(svg);
    const stop = addTicker((t, dt) => {
      if (!visible) return;
      const now = live.current;
      now.since += dt;
      let target = { ...moodTargets(now.mood, now.since), yaw: now.yaw };
      const mouth = now.speech?.();
      if (mouth) target = withSpeech(target, mouth, t);
      pose = stepPose(pose, target, dt);
      blinkAt -= dt;
      let blink = 0;
      if (blinkAt < 0) {
        blink = Math.min(1, Math.max(0, 1 - Math.abs(blinkAt + 0.07) / 0.07));
        if (blinkAt < -0.14) blinkAt = 2.2 + Math.random() * 3.5;
      }
      renderPose(parts, pose, blink, t);
    });
    return () => {
      stop();
      observer?.disconnect();
    };
  }, [reduced, still]);

  const g = (k: string) => `url(#${id}-${k})`;
  return (
    <svg
      ref={svgRef}
      viewBox="0 0 200 240"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
      data-moods={MOODS.length}
    >
      <defs>
        <radialGradient id={`${id}-skin`} cx=".38" cy=".32" r=".75">
          <stop offset="0" stopColor={C.skinL} />
          <stop offset=".55" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinD} />
        </radialGradient>
        <radialGradient id={`${id}-hair`} cx=".4" cy=".25" r=".8">
          <stop offset="0" stopColor={C.hairL} />
          <stop offset="1" stopColor={C.hair} />
        </radialGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor={C.topL} />
          <stop offset="1" stopColor={C.top} />
        </linearGradient>
        <radialGradient id={`${id}-sclera`} cx=".45" cy=".35" r=".7">
          <stop offset=".6" stopColor="#fff" />
          <stop offset="1" stopColor="#e6dcd4" />
        </radialGradient>
        <clipPath id={`${id}-m`}>
          <path data-mclip="" />
        </clipPath>
      </defs>
      <g data-body="">
        <path d="M86 146h28v40q-14 8-28 0z" fill={C.skinD} />
        <path
          d="M18 244c2-44 34-66 82-66s80 22 82 66z"
          fill={g('top')}
          stroke={who === 'toi' ? RIM : undefined}
          strokeWidth="1.5"
        />
        {jade ? (
          <path
            d="M70 184q30 20 60 0"
            fill="none"
            stroke={C.topL}
            strokeWidth="9"
            strokeLinecap="round"
          />
        ) : sam ? (
          <>
            <path d="M84 180l16 16 16-16" fill="none" stroke="#c9c6bd" strokeWidth="3" />
            <path d="M66 244v-40q0-10 10-12h48q10 2 10 12v40z" fill={C.accent} />
            <path
              d="M72 192l-8-12M128 192l8-12"
              stroke={C.accent}
              strokeWidth="5"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <path d="M64 186q36 30 72 0" fill="none" stroke="#000" strokeWidth="5" opacity=".35" />
            <path
              d="M90 198l-3 30M110 198l3 30"
              stroke={C.accent}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <g data-badge="" transform="translate(128 208)">
              <rect width="20" height="20" rx="6" fill={C.accent} />
              <path d="M6 15V5l8 10V5" fill="none" stroke={C.top} strokeWidth="2.6" />
            </g>
          </>
        )}
      </g>
      <g data-hand="" transform="translate(0 120)">
        <rect x="150" y="206" width="28" height="70" rx="12" fill={g('top')} />
        <rect x="148" y="176" width="34" height="34" rx="13" fill={g('skin')} />
      </g>
      <g data-head="">
        {jade && (
          <g fill={g('hair')}>
            <path d="M50 96q-8 48 10 62l14-6-4-50z" />
            <path d="M150 96q8 48-10 62l-14-6 4-50z" />
          </g>
        )}
        <g data-ear="l">
          <ellipse cx="50" cy="108" rx="9" ry="13" fill={g('skin')} />
        </g>
        <g data-ear="r">
          <ellipse cx="150" cy="108" rx="9" ry="13" fill={g('skin')} />
        </g>
        <ellipse cx="100" cy="102" rx="50" ry="56" fill={g('skin')} />
        <g data-face="">
          <g data-blush="">
            <ellipse cx="74" cy="128" rx="9" ry="5.5" fill="#ff7b6b" />
            <ellipse cx="126" cy="128" rx="9" ry="5.5" fill="#ff7b6b" />
          </g>
          {(
            [
              ['l', 80],
              ['r', 120],
            ] as const
          ).map(([side, x]) => (
            <g key={side} data-eye={side} transform={`translate(${x} 104)`}>
              <g data-sclera="">
                <ellipse rx="10.5" ry="12" fill={g('sclera')} />
                <g data-iris="">
                  <circle r="7.8" fill={C.iris} />
                  <circle r="3.9" fill="#0b0705" />
                  <circle cx="2.6" cy="-3" r="2.2" fill="#fff" />
                </g>
                <rect data-lid="" x="-13" y="-14" width="26" height="0" fill={g('skin')} />
                <path
                  d="M-11 -3q0-11 11-11t11 11"
                  fill="none"
                  stroke="#1a0f0a"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </g>
              <path
                data-laugh=""
                d="M-9 2q9-10 18 0"
                fill="none"
                stroke="#1a0f0a"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0"
              />
            </g>
          ))}
          {(
            [
              ['l', 80],
              ['r', 120],
            ] as const
          ).map(([side, x]) => (
            <path
              key={side}
              data-brow={side}
              d={`M${x - 12} 0q12-7 24 -1`}
              transform="translate(0 86)"
              fill="none"
              stroke={C.hair}
              strokeWidth="5"
              strokeLinecap="round"
            />
          ))}
          <path
            d="M98 112q-3 10 2 13q4 1 7-2"
            fill="none"
            stroke={C.skinD}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <g transform="translate(100 139)">
            <path data-mfill="" fill="#3a0f12" />
            <g clipPath={`url(#${id}-m)`}>
              <rect data-teeth="" x="-30" width="60" fill="#fff" />
              <ellipse data-tongue="" rx="10" ry="6" fill="#e2727c" />
            </g>
            <path
              data-mline=""
              fill="none"
              stroke={C.lip}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </g>
        </g>
        <g data-hairfront="">
          {jade ? (
            <g fill={g('hair')}>
              <circle cx="100" cy="30" r="19" />
              <path d="M48 104q-6-62 52-64q58 2 52 64q-8-26-30-34q-20 16-62 14q-8 6-12 20z" />
            </g>
          ) : sam ? (
            <g fill={g('hair')}>
              <path d="M50 98q-6-58 50-60q56 2 50 56q-4-20-22-28q-26 10-60 2q-12 8-18 30z" />
              <path d="M70 50q24-30 62-8q-20-4-30 10z" />
            </g>
          ) : (
            <g fill={g('hair')}>
              <ellipse cx="100" cy="54" rx="50" ry="21" />
              {CURLS.map((c) => (
                <circle key={c.x} cx={c.x.toFixed(1)} cy={c.y.toFixed(1)} r="14" />
              ))}
            </g>
          )}
        </g>
        {who === 'toi' && (
          <g data-phones="">
            <path
              d="M46 100q0-70 54-70t54 70"
              fill="none"
              stroke={RIM}
              strokeWidth="11"
              strokeLinecap="round"
            />
            <path
              d="M46 100q0-70 54-70t54 70"
              fill="none"
              stroke="#1c1c1c"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M46 100q0-70 54-70t54 70"
              fill="none"
              stroke={C.accent}
              strokeWidth="2.5"
              strokeDasharray="40 200"
              strokeDashoffset="-70"
              strokeLinecap="round"
            />
            <rect x="34" y="88" width="22" height="38" rx="10" fill="#1c1c1c" stroke={RIM} />
            <rect x="144" y="88" width="22" height="38" rx="10" fill="#1c1c1c" stroke={RIM} />
          </g>
        )}
      </g>
    </svg>
  );
}
