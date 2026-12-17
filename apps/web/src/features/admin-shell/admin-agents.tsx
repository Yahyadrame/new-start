'use client';

import type { AdminAgentItem, AdminAgentsOverview } from '@newstart/shared';
import { Button, Skeleton, Switch } from '@newstart/ui';
import { useCallback, useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { getAdmin, sendAdmin } from './stats-api';

const t = fr.adminShell.agents;
const card = 'rounded-2xl border border-line bg-surface-1 p-4';

const share = (count: number, total: number) =>
  total ? `${Math.round((count / total) * 100)} %` : '–';

/** Les contacts IA : part des conversations, niveau, thème, et un interrupteur pour chacun. */
export function AdminAgents() {
  const [data, setData] = useState<AdminAgentsOverview | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [failed, setFailed] = useState<string | null>(null);

  const load = useCallback(() => {
    setState('loading');
    getAdmin<AdminAgentsOverview>('agents').then(
      (overview) => {
        setData(overview);
        setState('ready');
      },
      () => setState('error'),
    );
  }, []);
  useEffect(load, [load]);

  const toggle = async (agent: AdminAgentItem, isActive: boolean) => {
    setFailed(null);
    const { error } = await sendAdmin('PATCH', `agents/${agent.slug}`, { isActive });
    if (error) return setFailed(agent.name);
    setData(
      (before) =>
        before && {
          ...before,
          agents: before.agents.map((a) => (a.slug === agent.slug ? { ...a, isActive } : a)),
        },
    );
  };

  if (state === 'error') {
    return (
      <main className="px-3.5 pb-12 md:px-6">
        <div role="alert" className={`${card} flex flex-wrap items-center gap-3`}>
          <p>{t.error}</p>
          <Button variant="outline" onClick={load}>
            {fr.adminShell.home.retry}
          </Button>
        </div>
      </main>
    );
  }
  if (!data) {
    return (
      <main className="px-3.5 pb-12 md:px-6">
        <Skeleton className="h-60" />
      </main>
    );
  }

  const active = data.agents.filter((a) => a.isActive).length;
  return (
    <main className="space-y-3.5 px-3.5 pb-12 md:px-6">
      <ul className="grid gap-3.5 sm:grid-cols-3">
        <li className={card}>
          <p className="font-medium text-text-muted">{t.contacts}</p>
          <p className="mt-2 font-display text-3xl font-semibold">{data.agents.length}</p>
        </li>
        <li className={card}>
          <p className="font-medium text-text-muted">{t.active}</p>
          <p className="mt-2 font-display text-3xl font-semibold">{active}</p>
        </li>
        <li className={card}>
          <p className="font-medium text-text-muted">{t.conversations}</p>
          <p className="mt-2 font-display text-3xl font-semibold">
            {data.totalConversations.toLocaleString('fr-FR')}
          </p>
        </li>
      </ul>
      {failed && (
        <p role="alert" className="text-sm text-danger">
          {t.changeFailed.replace('{name}', failed)}
        </p>
      )}
      <section className={card}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <caption className="sr-only">{t.title}</caption>
            <thead className="text-text-muted">
              <tr>
                <th className="py-2 pr-3 font-medium">{t.name}</th>
                <th className="py-2 pr-3 font-medium">{t.category}</th>
                <th className="py-2 pr-3 font-medium">{t.level}</th>
                <th className="py-2 pr-3 text-right font-medium">{t.share}</th>
                <th className="py-2 text-right font-medium">{t.enabled}</th>
              </tr>
            </thead>
            <tbody>
              {data.agents.map((agent) => (
                <tr key={agent.slug} className="border-t border-line">
                  <td className="py-2 pr-3 font-medium">
                    {agent.name}
                    {agent.isPremium && (
                      <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-xs">
                        {t.premium}
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-3">{agent.category}</td>
                  <td className="py-2 pr-3">{agent.level}</td>
                  <td className="py-2 pr-3 text-right">
                    {share(agent.conversations, data.totalConversations)}
                  </td>
                  <td className="py-2 text-right">
                    <Switch
                      checked={agent.isActive}
                      aria-label={`${agent.isActive ? t.disable : t.enable} ${agent.name}`}
                      onCheckedChange={(value) => void toggle(agent, value)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className={card}>
        <h2 className="mb-2 font-display text-lg font-semibold">{t.topics}</h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {data.topics.map((topic) => (
            <li
              key={topic.slug}
              className="flex justify-between gap-3 rounded-xl bg-surface-2 px-3 py-2"
            >
              <span>
                {topic.nameFr}
                {topic.adultOnly && <span className="ml-2 text-xs text-text-muted">{t.adult}</span>}
              </span>
              <span className="font-medium">{topic.agents}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
