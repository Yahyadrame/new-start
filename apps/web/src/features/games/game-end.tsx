import { Button } from '@newstart/ui';
import fr from '../../shared/i18n/fr.json';

const t = fr.games;

/** Écran de fin d'une partie à questions : score, XP gagnés, bouton pour rejouer. */
export function GameEnd({
  score,
  total,
  xp,
  onReplay,
  replayLabel = t.end.replay,
}: Readonly<{
  score: number;
  total: number;
  /** L'XP gagné, une fois connu. */
  xp: number | null;
  onReplay: () => void;
  replayLabel?: string;
}>) {
  return (
    <section className="flex flex-col gap-4" aria-live="polite">
      <h2 className="font-display text-2xl font-bold">{t.end.title}</h2>
      <p>{t.end.score.replace('{score}', String(score)).replace('{total}', String(total))}</p>
      {xp !== null && <p>{t.end.xp.replace('{n}', String(xp))}</p>}
      <Button onClick={onReplay}>{replayLabel}</Button>
    </section>
  );
}
