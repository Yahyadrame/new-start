import { describe, expect, it } from 'vitest';
import { lidHeight, MOODS, moodTargets, mouthShape, REST_POSE, stepPose, withSpeech } from './pose';

describe('moodTargets', () => {
  it('donne une cible pour chaque humeur, sans valeur absurde', () => {
    for (const mood of MOODS) {
      const t = moodTargets(mood, 0.4);
      expect(Object.values(t).every(Number.isFinite)).toBe(true);
    }
  });

  it('sourit et lève la main quand elle fête, fait la moue quand elle se trompe', () => {
    expect(moodTargets('cheer', 0).smile).toBe(1);
    expect(moodTargets('cheer', 0).hand).toBe(1);
    expect(moodTargets('oops', 0).smile).toBeLessThan(0);
    expect(moodTargets('idle', 0)).toEqual(REST_POSE);
  });

  it('rit avec la bouche qui bat et ferme presque les yeux de joie', () => {
    expect(moodTargets('laugh', 0.1).laugh).toBe(1);
    expect(moodTargets('laugh', 0.02).open).not.toBe(moodTargets('laugh', 0.1).open);
  });
});

describe('withSpeech', () => {
  it('suit la bouche de la voix et retient le sourire', () => {
    const t = withSpeech(moodTargets('happy', 0), [0.9, 0.2], 1);
    expect(t.open).toBe(0.9);
    expect(t.round).toBe(0.2);
    expect(t.smile).toBeLessThanOrEqual(0.35);
  });
});

describe('stepPose', () => {
  it('se rapproche de la cible sans la dépasser', () => {
    const target = { ...REST_POSE, open: 1, tilt: 10 };
    const next = stepPose(REST_POSE, target, 0.016);
    expect(next.open).toBeGreaterThan(0);
    expect(next.open).toBeLessThan(1);
    expect(next.open / 1).toBeGreaterThan(next.tilt / 10); // la bouche va plus vite que la tête
  });

  it('arrive à la cible avec le temps', () => {
    let p = REST_POSE;
    const target = { ...REST_POSE, tilt: 8 };
    for (let i = 0; i < 200; i++) p = stepPose(p, target, 0.05);
    expect(p.tilt).toBeCloseTo(8, 1);
  });
});

describe('mouthShape', () => {
  it("ouvre plus la bouche avec l'ouverture et rétrécit avec l'arrondi", () => {
    const closed = mouthShape({ ...REST_POSE, open: 0 });
    const wide = mouthShape({ ...REST_POSE, open: 1 });
    expect(wide.teethH).toBeGreaterThan(closed.teethH);
    expect(wide.tongueY).toBeGreaterThan(closed.tongueY);
    expect(mouthShape({ ...REST_POSE, open: 0.5, round: 1 }).tongueRx).toBeLessThan(
      mouthShape({ ...REST_POSE, open: 0.5, round: 0 }).tongueRx,
    );
    expect(wide.d.startsWith('M')).toBe(true);
  });

  it('borne les valeurs hors limites', () => {
    expect(mouthShape({ ...REST_POSE, open: 5 }).d).toBe(mouthShape({ ...REST_POSE, open: 1 }).d);
  });
});

describe('lidHeight', () => {
  it("ferme l'œil au clignement et ouvre quand tout est calme", () => {
    expect(lidHeight(REST_POSE, 0)).toBe(0);
    expect(lidHeight(REST_POSE, 1)).toBe(27);
    expect(lidHeight({ ...REST_POSE, lids: 0.45 }, 0)).toBeGreaterThan(0);
  });
});
