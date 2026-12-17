'use client';

import type { AdminStatsBreakdown, AdminStatsRetention } from '@newstart/shared';
import { Button, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@newstart/ui';
import { useCallback, useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { Bars, levelRows, toShares } from './admin-charts';
import { getStats } from './stats-api';

const t = fr.adminShell.stats;
const card = 'min-w-0 rounded-2xl border border-line bg-surface-1 p-4';
const title = 'mb-3 font-display font-semibold';
const tab =
  'whitespace-nowrap rounded-[9px] data-[state=active]:bg-surface-1 data-[state=active]:text-text';

/** Cinq semaines : assez pour que quatre aient leur septième jour terminé. */
const DAYS = 35;

type Data = { retention: AdminStatsRetention; breakdown: AdminStatsBreakdown };

async function load(): Promise<Data> {
  const [retention, breakdown] = await Promise.all([
    getStats<AdminStatsRetention>(`retention?days=${DAYS}`),
    getStats<AdminStatsBreakdown>('breakdown'),
  ]);
  return { retention, breakdown };
}

const rate = (returned: number, users: number) => Math.round((returned / users) * 100);

const weekLabel = (week: string) =>
  new Date(`${week}T00:00:00Z`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

const languages = new Intl.DisplayNames(['fr'], { type: 'language' });

function Returning({ label, users, returned }: { label: string; users: number; returned: number }) {
  return (
    <section className={card}>
      <h2 className="font-medium text-text-muted">{label}</h2>
      {users ? (
        <>
          <p className="mt-2 font-display text-3xl font-semibold">{rate(returned, users)} %</p>
          <p className="text-xs text-text-muted">
            {t.count.replace('{returned}', String(returned)).replace('{users}', String(users))}
          </p>
        </>
      ) : (
        <p className="mt-2 text-text-muted">{t.noData}</p>
      )}
    </section>
  );
}

function Share({ label, rows }: { label: string; rows: [string, number][] }) {
  return (
    <section className={card}>
      <h2 className={title}>{label}</h2>
      {rows.length ? <Bars label={label} rows={rows} /> : <p>{t.noData}</p>}
    </section>
  );
}

/** Rétention et répartitions des inscrits. Uniquement des compteurs, aucune personne. */
export function AdminStats() {
  const [state, setState] = useState<Data | 'loading' | 'error'>('loading');
  const refresh = useCallback(() => {
    setState('loading');
    load().then(setState, () => setState('error'));
  }, []);
  useEffect(refresh, [refresh]);

  if (state === 'error')
    return (
      <main className="p-3.5 md:px-6">
        <div role="alert" className={`${card} flex flex-wrap items-center gap-3`}>
          <p>{fr.adminShell.home.error}</p>
          <Button variant="outline" onClick={refresh}>
            {fr.adminShell.home.retry}
          </Button>
        </div>
      </main>
    );
  if (state === 'loading')
    return (
      <main className="p-3.5 md:px-6" aria-busy="true">
        <Skeleton className="h-52 rounded-2xl" />
      </main>
    );

  const { d1, d7, weeks } = state.retention;
  const { levels, locales, ages } = state.breakdown;
  return (
    <main className="p-3.5 md:px-6">
      <Tabs defaultValue="retention">
        <TabsList aria-label={t.tabsLabel} className="rounded-xl bg-surface-2">
          <TabsTrigger value="retention" className={tab}>
            {t.retention}
          </TabsTrigger>
          <TabsTrigger value="profiles" className={tab}>
            {t.profiles}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="retention" className="space-y-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Returning label={t.d1} {...d1} />
            <Returning label={t.d7} {...d7} />
          </div>
          <Share
            label={t.weeks}
            rows={weeks.map((w) => [weekLabel(w.week), rate(w.returned, w.users)])}
          />
        </TabsContent>
        <TabsContent value="profiles" className="grid gap-3.5 xl:grid-cols-3">
          <Share label={t.level} rows={levelRows(levels)} />
          <Share
            label={t.language}
            rows={toShares(
              Object.entries(locales).map(([code, count]) => [languages.of(code) ?? code, count]),
            )}
          />
          <Share
            label={t.age}
            rows={toShares(
              Object.entries(ages)
                .filter(([range, count]) => range !== 'unknown' || count)
                .map(([range, count]) => [t.ages[range as keyof typeof ages], count]),
            )}
          />
        </TabsContent>
      </Tabs>
    </main>
  );
}
