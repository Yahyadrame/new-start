'use client';

import type { AdminAdminItem, AdminLimits, AdminMaintenance } from '@newstart/shared';
import { Skeleton, Switch } from '@newstart/ui';
import { useEffect, useId, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { getAdmin, putAdmin } from './stats-api';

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

/** L'interrupteur de pause : seul réglage modifiable, il coupe l'appli des élèves, pas la console. */
export function MaintenancePanel() {
  const state = useAdmin<AdminMaintenance>('settings/maintenance');
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const labelId = useId();
  useEffect(() => {
    if (typeof state === 'object') setEnabled(state.enabled);
  }, [state]);
  if (state === 'loading' || (state !== 'error' && enabled === null))
    return <Skeleton className="h-32 rounded-2xl" />;
  if (state === 'error' || enabled === null) return <Failure />;

  const change = async (next: boolean) => {
    setBusy(true);
    setFailed(false);
    const res = await putAdmin<AdminMaintenance>('settings/maintenance', { enabled: next });
    setBusy(false);
    if (res.error) setFailed(true);
    else setEnabled(next);
  };
  return (
    <section className={card}>
      <p className="mb-3 text-sm text-text-2">{t.maintenanceIntro}</p>
      <div className="flex items-center justify-between gap-4 rounded-xl bg-surface-2 px-3 py-3">
        <span id={labelId} className="font-medium">
          {t.maintenanceLabel}
        </span>
        <Switch
          aria-labelledby={labelId}
          checked={enabled}
          disabled={busy}
          onCheckedChange={change}
        />
      </div>
      <p role="status" className="mt-3 text-sm">
        {enabled ? t.maintenanceOn : t.maintenanceOff}
      </p>
      {failed && <p role="alert">{t.maintenanceSaveError}</p>}
    </section>
  );
}
