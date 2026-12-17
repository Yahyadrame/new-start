'use client';

import type { AdminLogPage, AdminTodo } from '@newstart/shared';
import { CircleCheck, CircleDashed, CircleX } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { getAdmin } from './stats-api';

const t = fr.adminShell.overview;
const card = 'rounded-2xl border border-line bg-surface-1 p-4';
const heading = 'mb-3 font-display font-semibold';

type Health = {
  checks: Record<string, string>;
  ai: Record<string, string>;
  down: boolean;
};

/** L'état des services : la sonde publique de l'API, sans rien de personnel. */
async function loadHealth(): Promise<Health> {
  const res = await fetch('/api/health/ready');
  const body = (await res.json()) as {
    checks?: Record<string, string>;
    ai?: Record<string, string>;
    details?: { checks?: Record<string, string> };
  };
  return {
    checks: body.checks ?? body.details?.checks ?? {},
    ai: body.ai ?? {},
    down: !res.ok,
  };
}

type Line = { label: string; ok: boolean | null; note: string };

const lines = (health: Health): Line[] => [
  ...Object.entries(health.checks).map(([name, state]) => ({
    label: t.services[name as keyof typeof t.services] ?? name,
    ok: state === 'up',
    note: state === 'up' ? t.up : t.down,
  })),
  ...Object.entries(health.ai).map(([name, mode]) => ({
    label: t.ai[name as keyof typeof t.ai] ?? name,
    ok: mode === 'real' ? true : null,
    note: mode === 'real' ? t.real : t.simulated,
  })),
];

const Mark = ({ ok }: { ok: boolean | null }) =>
  ok === null ? (
    <CircleDashed aria-hidden="true" className="size-5 text-text-muted" />
  ) : ok ? (
    <CircleCheck aria-hidden="true" className="size-5 text-accent-text" />
  ) : (
    <CircleX aria-hidden="true" className="size-5 text-danger" />
  );

const when = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

/** Ce qu'il y a à faire, l'état des services et l'activité récente de l'équipe. */
export function AdminOverview() {
  const [todo, setTodo] = useState<AdminTodo | 'error' | null>(null);
  const [health, setHealth] = useState<Health | 'error' | null>(null);
  const [log, setLog] = useState<AdminLogPage | 'error' | null>(null);

  useEffect(() => {
    getAdmin<AdminTodo>('todo').then(setTodo, () => setTodo('error'));
    loadHealth().then(setHealth, () => setHealth('error'));
    getAdmin<AdminLogPage>('log').then(setLog, () => setLog('error'));
  }, []);

  const todos =
    todo && todo !== 'error'
      ? [
          { n: todo.draftStatuses, text: t.drafts, href: '/admin/statuses' },
          { n: todo.plannedAnnouncements, text: t.planned, href: '/admin/announcements' },
        ].filter((row) => row.n > 0)
      : [];

  return (
    <div className="mt-3.5 grid gap-3.5 xl:grid-cols-3">
      <section className={card} aria-labelledby="overview-todo">
        <h2 id="overview-todo" className={heading}>
          {t.todo}
        </h2>
        {todo === 'error' && <p role="alert">{t.error}</p>}
        {todo && todo !== 'error' && !todos.length && (
          <p className="text-text-muted">{t.nothing}</p>
        )}
        <ul className="space-y-2">
          {todos.map((row) => (
            <li key={row.href}>
              <Link
                href={row.href}
                className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-surface-2 px-3 py-2 hover:bg-line"
              >
                <span>{row.text.replace('{n}', String(row.n))}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className={card} aria-labelledby="overview-services">
        <h2 id="overview-services" className={heading}>
          {t.servicesTitle}
        </h2>
        {health === 'error' && <p role="alert">{t.error}</p>}
        {health && health !== 'error' && (
          <ul className="space-y-2">
            {lines(health).map((line) => (
              <li key={line.label} className="flex items-center gap-2.5">
                <Mark ok={line.ok} />
                <span className="flex-1">{line.label}</span>
                <span className="text-sm text-text-muted">{line.note}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className={card} aria-labelledby="overview-log">
        <h2 id="overview-log" className={heading}>
          {t.recent}
        </h2>
        {log === 'error' && <p role="alert">{t.error}</p>}
        {log && log !== 'error' && !log.items.length && (
          <p className="text-text-muted">{t.noActivity}</p>
        )}
        {log && log !== 'error' && (
          <ul className="space-y-2.5">
            {log.items.slice(0, 5).map((entry) => (
              <li key={entry.id}>
                <p>{entry.detail}</p>
                <p className="text-sm text-text-muted">
                  {entry.admin ?? t.someone} · {when(entry.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
        <Link href="/admin/log" className="mt-3 inline-block text-sm underline">
          {t.seeAll}
        </Link>
      </section>
    </div>
  );
}
