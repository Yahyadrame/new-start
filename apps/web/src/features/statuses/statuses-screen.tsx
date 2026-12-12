'use client';

import type { AnnouncementItem, StatusListItem } from '@newstart/shared';
import { Badge, cn, Skeleton } from '@newstart/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ContactAvatar } from '../../shared/avatar/contact-avatar';
import { loadContactAvatars } from '../../shared/avatar/contact-avatars';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { BottomNav, NotificationsBell } from '../../shared/navigation';
import { StatusViewer } from './status-viewer';
import { fetchAnnouncements, fetchStatuses, markStatusViewed } from './statuses-api';

const t = fr.statuses;

function Group({
  title,
  items,
  onOpen,
}: Readonly<{ title: string; items: StatusListItem[]; onOpen: (s: StatusListItem) => void }>) {
  if (items.length === 0) return null;
  return (
    <section aria-label={title}>
      <h2 className="px-4 pt-4 pb-1 text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
        {title}
      </h2>
      <ul>
        {items.map((s) => (
          <li key={s.postId}>
            <button
              type="button"
              onClick={() => onOpen(s)}
              className="flex min-h-[72px] w-full items-center gap-3.5 px-4 text-left hover:bg-surface-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-text"
            >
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
            </button>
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
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [error, setError] = useState(false);
  const [viewing, setViewing] = useState<{ queue: StatusListItem[]; start: number } | null>(null);
  const token = useRef<string | null>(null);

  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      if (!session) return router.replace('/');
      token.current = session.accessToken;
      void loadContactAvatars(session.accessToken);
      // Les annonces sont un plus : si elles ne chargent pas, les statuts restent lisibles.
      void fetchAnnouncements(session.accessToken).then(setAnnouncements, () => undefined);
      try {
        const list = await fetchStatuses(session.accessToken);
        setItems(list);
        // Venu de la citation d'une discussion : ouvre directement ce statut.
        const wanted = new URLSearchParams(window.location.search).get('post');
        const start = list.findIndex((s) => s.postId === wanted);
        if (start >= 0) setViewing({ queue: list, start });
      } catch {
        setError(true);
      }
    })();
  }, [router]);

  const fresh = (items ?? []).filter((s) => !s.viewed);
  const seen = (items ?? []).filter((s) => s.viewed);
  const open = (s: StatusListItem) => {
    const queue = [...fresh, ...seen];
    setViewing({ queue, start: queue.indexOf(s) });
  };
  // La liste se met à jour, la file en cours de lecture reste figée.
  const onSeen = useCallback((postId: string) => {
    setItems((all) => all?.map((s) => (s.postId === postId ? { ...s, viewed: true } : s)) ?? null);
    if (token.current) void markStatusViewed(token.current, postId).catch(() => undefined);
  }, []);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pt-12 pb-28 lg:max-w-2xl lg:pb-10">
      <header className="flex items-center justify-between px-4 pb-2">
        <h1 className="font-display text-[28px] leading-tight font-bold tracking-[-0.02em]">
          {t.title}
        </h1>
        <NotificationsBell />
      </header>
      {announcements.length > 0 && (
        <section aria-label={t.announcements} className="flex flex-col gap-2 px-4 pt-2">
          <h2 className="pb-1 text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
            {t.announcements}
          </h2>
          {announcements.map((a) => (
            <article key={a.id} className="rounded-3xl border border-line bg-surface-1 p-4">
              <h3 className="text-base font-semibold">{a.title}</h3>
              <p className="text-sm">{a.body}</p>
            </article>
          ))}
        </section>
      )}
      {error && (
        <p role="alert" className="px-4">
          {t.error}
        </p>
      )}
      {!error && !items && <Skeleton className="mx-4 h-40 rounded-3xl" />}
      {items?.length === 0 && <p className="px-4 text-text-muted">{t.empty}</p>}
      <Group title={t.fresh} items={fresh} onOpen={open} />
      <Group title={t.seen} items={seen} onOpen={open} />
      {viewing && (
        <StatusViewer
          queue={viewing.queue}
          start={viewing.start}
          onSeen={onSeen}
          onClose={() => setViewing(null)}
        />
      )}
      <BottomNav />
    </main>
  );
}
