'use client';

import { Button } from '@newstart/ui';
import { Check, Lock } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { EpisodeArt } from './episode-art';
import { readLocal } from './episode-local';
import { EPISODES } from './episodes';
import { fetchSeries, type Statuses } from './series-api';

const t = fr.series;

/** Les épisodes de la semaine, présentés comme la liste des jeux (NS-402). */
export function SeriesList() {
  const [statuses, setStatuses] = useState<Statuses>({});

  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      // Sans réponse, la liste reste lisible telle quelle : l'API vérifie à la fin de l'épisode.
      if (session) setStatuses(await fetchSeries(session.accessToken).catch(() => ({})));
    })();
  }, []);

  return (
    <section aria-labelledby="series-title" className="flex flex-col gap-1">
      <h2
        id="series-title"
        className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase"
      >
        {t.list}
      </h2>
      <ul>
        {EPISODES.map((episode, index) => {
          const status = statuses[episode.id];
          return (
            <li
              key={episode.id}
              className="flex items-center gap-3 border-b border-line py-3.5 last:border-0"
            >
              <EpisodeArt day={index + 1} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 text-[13px] text-text-muted">
                  {t.day.replace('{n}', String(index + 1))}
                  {status === 'available' && readLocal(episode.id).started && (
                    <span className="ml-1">{t.inProgress}</span>
                  )}
                  {status === 'done' && (
                    <span className="ml-1 flex items-center gap-1">
                      <Check aria-hidden className="size-3.5" />
                      {t.done}
                    </span>
                  )}
                </p>
                <h3 className="font-semibold">{episode.title}</h3>
                <p className="mt-0.5 text-[13px] leading-snug text-text-muted">{episode.summary}</p>
              </div>
              {status === 'locked' ? (
                <Button
                  variant="outline"
                  className="w-21 shrink-0 gap-1 px-0 text-sm"
                  aria-label={t.lockedLabel.replace('{title}', episode.title)}
                  disabled
                >
                  <Lock aria-hidden className="size-3.5" />
                  {t.locked}
                </Button>
              ) : (
                <Button asChild variant="outline" className="w-21 shrink-0 px-0 text-sm">
                  <Link
                    href={`/series/${episode.id}`}
                    aria-label={t.readLabel.replace('{title}', episode.title)}
                  >
                    {t.read}
                  </Link>
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
