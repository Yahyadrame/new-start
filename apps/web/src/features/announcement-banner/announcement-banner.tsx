'use client';

import type { AnnouncementItem } from '@newstart/shared';
import { Button } from '@newstart/ui';
import { X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';

const t = fr.announcementBanner;
const KEY = 'ns.banner.dismissed';

// Une page de l'appli seulement : jamais une adresse externe, même si l'API en renvoyait une.
const inside = (path: string) => path.startsWith('/') && !path.startsWith('//');

/** La bannière de l'équipe, en haut de la liste des discussions. Fermée, elle ne revient pas pour la même annonce. */
export function AnnouncementBanner() {
  const [item, setItem] = useState<AnnouncementItem | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const session = await ensureSession();
      if (!session) return;
      const headers = { authorization: `Bearer ${session.accessToken}` };
      try {
        const res = await fetch('/api/announcements/banner', { headers });
        if (!res.ok) return;
        const found = (await res.json()) as AnnouncementItem | null;
        if (!alive || !found || localStorage.getItem(KEY) === found.id) return;
        setItem(found);
        // Une vue par personne : l'API ignore les répétitions.
        await fetch(`/api/announcements/${found.id}/view`, { method: 'POST', headers });
      } catch {
        // Sans bannière, l'appli marche comme avant.
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!item) return null;
  const close = () => {
    localStorage.setItem(KEY, item.id);
    setItem(null);
  };
  return (
    <section
      aria-label={t.label}
      className="m-3 flex items-start gap-3 rounded-2xl border border-line bg-surface-2 p-3.5"
    >
      <div className="min-w-0 flex-1">
        <p className="font-medium">{item.title}</p>
        <p className="text-sm text-text-muted">{item.body}</p>
        {item.button && inside(item.button.path) && (
          <Button asChild variant="primary" className="mt-2.5 rounded-[10px] px-3.5">
            <Link href={item.button.path}>{item.button.label}</Link>
          </Button>
        )}
      </div>
      <Button variant="ghost" size="icon" aria-label={t.close} onClick={close}>
        <X aria-hidden="true" className="size-5" />
      </Button>
    </section>
  );
}
