'use client';

import { SEASON_1_EPISODE_IDS } from '@newstart/shared';
import { Button } from '@newstart/ui';
import { useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { completeEpisode, fetchSeries, type Statuses } from './series-api';

const t = fr.series;

/** Bas de l'épisode : « J'ai terminé », ou l'état si l'épisode est déjà fait ou fermé (NS-402). */
export function FinishEpisode({ id, canFinish }: Readonly<{ id: string; canFinish: boolean }>) {
  const [statuses, setStatuses] = useState<Statuses>({});
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      // Sans réponse, le bouton reste : l'API refusera un épisode fermé.
      if (!session) return;
      const loaded: Statuses = await fetchSeries(session.accessToken).catch(() => ({}));
      // Un « J'ai terminé » arrivé avant ce chargement reste le plus récent.
      setStatuses((current) => ({ ...loaded, ...current }));
    })();
  }, []);

  const finish = async () => {
    setSending(true);
    setFailed(false);
    try {
      const session = await ensureSession();
      if (!session) throw new Error('session');
      setStatuses(await completeEpisode(session.accessToken, id));
    } catch {
      setFailed(true);
    }
    setSending(false);
  };

  if (statuses[id] === 'locked') return <p className="text-text-muted">{t.notOpen}</p>;
  if (statuses[id] === 'done') {
    const last = id === SEASON_1_EPISODE_IDS.at(-1);
    return (
      <p role="status" className="font-semibold">
        {last ? t.finished : `${t.finished} ${t.nextTomorrow}`}
      </p>
    );
  }
  if (!canFinish) return <p className="text-text-muted">{t.finishAfterFree}</p>;
  return (
    <div className="flex flex-col gap-2">
      <Button onClick={() => void finish()} disabled={sending}>
        {t.finish}
      </Button>
      {failed && <p role="alert">{t.finishError}</p>}
    </div>
  );
}
