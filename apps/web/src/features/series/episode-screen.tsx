'use client';

import type { Episode } from '@newstart/shared';
import { Button, Tabs, TabsContent, TabsList, TabsTrigger } from '@newstart/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { markLocal, readLocal } from './episode-local';
import { EpisodePlayer } from './episode-player';
import { ExpressionCards } from './expression-cards';
import { FinishEpisode } from './finish-episode';
import { prepareNameLines } from './name-lines';
import { RepeatLines } from './repeat-lines';
import { Scene } from './scene';

const t = fr.series;
const STEPS = ['watch', 'breakdown', 'repeat', 'act', 'free'] as const;

/** Un épisode : les étapes du lecteur, puis « J'ai terminé » (NS-402, NS-403). */
export function EpisodeScreen({ episode }: Readonly<{ episode: Episode }>) {
  const router = useRouter();
  const [name, setName] = useState(t.yourName);
  const [step, setStep] = useState<string>('watch');

  const [canFinish, setCanFinish] = useState(false);

  // Lu dans un effet : le serveur n'a pas accès au stockage de l'appareil.
  useEffect(() => setCanFinish(readLocal(episode.id).canFinish), [episode.id]);

  const goTo = (value: string) => {
    markLocal(episode.id, 'started');
    setStep(value);
  };
  const allowFinish = () => {
    markLocal(episode.id, 'canFinish');
    setCanFinish(true);
  };

  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      if (!session) return router.replace('/');
      // Le prénom est un plus : sans lui, le texte reste lisible.
      const res = await fetch('/api/me', {
        headers: { authorization: `Bearer ${session.accessToken}` },
      }).catch(() => null);
      if (res?.ok) setName(((await res.json()) as { firstName: string }).firstName);
      await prepareNameLines(session.accessToken, episode.id);
    })();
  }, [router, episode.id]);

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
      <Tabs value={step} onValueChange={goTo}>
        <TabsList className="flex max-w-full overflow-x-auto">
          {STEPS.map((value) => (
            <TabsTrigger
              key={value}
              value={value}
              className="shrink-0 grow px-2 text-[13px] sm:px-4 sm:text-sm"
            >
              {t.steps[value]}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="watch">
          <EpisodePlayer episode={episode} name={name} />
        </TabsContent>
        <TabsContent value="breakdown">
          <ExpressionCards expressions={episode.expressions} name={name} />
        </TabsContent>
        <TabsContent value="repeat">
          <RepeatLines lines={episode.lines} name={name} />
        </TabsContent>
        <TabsContent value="act">
          <Scene
            episode={episode}
            step="act"
            name={name}
            onNext={() => goTo('free')}
            onBlocked={allowFinish}
          />
        </TabsContent>
        <TabsContent value="free">
          <Scene
            episode={episode}
            step="free"
            name={name}
            onDone={allowFinish}
            onBlocked={allowFinish}
          />
        </TabsContent>
      </Tabs>
      <FinishEpisode id={episode.id} canFinish={canFinish} />
    </main>
  );
}
