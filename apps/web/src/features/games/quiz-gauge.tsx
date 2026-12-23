import { Flame } from 'lucide-react';
import fr from '../../shared/i18n/fr.json';

const t = fr.games.gauge;

const fill = { ok: 'bg-accent end-pop', ko: 'bg-text-muted/50', todo: 'bg-surface-2' };

/** Jauge d'une partie : un segment par question, et la série de bonnes réponses à partir de 2. */
export function QuizGauge({
  total,
  results,
  streak,
}: Readonly<{ total: number; results: readonly boolean[]; streak: number }>) {
  const right = results.filter(Boolean).length;
  const label = (right > 1 ? t.labelMany : t.labelOne)
    .replace('{n}', String(right))
    .replace('{total}', String(total));

  return (
    <div className="flex min-h-7 items-center gap-3">
      <div className="flex flex-1 gap-1" role="img" aria-label={label}>
        {Array.from({ length: total }, (_, i) => {
          const result = results[i] === undefined ? 'todo' : results[i] ? 'ok' : 'ko';
          return (
            <span
              key={i}
              data-result={result}
              className={`h-3 flex-1 rounded-full ${fill[result]}`}
            />
          );
        })}
      </div>
      {streak >= 2 && (
        <span className="end-pop flex items-center gap-1 rounded-full bg-accent py-1 pr-3 pl-2 text-sm font-bold text-black">
          <Flame aria-hidden="true" className="size-4" />
          {t.streak.replace('{n}', String(streak))}
        </span>
      )}
    </div>
  );
}
