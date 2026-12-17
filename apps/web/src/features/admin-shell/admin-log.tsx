'use client';

import {
  ADMIN_ACTIONS,
  type AdminAction,
  type AdminLogEntry,
  type AdminLogPage,
} from '@newstart/shared';
import { Button, Skeleton } from '@newstart/ui';
import { useCallback, useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { getAdmin } from './stats-api';

const t = fr.adminShell.journal;
const card = 'rounded-2xl border border-line bg-surface-1 p-4';

const when = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

const url = (action: AdminAction | null, cursor: string | null) => {
  const params = new URLSearchParams();
  if (action) params.set('action', action);
  if (cursor) params.set('cursor', cursor);
  return `log?${params}`;
};

/** Toutes les actions de l'équipe, la plus récente d'abord, avec un filtre par type. */
export function AdminLog() {
  const [action, setAction] = useState<AdminAction | null>(null);
  const [items, setItems] = useState<AdminLogEntry[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  const load = useCallback((filter: AdminAction | null, cursor: string | null) => {
    setState('loading');
    getAdmin<AdminLogPage>(url(filter, cursor)).then(
      (page) => {
        setItems((before) => (cursor ? [...before, ...page.items] : page.items));
        setNext(page.nextCursor);
        setState('ready');
      },
      () => setState('error'),
    );
  }, []);
  useEffect(() => load(action, null), [load, action]);

  const chip = (value: AdminAction | null, label: string) => (
    <Button
      key={label}
      variant={value === action ? 'primary' : 'outline'}
      className="rounded-full"
      aria-pressed={value === action}
      onClick={() => setAction(value)}
    >
      {label}
    </Button>
  );

  return (
    <main className="space-y-3.5 px-3.5 pb-12 md:px-6">
      <div role="group" aria-label={t.filtersLabel} className="flex flex-wrap gap-2">
        {chip(null, t.all)}
        {ADMIN_ACTIONS.filter((a) => a !== 'import').map((a) => chip(a, t.actions[a]))}
      </div>
      <section className={card} aria-busy={state === 'loading'}>
        {state === 'error' && (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <p>{t.error}</p>
            <Button variant="outline" onClick={() => load(action, null)}>
              {fr.adminShell.home.retry}
            </Button>
          </div>
        )}
        {state === 'loading' && !items.length && <Skeleton className="h-40" />}
        {state === 'ready' && !items.length && <p className="text-text-muted">{t.empty}</p>}
        <ol aria-label={t.title}>
          {items.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col gap-0.5 border-t border-line py-3 first:border-0"
            >
              <p className="font-medium">{entry.detail}</p>
              <p className="text-xs text-text-muted">
                {t.actions[entry.action]} · {t.by} {entry.admin ?? t.unknown} ·{' '}
                <time dateTime={entry.createdAt}>{when(entry.createdAt)}</time>
              </p>
            </li>
          ))}
        </ol>
        {next && (
          <Button variant="outline" className="mt-3" onClick={() => load(action, next)}>
            {t.more}
          </Button>
        )}
      </section>
    </main>
  );
}
