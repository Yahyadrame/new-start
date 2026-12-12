'use client';

import type { AnnouncementItem } from '@newstart/shared';
import { Button, Skeleton } from '@newstart/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { fetchAnnouncementFeed, markAnnouncementsRead } from './chats-api';
import { formatWhen } from './chats-format';
import { CHATS_CHANGED } from './chats-merge';

const t = fr.chats;

/** Le compte officiel « New Start » (NS-714) : les annonces comme des messages, en lecture seule. */
export function AnnouncementsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<AnnouncementItem[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      if (!session) return router.replace('/');
      try {
        setItems((await fetchAnnouncementFeed(session.accessToken)).items);
      } catch {
        return setError(true);
      }
      // Un échec laisse seulement le badge : il repartira à la prochaine ouverture.
      await markAnnouncementsRead(session.accessToken).then(
        () => window.dispatchEvent(new Event(CHATS_CHANGED)),
        () => undefined,
      );
    })();
  }, [router]);

  return (
    <main className="flex min-h-dvh w-full min-w-0 flex-col bg-surface-1">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-bg px-4 py-3 lg:h-16 lg:py-0">
        <Button asChild variant="outline" size="icon" className="lg:hidden">
          <Link href="/chats" aria-label={fr.conversation.back}>
            <ArrowLeft aria-hidden="true" />
          </Link>
        </Button>
        <img src="/logo-icon.svg" alt="" width={40} height={40} />
        <h1 className="text-base font-semibold">{t.official}</h1>
      </header>

      <div className="flex flex-1 flex-col justify-end gap-3 p-4">
        {error && (
          <p role="alert" className="text-[15px] text-danger">
            {t.officialError}
          </p>
        )}
        {!items && !error && <Skeleton className="h-24 w-4/5 rounded-3xl" />}
        {items?.length === 0 && <p className="text-text-muted">{t.officialEmpty}</p>}
        {items?.map((a) => (
          <article
            key={a.id}
            className="max-w-[85%] self-start rounded-3xl border border-line bg-bg p-4"
          >
            <h2 className="text-base font-semibold break-words">{a.title}</h2>
            <p className="text-sm break-words whitespace-pre-line">{a.body}</p>
            <time dateTime={a.startsAt} className="text-xs text-text-muted">
              {formatWhen(a.startsAt)}
            </time>
          </article>
        ))}
      </div>

      <p className="border-t border-line bg-bg px-4 py-4 text-center text-sm text-text-muted">
        {t.officialReadOnly}
      </p>
    </main>
  );
}
