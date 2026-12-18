'use client';

import { useEffect, useRef } from 'react';
import fr from '../../shared/i18n/fr.json';
import { addTicker } from '../../shared/character/ticker';
import { timeLine } from '../../shared/character/visemes';

/** Un segment par réplique, large selon sa longueur : toucher saute à la réplique (NS-806). */
export function LineBar({
  texts,
  index,
  progress,
  onJump,
}: Readonly<{
  texts: readonly string[];
  index: number;
  progress: () => number;
  onJump: (at: number) => void;
}>) {
  const current = useRef<HTMLSpanElement>(null);

  useEffect(
    () =>
      addTicker(() => {
        const done = progress();
        // À l'arrêt (-1), la réplique choisie reste pleine.
        current.current?.style.setProperty('transform', `scaleX(${done < 0 ? 1 : done})`);
      }),
    [progress, index],
  );

  return (
    <div role="group" aria-label={fr.series.player.lines} className="flex w-full gap-0.5">
      {texts.map((text, i) => (
        <button
          key={i}
          type="button"
          aria-label={fr.series.player.line.replace('{n}', String(i + 1))}
          aria-current={i === index ? 'step' : undefined}
          className="group flex h-11 min-w-2 items-center"
          style={{ flex: timeLine(text).total }}
          onClick={() => onJump(i)}
        >
          <span className="block h-1.5 w-full overflow-hidden rounded-full bg-line group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-text">
            {i <= index && (
              <span
                ref={i === index ? current : undefined}
                className="block size-full origin-left bg-text"
              />
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
