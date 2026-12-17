'use client';

import type { AdminUserProfile } from '@newstart/shared';
import { Button, Sheet, SheetContent, SheetTitle, Skeleton } from '@newstart/ui';
import { useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { getAdmin, postAdmin } from './stats-api';

const t = fr.adminShell.users.sheet;

const yes = (value: boolean) => (value ? t.yes : t.no);

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-t border-line py-2.5 first:border-0">
      <dt className="text-text-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

/** La fiche d'un compte, à droite : profil, consentements, activité, suspension. Aucun message. */
export function UserSheet({
  id,
  onClose,
  onChanged,
}: {
  id: string | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [profile, setProfile] = useState<AdminUserProfile | 'loading' | 'error'>('loading');
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!id) return;
    setProfile('loading');
    setConfirming(false);
    setFailed(false);
    getAdmin<AdminUserProfile>(`users/${id}`).then(setProfile, () => setProfile('error'));
  }, [id]);

  const toggle = async (user: AdminUserProfile) => {
    const { error } = await postAdmin(
      `users/${user.id}/${user.suspended ? 'reactivate' : 'suspend'}`,
    );
    if (error) return setFailed(true);
    setProfile({ ...user, suspended: !user.suspended });
    setConfirming(false);
    onChanged();
  };

  const active =
    typeof profile === 'object' ? profile.days.filter((d) => d.messages + d.games > 0) : [];
  return (
    <Sheet direction="right" open={id !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        aria-describedby={undefined}
        className="inset-y-0 right-0 left-auto w-[380px] max-w-full overflow-y-auto rounded-none p-5 [&>[aria-hidden]:first-child]:hidden"
      >
        <SheetTitle className="font-display text-lg font-semibold">
          {typeof profile === 'object'
            ? (profile.contact ?? fr.adminShell.users.noContact)
            : t.title}
        </SheetTitle>
        {profile === 'loading' && <Skeleton className="mt-4 h-40" />}
        {profile === 'error' && (
          <p role="alert" className="mt-4">
            {t.error}
          </p>
        )}
        {typeof profile === 'object' && (
          <>
            <dl className="mt-3">
              <Row label={t.level} value={profile.level} />
              <Row
                label={t.goal}
                value={
                  fr.signup.goals[profile.goal as keyof typeof fr.signup.goals]?.label ??
                  profile.goal
                }
              />
              <Row label={t.age} value={fr.adminShell.stats.ages[profile.ageBracket]} />
              <Row label={t.country} value={profile.countryCode ?? t.unknown} />
              <Row label={t.xp} value={String(profile.xp)} />
              <Row label={t.streak} value={String(profile.streakDays)} />
              <Row label={t.voice} value={yes(profile.consents.voice)} />
              <Row label={t.photo} value={yes(profile.consents.photo)} />
              <Row label={t.sms} value={yes(profile.consents.sms)} />
              <Row label={t.paused} value={yes(profile.paused)} />
              <Row label={t.activeDays} value={`${active.length} / 30`} />
            </dl>
            {failed && (
              <p role="alert" className="mt-3 text-sm text-danger">
                {t.changeFailed}
              </p>
            )}
            {confirming ? (
              <div className="mt-4 flex flex-col gap-2">
                <p className="text-sm">
                  {profile.suspended ? t.confirmReactivate : t.confirmSuspend}
                </p>
                <div className="flex gap-2">
                  <Button onClick={() => void toggle(profile)}>{t.confirm}</Button>
                  <Button variant="ghost" onClick={() => setConfirming(false)}>
                    {t.cancel}
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" className="mt-4" onClick={() => setConfirming(true)}>
                {profile.suspended ? t.reactivate : t.suspend}
              </Button>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
