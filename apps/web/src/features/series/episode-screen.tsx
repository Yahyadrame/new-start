'use client';

import type { Episode } from '@newstart/shared';
import { Button } from '@newstart/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { FinishEpisode } from './finish-episode';

const t = fr.series;
const heading = 'text-xs font-semibold tracking-[0.08em] text-text-muted uppercase';

/** Lecture d'un épisode en texte, anglais et français (NS-402). */
export function EpisodeScreen({ episode }: Readonly<{ episode: Episode }>) {
  const router = useRouter();
  const [name, setName] = useState(t.yourName);

  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      if (!session) return router.replace('/');
      // Le prénom est un plus : sans lui, le texte reste lisible.
      const res = await fetch('/api/me', {
        headers: { authorization: `Bearer ${session.accessToken}` },
      }).catch(() => null);
      if (res?.ok) setName(((await res.json()) as { firstName: string }).firstName);
    })();
  }, [router]);

  const fill = (text: string) => text.replaceAll('[prénom]', name);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 pt-12 pb-10 lg:max-w-2xl">
      <header className="flex flex-col items-start gap-3">
        <Button asChild variant="outline">
          <Link href="/play?tab=series">{t.back}</Link>
        </Button>
        <h1 className="font-display text-[28px] leading-tight font-bold tracking-[-0.02em]">
          {episode.title}
        </h1>
        <p className="text-text-muted">{episode.summary}</p>
      </header>
      <ol className="flex flex-col gap-4">
        {episode.lines.map((line) => (
          <li key={line.en}>
            <p className="text-[13px] font-semibold text-text-muted">{t.speakers[line.speaker]}</p>
            <p lang="en" className="text-[17px]">
              {fill(line.en)}
            </p>
            <p className="text-[15px] text-text-muted">{fill(line.fr)}</p>
          </li>
        ))}
      </ol>
      <section aria-labelledby="expressions" className="flex flex-col gap-3">
        <h2 id="expressions" className={heading}>
          {t.expressions}
        </h2>
        <ul>
          {episode.expressions.map((x) => (
            <li key={x.en} className="border-b border-line py-3 last:border-0">
              <p lang="en" className="font-semibold">
                {x.en}
              </p>
              <p>{x.fr}</p>
              <p className="text-[13px] text-text-muted">{x.tip}</p>
            </li>
          ))}
        </ul>
      </section>
      <p className="rounded-2xl bg-surface-1 p-4">{fill(episode.teaser)}</p>
      <FinishEpisode id={episode.id} />
    </main>
  );
}
