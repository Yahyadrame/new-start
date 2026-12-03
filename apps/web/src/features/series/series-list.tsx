import { Button } from '@newstart/ui';
import Link from 'next/link';
import fr from '../../shared/i18n/fr.json';
import { EpisodeArt } from './episode-art';
import { EPISODES } from './episodes';

const t = fr.series;

/** Les épisodes de la semaine, présentés comme la liste des jeux (NS-402). */
export function SeriesList() {
  return (
    <section aria-labelledby="series-title" className="flex flex-col gap-1">
      <h2
        id="series-title"
        className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase"
      >
        {t.list}
      </h2>
      <ul>
        {EPISODES.map((episode, index) => (
          <li
            key={episode.id}
            className="flex items-center gap-3 border-b border-line py-3.5 last:border-0"
          >
            <EpisodeArt day={index + 1} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] text-text-muted">
                {t.day.replace('{n}', String(index + 1))}
              </p>
              <h3 className="font-semibold">{episode.title}</h3>
              <p className="mt-0.5 text-[13px] leading-snug text-text-muted">{episode.summary}</p>
            </div>
            <Button asChild variant="outline" className="w-21 shrink-0 px-0 text-sm">
              <Link
                href={`/series/${episode.id}`}
                aria-label={t.readLabel.replace('{title}', episode.title)}
              >
                {t.read}
              </Link>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
