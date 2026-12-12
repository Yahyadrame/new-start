'use client';

import type { StatusListItem } from '@newstart/shared';
import { Badge, cn, Skeleton } from '@newstart/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ContactAvatar } from '../../shared/avatar/contact-avatar';
import { loadContactAvatars } from '../../shared/avatar/contact-avatars';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { BottomNav, NotificationsBell } from '../../shared/navigation';
import { fetchStatuses } from './statuses-api';

const t = fr.statuses;

function Group({ title, items }: Readonly<{ title: string; items: StatusListItem[] }>) {
  if (items.length === 0) return null;
  return (
    <section aria-label={title}>
      <h2 className="px-4 pt-4 pb-1 text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
        {title}
      </h2>
      <ul>
        {items.map((s) => (
          <li key={s.postId} className="flex min-h-[72px] items-center gap-3.5 px-4">
            <span
              className={cn(
                'flex size-14 flex-none items-center justify-center rounded-full border-[2.5px]',
                s.viewed ? 'border-line' : 'border-accent-text',
              )}
            >
              <ContactAvatar slug={s.agent.slug} name={s.agent.name} className="size-[46px]" />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-2">
                <span className="truncate text-base font-semibold">{s.agent.name}</span>
                <Badge variant="neutral">{t.aiBadge}</Badge>
              </span>
              <span className="truncate text-sm text-text-muted">
                {s.headline} · {t.today}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Écran 18 : les statuts du jour des contacts, « Nouveaux » puis « Déjà vus ». */
export function StatusesScreen() {
  const router = useRouter();
  const [items, setItems] = useState<StatusListItem[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      if (!session) return router.replace('/');
      void loadContactAvatars(session.accessToken);
      try {
        setItems(await fetchStatuses(session.accessToken));
      } catch {
        setError(true);
      }
    })();
  }, [router]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pt-12 pb-28 lg:max-w-2xl lg:pb-10">
      <header className="flex items-center justify-between px-4 pb-2">
        <h1 className="font-display text-[28px] leading-tight font-bold tracking-[-0.02em]">
          {t.title}
        </h1>
        <NotificationsBell />
      </header>
      {error && (
        <p role="alert" className="px-4">
          {t.error}
        </p>
      )}
      {!error && !items && <Skeleton className="mx-4 h-40 rounded-3xl" />}
      {items?.length === 0 && <p className="px-4 text-text-muted">{t.empty}</p>}
      <Group title={t.fresh} items={(items ?? []).filter((s) => !s.viewed)} />
      <Group title={t.seen} items={(items ?? []).filter((s) => s.viewed)} />
      <BottomNav />
    </main>
  );
}
