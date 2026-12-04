'use client';

import type { Episode } from '@newstart/shared';
import { Button, Tabs, TabsContent, TabsList, TabsTrigger } from '@newstart/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { EpisodePlayer } from './episode-player';
import { FinishEpisode } from './finish-episode';

const t = fr.series;
const heading = 'text-xs font-semibold tracking-[0.08em] text-text-muted uppercase';
// Ces étapes sont annoncées mais pas encore construites (NS-403).
const SOON = ['repeat', 'act', 'free'] as const;

/** Un épisode : les étapes du lecteur, puis « J'ai terminé » (NS-402, NS-403). */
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
      <Tabs defaultValue="watch">
        <TabsList className="flex max-w-full overflow-x-auto">
          <TabsTrigger value="watch" className="shrink-0 grow">
            {t.steps.watch}
          </TabsTrigger>
          <TabsTrigger value="breakdown" className="shrink-0 grow">
            {t.steps.breakdown}
          </TabsTrigger>
          {SOON.map((step) => (
            <TabsTrigger
              key={step}
              value={step}
              disabled
              aria-label={t.steps.soon.replace('{step}', t.steps[step])}
              className="shrink-0 grow disabled:opacity-50"
            >
              {t.steps[step]}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="watch">
          <EpisodePlayer episode={episode} name={name} />
        </TabsContent>
        <TabsContent value="breakdown">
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
        </TabsContent>
      </Tabs>
      <FinishEpisode id={episode.id} />
    </main>
  );
}
