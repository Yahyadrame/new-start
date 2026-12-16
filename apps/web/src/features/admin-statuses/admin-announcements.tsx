'use client';

import type { AnnouncementItem } from '@newstart/shared';
import { Button, Input } from '@newstart/ui';
import { useEffect, useState, type FormEvent } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAdminAnnouncements,
} from './admin-announcements-api';

const t = fr.adminStatuses.announcements;

const day = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { dateStyle: 'medium' });

/** Les annonces de l'équipe : formulaire de publication et liste, avec suppression. */
export function AdminAnnouncements() {
  const [items, setItems] = useState<AnnouncementItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [endsAt, setEndsAt] = useState('');

  const withToken = async (run: (token: string) => Promise<void>, message: string) => {
    const session = await ensureSession();
    if (!session) return;
    try {
      setError(null);
      await run(session.accessToken);
    } catch {
      setError(message);
    }
  };
  const load = (token: string) => fetchAdminAnnouncements(token).then(setItems);

  useEffect(() => {
    void withToken(load, t.loadError);
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void withToken(async (token) => {
      await createAnnouncement(token, {
        title,
        body,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      });
      setTitle('');
      setBody('');
      setEndsAt('');
      await load(token);
    }, t.saveError);
  };
  const remove = (id: string) =>
    void withToken(async (token) => {
      await deleteAnnouncement(token, id);
      await load(token);
    }, t.saveError);

  const now = Date.now();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-6 md:py-8">
      <h1 className="font-display text-[24px] leading-tight font-bold tracking-[-0.02em]">
        {t.title}
      </h1>
      <p className="text-sm text-text-muted">{t.hint}</p>
      <form onSubmit={submit} className="flex flex-col gap-3 rounded-3xl border border-line p-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t.titleLabel}
          <Input value={title} maxLength={80} required onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t.bodyLabel}
          <textarea
            value={body}
            maxLength={280}
            required
            rows={3}
            onChange={(e) => setBody(e.target.value)}
            className="min-h-11 w-full rounded-3xl border border-line bg-surface-1 px-4 py-3 text-base text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t.endsLabel}
          <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </label>
        <Button type="submit" variant="primary">
          {t.publish}
        </Button>
      </form>
      {error && <p role="alert">{error}</p>}
      {items?.length === 0 && <p className="text-sm text-text-muted">{t.empty}</p>}
      <ul className="flex flex-col gap-3">
        {items?.map((a) => (
          <li key={a.id} className="flex flex-col gap-2 rounded-3xl border border-line p-4">
            <p className="font-semibold">{a.title}</p>
            <p>{a.body}</p>
            <p className="text-xs text-text-muted">
              {a.endsAt
                ? new Date(a.endsAt).getTime() <= now
                  ? t.ended
                  : t.until.replace('{date}', day(a.endsAt))
                : t.noEnd}
            </p>
            <Button
              variant="outline"
              aria-label={t.removeFor.replace('{title}', a.title)}
              onClick={() => remove(a.id)}
            >
              {t.remove}
            </Button>
          </li>
        ))}
      </ul>
    </main>
  );
}
