import fr from '../i18n/fr.json';
import type { compareWords } from './compare-words';

const t = fr.series.repeat;

/** La phrase dite : les mots non reconnus sont soulignés. */
export function SpokenResult({ words }: Readonly<{ words: ReturnType<typeof compareWords> }>) {
  return (
    <>
      <p lang="en" className="flex flex-wrap justify-center gap-x-1.5 text-xl">
        {words.map(({ word, recognized }, i) =>
          recognized ? (
            <span key={i}>{word}</span>
          ) : (
            <span key={i} className="font-semibold">
              <span className="underline decoration-wavy underline-offset-4">{word}</span>{' '}
              <span lang="fr" className="sr-only">
                {t.missedWord}
              </span>
            </span>
          ),
        )}
      </p>
      <p className="text-[13px] text-text-muted">
        {words.every((w) => w.recognized) ? t.allRecognized : t.someMissed}
      </p>
    </>
  );
}
