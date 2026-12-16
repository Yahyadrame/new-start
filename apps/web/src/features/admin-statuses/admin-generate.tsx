'use client';

import {
  GENERATE_MAX,
  GENERATE_TOPICS,
  STATUS_KINDS,
  type AdminStatusGenerate,
} from '@newstart/shared';
import { Button, Input } from '@newstart/ui';
import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { AdminStatusesError, generateStatuses } from './admin-statuses-api';

const t = fr.adminStatuses.generate;
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
const select =
  'min-h-11 w-full rounded-full border border-line bg-surface-1 px-4 text-base text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text';

/** Fait écrire des brouillons par l'IA : type, thème, niveau, nombre. `onDone` recharge la banque. */
export function AdminGenerate({ onDone }: Readonly<{ onDone: () => void }>) {
  const [kind, setKind] = useState<AdminStatusGenerate['kind']>('WORD');
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<AdminStatusGenerate['level']>('B1');
  const [count, setCount] = useState(10);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const session = await ensureSession();
    if (!session) return;
    setBusy(true);
    setNotice(null);
    try {
      const out = await generateStatuses(session.accessToken, {
        kind,
        topicSlug: (topic || null) as AdminStatusGenerate['topicSlug'],
        level,
        count,
      });
      setNotice({
        ok: true,
        text:
          out.added === 0
            ? t.none
            : t.done
                .replace('{added}', String(out.added))
                .replace('{kept}', String(out.kept))
                .replace('{asked}', String(out.asked)),
      });
      onDone();
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof AdminStatusesError && err.detail ? err.detail : t.error,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-labelledby="admin-generate"
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-1 p-4"
    >
      <h2 id="admin-generate" className="text-base font-semibold">
        {t.title}
      </h2>
      <p className="text-sm text-text-muted">{t.hint}</p>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t.kindLabel}
          <select
            className={select}
            value={kind}
            onChange={(e) => setKind(e.target.value as typeof kind)}
          >
            {STATUS_KINDS.map((k) => (
              <option key={k} value={k}>
                {t.kinds[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t.topicLabel}
          <select className={select} value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">{t.topicGeneral}</option>
            {GENERATE_TOPICS.map((s) => (
              <option key={s} value={s}>
                {t.topics[s as keyof typeof t.topics] ?? s}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t.levelLabel}
          <select
            className={select}
            value={level}
            onChange={(e) => setLevel(e.target.value as typeof level)}
          >
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t.countLabel}
          <Input
            type="number"
            min={1}
            max={GENERATE_MAX}
            value={count}
            onChange={(e) =>
              setCount(Math.min(GENERATE_MAX, Math.max(1, Number(e.target.value) || 1)))
            }
          />
        </label>
        <Button type="submit" variant="primary" className="rounded-[10px]" disabled={busy}>
          {!busy && <Plus aria-hidden="true" className="size-4" />}
          {busy ? t.running : t.submit}
        </Button>
      </form>
      {notice && (
        <p role={notice.ok ? 'status' : 'alert'} className="text-sm">
          {notice.text}
        </p>
      )}
    </section>
  );
}
