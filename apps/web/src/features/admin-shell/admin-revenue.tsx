'use client';

import type { AdminPlan } from '@newstart/shared';
import { Button, Skeleton } from '@newstart/ui';
import { CreditCard } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { getAdmin } from './stats-api';

const t = fr.adminShell.revenue;
const card = 'rounded-2xl border border-line bg-surface-1 p-4';

/** Le prix dans sa devise : le franc CFA n'a pas de centimes, le dollar compte en centièmes. */
const price = (currency: string, amountMinor: number) =>
  currency === 'XOF'
    ? `${amountMinor.toLocaleString('fr-FR')} FCFA`
    : new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(amountMinor / 100);

const period = (days: number) =>
  days % 30 === 0
    ? t.months.replace('{n}', String(days / 30))
    : t.days.replace('{n}', String(days));

/** Les offres d'abonnement, en lecture. Le chiffre d'affaires viendra avec l'ouverture du paiement. */
export function AdminRevenue() {
  const [plans, setPlans] = useState<AdminPlan[] | 'loading' | 'error'>('loading');
  const load = useCallback(() => {
    setPlans('loading');
    getAdmin<AdminPlan[]>('plans').then(setPlans, () => setPlans('error'));
  }, []);
  useEffect(load, [load]);

  return (
    <main className="space-y-3.5 px-3.5 pb-12 md:px-6">
      <section className={`${card} flex items-start gap-3`}>
        <CreditCard aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-text-muted" />
        <div>
          <p className="font-medium">{t.disabled}</p>
          <p className="text-sm text-text-muted">{t.disabledHint}</p>
        </div>
      </section>
      {plans === 'error' && (
        <div role="alert" className={`${card} flex flex-wrap items-center gap-3`}>
          <p>{t.error}</p>
          <Button variant="outline" onClick={load}>
            {fr.adminShell.home.retry}
          </Button>
        </div>
      )}
      {plans === 'loading' && <Skeleton className="h-40 rounded-2xl" />}
      {Array.isArray(plans) && (
        <section className={card}>
          <h2 className="mb-2 font-display font-semibold">{t.plans}</h2>
          {plans.length === 0 ? (
            <p className="text-text-muted">{t.none}</p>
          ) : (
            <div
              className="overflow-x-auto"
              role="region"
              aria-label={t.plans}
              // Un tableau qui défile doit se parcourir au clavier.
              tabIndex={0}
            >
              <table className="w-full text-left text-sm whitespace-nowrap">
                <caption className="sr-only">{t.plans}</caption>
                <thead className="text-text-muted">
                  <tr>
                    <th className="py-2 pr-3 font-medium">{t.name}</th>
                    <th className="py-2 pr-3 font-medium">{t.period}</th>
                    <th className="py-2 pr-3 font-medium">{t.renewal}</th>
                    <th className="py-2 font-medium">{t.prices}</th>
                  </tr>
                </thead>
                <tbody>
                  {plans.map((plan) => (
                    <tr key={plan.code} className="border-t border-line">
                      <td className="py-2 pr-3 font-medium">{plan.nameFr}</td>
                      <td className="py-2 pr-3">{period(plan.periodDays)}</td>
                      <td className="py-2 pr-3">{plan.renews ? t.renews : t.oneOff}</td>
                      <td className="py-2">
                        {plan.prices.map((p) => price(p.currency, p.amountMinor)).join(' · ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
