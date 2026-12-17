'use client';

import type { AdminAiUsage } from '@newstart/shared';
import { Button, Skeleton } from '@newstart/ui';
import { useCallback, useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { Curve } from './admin-charts';
import { getAdmin } from './stats-api';

const t = fr.adminShell.aiUsage;
const card = 'rounded-2xl border border-line bg-surface-1 p-4';
const number = (n: number) => n.toLocaleString('fr-FR');

const money = (value: number, currency: string) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(value);

/** Un montant dans la devise saisie ; une devise que le navigateur ne connaît pas s'écrit à la suite du nombre. */
const cost = (value: number, currency: string) => {
  try {
    return money(value, currency);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
};

/** L'usage de l'IA sur 30 jours : appels, échecs, replis et coût estimé. Des totaux, aucune personne. */
export function AdminAiUsageCard() {
  const [data, setData] = useState<AdminAiUsage | 'loading' | 'error'>('loading');
  const load = useCallback(() => {
    setData('loading');
    getAdmin<AdminAiUsage>('ai-usage?days=30').then(setData, () => setData('error'));
  }, []);
  useEffect(load, [load]);

  if (data === 'error')
    return (
      <div role="alert" className={`${card} flex flex-wrap items-center gap-3`}>
        <p>{t.error}</p>
        <Button variant="outline" onClick={load}>
          {fr.adminShell.home.retry}
        </Button>
      </div>
    );
  if (data === 'loading') return <Skeleton className="h-52 rounded-2xl" />;

  const kpis = [
    { label: t.calls, value: number(data.totals.calls) },
    { label: t.failures, value: number(data.totals.failures) },
    { label: t.fallbacks, value: number(data.totals.fallbacks) },
    {
      label: t.cost,
      value: data.cost === null ? t.noPrice : cost(data.cost, data.currency),
    },
  ];
  return (
    <div className="grid gap-3.5">
      <ul className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value }) => (
          <li key={label} className={card}>
            <p className="font-medium text-text-muted">{label}</p>
            <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
          </li>
        ))}
      </ul>
      {data.monthlyCap !== null && (
        <p className="text-sm text-text-muted">{t.cap.replace('{n}', number(data.monthlyCap))}</p>
      )}
      <Curve
        title={t.callsByDay}
        unit={t.callsUnit}
        values={data.days.map((d): [string, number] => [d.day, d.calls])}
      />
      <section className={card}>
        <h2 className="mb-2 font-display font-semibold">{t.providers}</h2>
        {data.providers.length === 0 ? (
          <p className="text-text-muted">{t.none}</p>
        ) : (
          <div
            className="overflow-x-auto"
            role="region"
            aria-label={t.providers}
            // Un tableau qui défile doit se parcourir au clavier.
            tabIndex={0}
          >
            <table className="w-full text-left text-sm whitespace-nowrap">
              <caption className="sr-only">{t.providers}</caption>
              <thead className="text-text-muted">
                <tr>
                  <th className="py-2 pr-3 font-medium">{t.provider}</th>
                  <th className="py-2 pr-3 font-medium">{t.kind}</th>
                  <th className="py-2 pr-3 text-right font-medium">{t.calls}</th>
                  <th className="py-2 pr-3 text-right font-medium">{t.failures}</th>
                  <th className="py-2 pr-3 text-right font-medium">{t.fallbacks}</th>
                  <th className="py-2 pr-3 text-right font-medium">{t.tokens}</th>
                  <th className="py-2 text-right font-medium">{t.cost}</th>
                </tr>
              </thead>
              <tbody>
                {data.providers.map((p) => (
                  <tr key={`${p.kind}/${p.provider}`} className="border-t border-line">
                    <td className="py-2 pr-3 font-medium">{p.provider}</td>
                    <td className="py-2 pr-3">{t.kinds[p.kind]}</td>
                    <td className="py-2 pr-3 text-right">{number(p.calls)}</td>
                    <td className="py-2 pr-3 text-right">{number(p.failures)}</td>
                    <td className="py-2 pr-3 text-right">{number(p.fallbacks)}</td>
                    <td className="py-2 pr-3 text-right">
                      {number(p.inputTokens + p.outputTokens)}
                    </td>
                    <td className="py-2 text-right">
                      {p.cost === null ? '–' : cost(p.cost, data.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
