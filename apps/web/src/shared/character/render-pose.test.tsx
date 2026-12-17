import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { REST_POSE } from './pose';
import { findParts, renderPose } from './render-pose';
import { TalkingCharacter } from './talking-character';

function parts() {
  const { container } = render(<TalkingCharacter mood="idle" />);
  const svg = container.querySelector('svg');
  if (!svg) throw new Error('pas de dessin');
  return { svg, parts: findParts(svg) };
}

describe('renderPose', () => {
  it('retrouve les morceaux du dessin', () => {
    const { parts: p } = parts();
    expect(p.head && p.body && p.mouthFill && p.eyeL && p.browR && p.phones).toBeTruthy();
  });

  it('incline la tête et soulève la main selon la pose', () => {
    const { parts: p } = parts();
    renderPose(p, { ...REST_POSE, tilt: 5, hand: 1 }, 0, 0);
    expect(p.head?.getAttribute('transform')).toContain('rotate(5.00');
    expect(p.hand?.getAttribute('transform')).toContain('translate(0 0.00)');
  });

  it('ferme les paupières au clignement et fait rire les yeux', () => {
    const { parts: p } = parts();
    renderPose(p, { ...REST_POSE, laugh: 1 }, 1, 0);
    expect(p.eyeL?.querySelector('[data-lid]')?.getAttribute('height')).toBe('27.00');
    expect(p.eyeL?.querySelector('[data-laugh]')?.getAttribute('opacity')).toBe('1.00');
    expect(p.eyeL?.querySelector('[data-sclera]')?.getAttribute('opacity')).toBe('0.00');
  });

  it('ne plante pas si un morceau manque', () => {
    const empty = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    expect(() => renderPose(findParts(empty), REST_POSE, 0, 0)).not.toThrow();
  });
});
