'use client';

import type { SurpriseItem } from '@newstart/shared';
import { Button } from '@newstart/ui';
import { Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import { TalkingCharacter } from '../../shared/character/talking-character';
import { mouthAt, timeLine } from '../../shared/character/visemes';
import fr from '../../shared/i18n/fr.json';
import { speak } from '../../shared/sound/sound';

const t = fr.surprise;

async function fetchSurprise(): Promise<SurpriseItem | null> {
  const session = await ensureSession();
  if (!session) return null;
  const res = await fetch('/api/surprises/today', {
    headers: { authorization: `Bearer ${session.accessToken}` },
  });
  if (!res.ok) return null;
  return ((await res.json()) as { surprise: SurpriseItem | null }).surprise;
}

/** L'expression du jour, puis la scène bonus : Kiki dit la phrase d'exemple (NS-809). */
export function DailySurprise() {
  const [item, setItem] = useState<SurpriseItem | null>(null);
  const [seen, setSeen] = useState(false);
  const startedAt = useRef<number | null>(null);

  // Un bonus : s'il ne charge pas, la page reste telle quelle.
  useEffect(() => {
    void fetchSurprise()
      .then(setItem)
      .catch(() => undefined);
    return () => window.speechSynthesis?.cancel();
  }, []);

  if (!item) return null;

  // ponytail: bouche calée sur une durée estimée ; une voix enregistrée donnerait l'heure exacte.
  const mouth = () =>
    startedAt.current === null
      ? null
      : mouthAt(timeLine(item.example), (performance.now() - startedAt.current) / 1000);
  const play = () => {
    setSeen(true);
    startedAt.current = performance.now();
    speak(item.example);
  };

  return (
    <section
      aria-labelledby="surprise-title"
      className="flex flex-col gap-2.5 rounded-3xl border border-line bg-surface-1 p-4"
    >
      <h2
        id="surprise-title"
        className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase"
      >
        {t.title}
      </h2>
      <p lang="en" className="font-display text-2xl font-bold">
        {item.expression}
      </p>
      <p className="text-sm">{item.meaningFr}</p>
      {seen && (
        <div className="flex items-center gap-3">
          <TalkingCharacter mood="happy" speech={mouth} label={t.scene} className="w-24 shrink-0" />
          <div className="flex flex-col gap-1">
            <p lang="en" className="font-semibold">
              {item.example}
            </p>
            <p className="text-sm text-text-muted">{item.exampleFr}</p>
          </div>
        </div>
      )}
      <Button variant="secondary" onClick={play}>
        <Play aria-hidden="true" className="size-4" />
        {seen ? t.replay : t.play}
      </Button>
    </section>
  );
}
