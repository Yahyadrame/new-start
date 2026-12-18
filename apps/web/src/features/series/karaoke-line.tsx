'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from '../../shared/motion/motion';
import { addTicker } from '../../shared/character/ticker';
import { timeLine, wordAt } from '../../shared/character/visemes';

/** Mot à allumer pour une avancée de 0 à 1 dans la réplique ; -1 quand rien n'est dit. */
export function activeWord(text: string, progress: number): number {
  if (progress < 0 || progress > 1) return -1;
  const tl = timeLine(text);
  return wordAt(tl, progress * tl.total);
}

/**
 * Une réplique dont le mot dit s'allume (fond vert, texte noir). À l'arrêt, c'est un simple texte.
 * `progress` rend l'avancée de la voix de 0 à 1, ou -1 quand elle ne parle pas.
 */
export function KaraokeLine({
  text,
  progress,
  className,
}: Readonly<{ text: string; progress: () => number; className?: string }>) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(-1);
  const words = useMemo(() => text.split(/\s+/).filter(Boolean), [text]);

  useEffect(() => {
    if (reduced) return;
    const stop = addTicker(() => setActive(activeWord(text, progress())));
    return () => {
      stop();
      setActive(-1);
    };
  }, [text, progress, reduced]);

  if (active < 0) {
    return (
      <p lang="en" className={className}>
        {text}
      </p>
    );
  }
  return (
    <p lang="en" className={className}>
      {words.map((word, i) => (
        // L'ordre des mots ne change jamais pendant une réplique : l'indice sert de clé.
        <Fragment key={i}>
          {/* L'espace permet le retour à la ligne ; -mx-1 évite que le texte bouge. */}
          {i > 0 && ' '}
          <span className={i === active ? '-mx-1 rounded-md bg-accent px-1 text-on-accent' : ''}>
            {word}
          </span>
        </Fragment>
      ))}
    </p>
  );
}
