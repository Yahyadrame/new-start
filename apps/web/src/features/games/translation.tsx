import type { MissingWordQuestion } from '@newstart/shared';

/** Le français de ce qui vient d'être joué, montré après la réponse (NS-314). */
export function Translation({ items }: Readonly<{ items: [string, string][] }>) {
  return (
    <dl className="flex flex-col gap-1 text-sm">
      {items.map(([english, french]) => (
        <div key={english} className="flex flex-wrap gap-x-2">
          <dt lang="en" className="font-semibold">
            {english}
          </dt>
          <dd className="text-text-muted">{french}</dd>
        </div>
      ))}
    </dl>
  );
}

/** La phrase complétée puis les quatre propositions, avec leur français. */
export function ChoicesTranslation({ question }: Readonly<{ question: MissingWordQuestion }>) {
  const { sentence, sentenceFr, answer, choices, choicesFr } = question;
  const items: [string, string][] = choices.map((c, i) => [c, choicesFr?.[i] ?? '']);
  if (sentenceFr) items.unshift([sentence.replace('___', answer), sentenceFr]);
  if (!choicesFr && !sentenceFr) return null;
  return <Translation items={choicesFr ? items : items.slice(0, 1)} />;
}
