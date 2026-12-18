'use client';

import { Button } from '@newstart/ui';
import { Mic, Square } from 'lucide-react';
import { useEffect } from 'react';
import fr from '../../shared/i18n/fr.json';
import type { Mood } from '../../shared/character/pose';
import { SpokenResult } from '../../shared/speech/spoken-result';
import { useSpokenAttempt } from '../../shared/speech/use-spoken-attempt';

const t = fr.series.turn;
const mic = fr.series.repeat;

/** Le moment « À toi » : redire la réplique, voir ce qui a été entendu, continuer (NS-807). */
export function YourTurn({
  text,
  name,
  full,
  onReaction,
  onDone,
}: Readonly<{
  text: string;
  name: string;
  full: boolean;
  onReaction: (mood: Mood | undefined) => void;
  onDone: () => void;
}>) {
  const attempt = useSpokenAttempt({ expected: text, ignore: name, texts: mic });
  const { recording, busy, words } = attempt;
  const good = !!words?.every((word) => word.recognized);
  const Icon = recording ? Square : Mic;
  const idle = words ? mic.retry : mic.start;

  useEffect(() => {
    onReaction(words ? (good ? 'cheer' : 'laugh') : undefined);
  }, [words, good, onReaction]);

  return (
    <section
      aria-label={t.title}
      className={`flex w-full max-w-md flex-col items-center gap-3 rounded-2xl bg-surface-1 p-4 text-center ${full ? 'absolute top-4 left-1/2 z-10 max-h-[60dvh] -translate-x-1/2 overflow-y-auto' : ''}`}
    >
      <p className="text-[13px] font-semibold text-text-muted">{words ? t.heard : t.title}</p>
      <div aria-live="polite" className="flex flex-col items-center gap-2">
        {words ? (
          <>
            <SpokenResult words={words} />
            <p lang="en" className="font-display text-2xl font-bold">
              {good ? t.nice : t.almost}
            </p>
          </>
        ) : (
          <p lang="en" className="text-xl">
            {text}
          </p>
        )}
        {attempt.sending && <p className="text-text-muted">{mic.sending}</p>}
        {attempt.error && <p>{attempt.error}</p>}
        {attempt.timedOut && !busy && !recording && <p>{mic.tooLong}</p>}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {/* `aria-disabled` et non `disabled` : le focus reste sur le bouton. */}
        <Button
          variant={good ? 'outline' : 'primary'}
          aria-disabled={busy}
          className="aria-disabled:opacity-50"
          onClick={() => void attempt.onMic()}
        >
          <Icon aria-hidden="true" className="size-4" />
          {recording ? mic.stop : idle}
        </Button>
        <Button variant={good ? 'primary' : 'ghost'} disabled={recording || busy} onClick={onDone}>
          {good ? t.next : t.skip}
        </Button>
      </div>
      {attempt.consentDialog}
    </section>
  );
}
