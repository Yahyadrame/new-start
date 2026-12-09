'use client';

import { Button } from '@newstart/ui';
import fr from '../../shared/i18n/fr.json';

const t = fr.offline.page;

/** Affichée par le service worker quand une page ne peut pas se charger sans réseau (NS-305). */
export default function Page() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-4">
      <h1 className="font-display text-[28px] leading-tight font-bold tracking-[-0.02em]">
        {t.title}
      </h1>
      <p className="text-text-muted">{t.text}</p>
      <Button className="min-h-11 self-start" onClick={() => window.location.reload()}>
        {t.retry}
      </Button>
    </main>
  );
}
