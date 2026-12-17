'use client';

import type { AdminAdminItem, AdminLimits } from '@newstart/shared';
import { Skeleton } from '@newstart/ui';
import { useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { getAdmin } from './stats-api';

const t = fr.adminShell.settings;
const card = 'rounded-2xl border border-line bg-surface-1 p-4';

type Load<T> = T | 'loading' | 'error';

function useAdmin<T>(path: string) {
  const [data, setData] = useState<Load<T>>('loading');
  useEffect(() => {
    getAdmin<T>(path).then(setData, () => setData('error'));
  }, [path]);
  return data;
}

const Failure = () => <p role="alert">{fr.adminShell.home.error}</p>;

/** Les limites d'usage appliquées par le serveur, en lecture. */
export function LimitsPanel() {
  const limits = useAdmin<AdminLimits>('settings/limits');
  if (limits === 'loading') return <Skeleton className="h-32 rounded-2xl" />;
  if (limits === 'error') return <Failure />;
  const rows: [string, string][] = [
    [t.messagesPerDay, String(limits.messagesPerDay)],
    [t.voicePerDay, limits.voiceEnabled ? String(limits.voicePerDay) : t.voiceOff],
    [t.photosPerDay, String(limits.photosPerDay)],
    [t.transcriptionsPerDay, String(limits.transcriptionsPerDay)],
  ];
  return (
    <section className={card}>
      <p className="mb-3 text-sm text-text-2">{t.limitsIntro}</p>
      <dl className="grid gap-2 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between rounded-xl bg-surface-2 px-3 py-2">
            <dt>{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Les administrateurs : contact masqué, état de la double authentification. */
export function AdminsPanel() {
  const admins = useAdmin<AdminAdminItem[]>('settings/admins');
  if (admins === 'loading') return <Skeleton className="h-32 rounded-2xl" />;
  if (admins === 'error') return <Failure />;
  return (
    <section className={card}>
      <p className="mb-3 text-sm text-text-2">{t.adminsIntro}</p>
      {admins.length === 0 ? (
        <p>{t.adminsEmpty}</p>
      ) : (
        <ul className="grid gap-2">
          {admins.map((a) => (
            <li key={a.id} className="rounded-xl bg-surface-2 px-3 py-2">
              <p className="font-medium">{a.firstName}</p>
              <p className="text-sm text-text-2">
                {a.contact ?? t.noContact} · {a.twoFactorEnabled ? t.twoFactorOn : t.twoFactorOff}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
