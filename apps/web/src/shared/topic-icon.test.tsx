import { render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TOPIC_ICONS, TopicIcon } from './topic-icon';

const catalogue = JSON.parse(
  readFileSync(resolve(process.cwd(), '../../data/catalogue.json'), 'utf8'),
) as { topics: { slug: string }[] };

describe('TopicIcon', () => {
  it('a une icône pour chaque thème du catalogue', () => {
    expect(catalogue.topics.filter((t) => !TOPIC_ICONS[t.slug])).toEqual([]);
  });

  it('reste décorative, avec une icône par défaut sans thème', () => {
    const { container } = render(<TopicIcon topic={null} />);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
