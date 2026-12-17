'use client';

import type { AdminStatsOverview, AdminUserItem, AdminUsersPage } from '@newstart/shared';
import { Button, Input, Skeleton } from '@newstart/ui';
import { Search, ShieldCheck, Users, UserX } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { AdminApiError, getAdmin } from './stats-api';
import { UserSheet } from './user-sheet';

const t = fr.adminShell.users;
const card = 'rounded-2xl border border-line bg-surface-1 p-4';

const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

type Load = { kind: 'loading' } | { kind: 'ready' } | { kind: 'setup' } | { kind: 'error' };

/** La liste des inscrits : identifiants masqués, recherche par e-mail ou numéro exact, fiche à droite. */
export function AdminUsers() {
  const [items, setItems] = useState<AdminUserItem[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [counts, setCounts] = useState<{ total: number; suspended: number } | null>(null);
  const [activeMonth, setActiveMonth] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [load, setLoad] = useState<Load>({ kind: 'loading' });
  const [selected, setSelected] = useState<string | null>(null);

  const fetchPage = useCallback((q: string, cursor: string | null) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (cursor) params.set('cursor', cursor);
    setLoad({ kind: 'loading' });
    getAdmin<AdminUsersPage>(`users?${params}`).then(
      (page) => {
        setItems((before) => (cursor ? [...before, ...page.items] : page.items));
        setNext(page.nextCursor);
        if (!q) setCounts({ total: page.total, suspended: page.suspended });
        setLoad({ kind: 'ready' });
      },
      (error: unknown) =>
        setLoad({
          kind:
            error instanceof AdminApiError && error.code === 'TWO_FACTOR_SETUP' ? 'setup' : 'error',
        }),
    );
  }, []);
  useEffect(() => fetchPage(query, null), [fetchPage, query]);
  useEffect(() => {
    getAdmin<AdminStatsOverview>('stats/overview').then(
      (o) => setActiveMonth(o.activeMonth),
      () => setActiveMonth(null),
    );
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setQuery(search.trim());
  };

  if (load.kind === 'setup') {
    return (
      <main className="px-3.5 pb-12 md:px-6">
        <div role="alert" className={`${card} flex flex-col items-start gap-3`}>
          <p>{t.setup}</p>
          <Button asChild>
            <Link href="/admin/settings" className="gap-2">
              <ShieldCheck aria-hidden="true" className="size-5" />
              {t.setupLink}
            </Link>
          </Button>
        </div>
      </main>
    );
  }

  const kpis = [
    { label: t.total, Icon: Users, value: counts?.total },
    { label: t.active, Icon: Users, value: activeMonth ?? undefined },
    { label: t.suspended, Icon: UserX, value: counts?.suspended },
  ];

  return (
    <main className="space-y-3.5 px-3.5 pb-12 md:px-6">
      <ul className="grid gap-3.5 sm:grid-cols-3">
        {kpis.map(({ label, Icon, value }) => (
          <li key={label} className={card}>
            <p className="flex items-center gap-2 font-medium text-text-muted">
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">
              {value === undefined ? '–' : value.toLocaleString('fr-FR')}
            </p>
          </li>
        ))}
      </ul>
      <section className={card} aria-busy={load.kind === 'loading'}>
        <form onSubmit={submit} role="search" className="mb-3 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="user-search">
            {t.searchLabel}
          </label>
          <Input
            id="user-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t.searchPlaceholder}
            className="max-w-xs"
          />
          <Button type="submit" variant="outline" className="gap-2">
            <Search aria-hidden="true" className="size-5" />
            {t.searchButton}
          </Button>
          {query && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSearch('');
                setQuery('');
              }}
            >
              {t.clear}
            </Button>
          )}
        </form>
        {load.kind === 'error' && (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <p>{t.error}</p>
            <Button variant="outline" onClick={() => fetchPage(query, null)}>
              {fr.adminShell.home.retry}
            </Button>
          </div>
        )}
        {load.kind === 'loading' && !items.length && <Skeleton className="h-40" />}
        {load.kind === 'ready' && !items.length && (
          <p className="text-text-muted">{query ? t.noMatch : t.empty}</p>
        )}
        {items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <caption className="sr-only">{t.title}</caption>
              <thead className="text-text-muted">
                <tr>
                  <th className="py-2 pr-3 font-medium">{t.contact}</th>
                  <th className="py-2 pr-3 font-medium">{t.level}</th>
                  <th className="py-2 pr-3 font-medium">{t.lastSeen}</th>
                  <th className="py-2 pr-3 font-medium">{t.state}</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {items.map((user) => (
                  <tr key={user.id} className="border-t border-line">
                    <td className="py-2 pr-3">{user.contact ?? t.noContact}</td>
                    <td className="py-2 pr-3">{user.level}</td>
                    <td className="py-2 pr-3">
                      {user.lastActiveDay ? day(user.lastActiveDay) : t.never}
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs ${user.suspended ? 'bg-surface-2' : 'bg-accent text-on-accent'}`}
                      >
                        {user.suspended ? t.stateSuspended : t.stateActive}
                      </span>
                    </td>
                    <td className="py-1 text-right">
                      <Button
                        variant="outline"
                        className="rounded-[10px]"
                        aria-label={`${t.open} ${user.contact ?? t.noContact}`}
                        onClick={() => setSelected(user.id)}
                      >
                        {t.open}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {next && (
          <Button variant="outline" className="mt-3" onClick={() => fetchPage(query, next)}>
            {fr.adminShell.journal.more}
          </Button>
        )}
      </section>
      <UserSheet
        id={selected}
        onClose={() => setSelected(null)}
        onChanged={() => fetchPage(query, null)}
      />
    </main>
  );
}
