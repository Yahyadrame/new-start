'use client';

import type { AdminStatsBreakdown, AdminStatsDay, AdminStatsOverview } from '@newstart/shared';
import { Button, cn, Skeleton } from '@newstart/ui';
import { BookOpen, ChartLine, MessageSquare, Users, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { AdminCharts } from './admin-charts';

const t = fr.adminShell.home;

type Kpi = {
  label: string;
  Icon: LucideIcon;
  value: number;
  delta: number | null;
  series: number[];
};

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const percent = (now: number, before: number) => (before ? ((now - before) / before) * 100 : null);

/** `days` : les 14 derniers jours, du plus ancien à aujourd'hui. */
export function toKpis(overview: AdminStatsOverview, days: AdminStatsDay[]): Kpi[] {
  const week = days.slice(-7);
  const before = days.slice(-14, -7);
  const total = (key: 'signups' | 'messages' | 'episodes', rows: AdminStatsDay[]) =>
    sum(rows.map((row) => row[key]));
  const newUsers = total('signups', week);
  let users = overview.users - newUsers;
  return [
    {
      label: t.users,
      Icon: Users,
      value: overview.users,
      delta: percent(overview.users, users),
      series: week.map((row) => (users += row.signups)),
    },
    {
      label: t.activeToday,
      Icon: ChartLine,
      value: overview.activeDay,
      delta: percent(overview.activeDay, before.at(-1)?.active ?? 0),
      series: week.map((row) => row.active),
    },
    ...(
      [
        ['messages', t.messages, MessageSquare],
        ['episodes', t.episodes, BookOpen],
      ] as const
    ).map(([key, label, Icon]) => ({
      label,
      Icon,
      value: total(key, week),
      delta: percent(total(key, week), total(key, before)),
      series: week.map((row) => row[key]),
    })),
  ];
}

type Stats = { kpis: Kpi[]; days: AdminStatsDay[]; levels: Record<string, number> };

async function load(): Promise<Stats> {
  const session = await ensureSession();
  if (!session) throw new Error('session');
  const get = async <T,>(path: string) => {
    const res = await fetch(`/api/admin/stats/${path}`, {
      headers: { authorization: `Bearer ${session.accessToken}` },
    });
    if (!res.ok) throw new Error(`stats ${res.status}`);
    return (await res.json()) as T;
  };
  const [overview, days, { levels }] = await Promise.all([
    get<AdminStatsOverview>('overview'),
    get<AdminStatsDay[]>('daily?days=14'),
    get<AdminStatsBreakdown>('breakdown'),
  ]);
  return { kpis: toKpis(overview, days), days, levels };
}

function Sparkline({ values }: { values: number[] }) {
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values
    .map((v, i) => `${(i * 100) / (values.length - 1)},${26 - ((v - min) / range) * 24}`)
    .join(' ');
  return (
    <svg
      viewBox="0 0 100 28"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="mt-2 h-8 w-full overflow-visible text-viz"
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

const grid = 'grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4';
const card = 'rounded-2xl border border-line bg-surface-1 p-4';

/** Les chiffres clés comparés aux 7 jours précédents, puis les graphiques. */
export function AdminKpis() {
  const [state, setState] = useState<Stats | 'loading' | 'error'>('loading');
  const refresh = useCallback(() => {
    setState('loading');
    load().then(setState, () => setState('error'));
  }, []);
  useEffect(refresh, [refresh]);

  if (state === 'error')
    return (
      <div role="alert" className={cn(card, 'flex flex-wrap items-center gap-3')}>
        <p>{t.error}</p>
        <Button variant="outline" onClick={refresh}>
          {t.retry}
        </Button>
      </div>
    );
  if (state === 'loading')
    return (
      <div className={grid} aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-36 rounded-2xl" />
        ))}
      </div>
    );
  return (
    <div className="space-y-3.5">
      <ul className={grid}>
        {state.kpis.map(({ label, Icon, value, delta, series }) => (
          <li key={label} className={card}>
            <p className="flex items-center gap-2 font-medium text-text-muted">
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">
              {value.toLocaleString('fr-FR')}
            </p>
            {delta !== null && (
              <p className="text-xs text-text-muted">
                <span className={cn('font-semibold', delta < 0 ? 'text-danger' : 'text-ok')}>
                  {delta > 0 ? '+' : ''}
                  {delta.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %
                </span>{' '}
                {t.since}
              </p>
            )}
            <Sparkline values={series} />
          </li>
        ))}
      </ul>
      <AdminCharts days={state.days} levels={state.levels} />
    </div>
  );
}
