'use client';

import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';

const EVERY_MS = 30_000;
const t = fr.maintenance;
/** La console et la connexion restent accessibles pendant la pause. */
const OPEN = ['/admin', '/login'];

/** Pendant la pause, les élèves voient une page d'attente ; une réponse illisible laisse passer. */
export function MaintenanceGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '';
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let stopped = false;
    const check = async () => {
      const on = await fetch('/api/maintenance').then(
        async (r) => (r.ok ? ((await r.json()) as { enabled: boolean }).enabled : false),
        () => false,
      );
      if (!stopped) setPaused(on);
    };
    void check();
    const timer = setInterval(check, EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  const open = OPEN.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (!paused || open) return <>{children}</>;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-5 py-8">
      <img src="/logo-icon.svg" alt={t.logoAlt} width={56} height={56} />
      <div role="status" className="flex flex-col gap-4">
        <div className="rounded-[18px] rounded-bl-[6px] bg-surface-1 px-4 py-3.5">
          <h1 className="font-display text-[24px] font-bold tracking-[-0.02em]">{t.title}</h1>
          <p className="mt-1.5 text-text-muted">{t.body}</p>
        </div>
        <div
          aria-hidden="true"
          className="flex w-fit gap-1.5 rounded-[18px] rounded-bl-[6px] bg-surface-1 px-4 py-3.5"
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="typing-dot size-2 rounded-full bg-text-muted"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
        <p className="text-[13px] text-text-muted">{t.hint}</p>
      </div>
    </main>
  );
}
