import { lidHeight, mouthShape, type Pose } from './pose';

const n = (v: number) => v.toFixed(2);

/** Les morceaux du dessin que la pose déplace, retrouvés une fois par leur attribut `data-*`. */
export function findParts(svg: SVGSVGElement) {
  const q = (s: string) => svg.querySelector<SVGElement>(`[data-${s}]`);
  return {
    head: q('head'),
    body: q('body'),
    face: q('face'),
    hand: q('hand'),
    blush: q('blush'),
    hairBack: q('hairback'),
    hairFront: q('hairfront'),
    earL: q('ear="l"'),
    earR: q('ear="r"'),
    eyeL: q('eye="l"'),
    eyeR: q('eye="r"'),
    browL: q('brow="l"'),
    browR: q('brow="r"'),
    mouthFill: q('mfill'),
    mouthClip: q('mclip'),
    mouthLine: q('mline'),
    teeth: q('teeth'),
    tongue: q('tongue'),
    phones: q('phones'),
  };
}
export type Parts = ReturnType<typeof findParts>;

const set = (el: SVGElement | null, name: string, value: string) => el?.setAttribute(name, value);

/** Applique une pose au dessin : un seul passage, sans recréer d'élément. `blink` va de 0 à 1. */
export function renderPose(parts: Parts, p: Pose, blink: number, t: number) {
  const breath = Math.sin(t * 1.9) * 0.008;
  set(
    parts.body,
    'transform',
    `translate(0 ${n(-p.shrug)}) translate(100 244) scale(1 ${(1 + breath).toFixed(4)}) translate(-100 -244)`,
  );
  set(
    parts.head,
    'transform',
    `translate(0 ${n(p.bob - p.shrug * 0.6)}) rotate(${n(p.tilt)} 100 160)`,
  );
  set(parts.face, 'transform', `translate(${n(p.yaw * 10)} ${n(p.gy * 1.2)})`);
  set(parts.hairFront, 'transform', `translate(${n(p.yaw * 3.5)} 0)`);
  set(parts.hairBack, 'transform', `translate(${n(-p.yaw * 3)} 0)`);
  set(parts.blush, 'opacity', n(p.blush));
  set(
    parts.hand,
    'transform',
    `translate(0 ${n((1 - p.hand) * 120)}) rotate(${n(p.wave)} 164 240)`,
  );
  [
    [parts.eyeL, parts.browL, 80, -1],
    [parts.eyeR, parts.browR, 120, 1],
  ].forEach(([eye, brow, x, side]) => {
    const e = eye as SVGElement | null;
    set(e, 'transform', `translate(${x} 104) scale(${p.wide.toFixed(3)})`);
    set(
      e?.querySelector('[data-iris]') ?? null,
      'transform',
      `translate(${n(p.gx * 3.4)} ${n(p.gy * 2.6)})`,
    );
    set(e?.querySelector('[data-lid]') ?? null, 'height', n(lidHeight(p, blink)));
    set(e?.querySelector('[data-sclera]') ?? null, 'opacity', n(1 - p.laugh));
    set(e?.querySelector('[data-laugh]') ?? null, 'opacity', n(p.laugh));
    const by = p.browY + (side === 1 ? 0 : p.browD);
    set(
      brow as SVGElement | null,
      'transform',
      `translate(0 ${n(86 + by)}) rotate(${n(p.browT * -(side as number))} ${x} 0)`,
    );
  });
  const m = mouthShape(p);
  set(parts.mouthFill, 'd', m.d);
  set(parts.mouthClip, 'd', m.d);
  set(parts.mouthLine, 'd', m.d);
  set(parts.teeth, 'y', n(m.teethY));
  set(parts.teeth, 'height', n(m.teethH));
  set(parts.tongue, 'cy', n(m.tongueY));
  set(parts.tongue, 'rx', n(m.tongueRx));
}
