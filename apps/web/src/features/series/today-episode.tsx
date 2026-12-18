'use client';

import { Button } from '@newstart/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { EpisodeArt } from './episode-art';
import { EPISODES } from './episodes';
import { fetchSeries, type Statuses } from './series-api';

const t = fr.series;

/** Le premier épisode ouvert et pas encore fini ; rien tant qu'on ne le sait pas (NS-809). */
export function TodayEpisode() {
  const [statuses, setStatuses] = useState<Statuses>({});

  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      if (session) setStatuses(await fetchSeries(session.accessToken).catch(() => ({})));
    })();
  }, []);

  const index = EPISODES.findIndex((episode) => statuses[episode.id] === 'available');
  const episode = EPISODES[index];
  if (!episode) return null;

  return (
    <section
      aria-labelledby="today-episode"
      className="flex items-center gap-3 rounded-3xl border border-line bg-surface-1 p-4"
    >
      <EpisodeArt day={index + 1} />
      <div className="min-w-0 flex-1">
        <h2 id="today-episode" className="text-[13px] text-text-muted">
          {t.today}
        </h2>
        <p className="font-semibold">{episode.title}</p>
      </div>
      <Button asChild className="shrink-0">
        <Link
          href={`/series/${episode.id}`}
          aria-label={t.readLabel.replace('{title}', episode.title)}
        >
          {t.read}
        </Link>
      </Button>
    </section>
  );
}
