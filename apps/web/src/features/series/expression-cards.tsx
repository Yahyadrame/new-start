'use client';

import type { Episode } from '@newstart/shared';
import { Button } from '@newstart/ui';
import { Volume2 } from 'lucide-react';
import { useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { KaraokeLine } from './karaoke-line';
import { useLinePlayer } from './use-line-player';

const t = fr.series.cards;
type Expression = Episode['expressions'][number];

/** Les expressions d'un épisode, une carte à la fois (NS-403). */
export function ExpressionCards({
  expressions,
  name,
}: Readonly<{ expressions: Episode['expressions']; name: string }>) {
  const [index, setIndex] = useState(0);
  return (
    <section className="flex flex-col gap-3">
      <p className="text-[13px] text-text-muted">
        {fr.series.player.position
          .replace('{n}', String(index + 1))
          .replace('{total}', String(expressions.length))}
      </p>
      {/* `key` : changer de carte coupe le son et revient à l'anglais. */}
      <Card key={index} expression={expressions[index] as Expression} name={name} />
      <div className="flex justify-between gap-3">
        <Button variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          {t.previous}
        </Button>
        <Button
          variant="outline"
          disabled={index === expressions.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          {t.next}
        </Button>
      </div>
    </section>
  );
}

function Card({ expression, name }: Readonly<{ expression: Expression; name: string }>) {
  const [flipped, setFlipped] = useState(false);
  const fill = (text: string) => text.replaceAll('[prénom]', name);
  const { replay, voiceAvailable, progress } = useLinePlayer([fill(expression.en)]);
  return (
    <>
      <div aria-live="polite">
        <button
          type="button"
          onClick={() => setFlipped(!flipped)}
          className="flex min-h-48 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-line p-6 text-center wrap-break-word focus-visible:outline-2"
        >
          {flipped ? (
            <>
              <span className="text-xl font-semibold">{fill(expression.fr)}</span>
              <span className="text-[13px] text-text-muted">{fill(expression.tip)}</span>
            </>
          ) : (
            <>
              <KaraokeLine
                as="span"
                text={fill(expression.en)}
                progress={progress}
                className="text-xl font-semibold"
              />
              <span className="text-[13px] text-text-muted">{t.see}</span>
            </>
          )}
        </button>
      </div>
      <Button variant="outline" disabled={!voiceAvailable} onClick={replay} className="self-center">
        <Volume2 aria-hidden className="size-4" />
        {t.listen}
      </Button>
      {voiceAvailable ? null : (
        <p className="text-[13px] text-text-muted">{fr.series.player.noVoice}</p>
      )}
    </>
  );
}
