'use client';

import type { SurpriseInput, SurpriseItem } from '@newstart/shared';
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, Input } from '@newstart/ui';
import { Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import {
  createSurprise,
  deleteSurprise,
  fetchSurprises,
  updateSurprise,
} from './admin-surprises-api';

const t = fr.adminShell.content.surprises;
const btn = 'rounded-[10px] px-3.5';
const FIELDS = [
  ['expression', 80],
  ['meaningFr', 160],
  ['example', 200],
  ['exampleFr', 200],
] as const;
const EMPTY: SurpriseInput = { expression: '', meaningFr: '', example: '', exampleFr: '' };

function SurpriseForm({
  item,
  onSave,
  onRemove,
}: {
  item?: SurpriseItem | undefined;
  onSave: (input: SurpriseInput) => void;
  onRemove: () => void;
}) {
  const [values, setValues] = useState<SurpriseInput>(() => ({
    expression: item?.expression ?? EMPTY.expression,
    meaningFr: item?.meaningFr ?? EMPTY.meaningFr,
    example: item?.example ?? EMPTY.example,
    exampleFr: item?.exampleFr ?? EMPTY.exampleFr,
  }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave(values);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {FIELDS.map(([name, max]) => (
        <label key={name} className="flex flex-col gap-1 text-sm font-medium">
          {t.fields[name]}
          <Input
            value={values[name]}
            maxLength={max}
            required
            pattern=".*\S.*"
            onChange={(e) => setValues({ ...values, [name]: e.target.value })}
          />
        </label>
      ))}
      <div className="flex flex-wrap justify-end gap-2">
        {item && (
          <Button variant="ghost" className={`${btn} mr-auto`} onClick={onRemove}>
            {t.remove}
          </Button>
        )}
        <Button type="submit" variant="primary" className={btn}>
          {item ? t.save : t.add}
        </Button>
      </div>
    </form>
  );
}

/** Les expressions du jour (NS-809) : liste, ajout, modification et suppression. */
export function AdminSurprises() {
  const [items, setItems] = useState<SurpriseItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // null : fenêtre fermée ; 'new' : nouvelle expression.
  const [editing, setEditing] = useState<SurpriseItem | 'new' | null>(null);

  const withToken = async (run: (token: string) => Promise<void>, message: string) => {
    const session = await ensureSession();
    if (!session) return;
    try {
      setError(null);
      await run(session.accessToken);
    } catch {
      setError(message);
    }
  };
  const load = async (token: string) => setItems(await fetchSurprises(token));

  useEffect(() => {
    void withToken(load, t.loadError);
  }, []);

  /** En cas d'échec, la fenêtre reste ouverte avec la saisie. */
  const change = (run: (token: string) => Promise<unknown>) =>
    void withToken(async (token) => {
      await run(token);
      setEditing(null);
      await load(token);
    }, t.saveError);

  const open = (next: SurpriseItem | 'new') => {
    setError(null);
    setEditing(next);
  };
  const item = editing === 'new' ? undefined : (editing ?? undefined);

  return (
    <section aria-label={t.title} className="rounded-2xl border border-line bg-surface-1 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <p className="text-sm text-text-muted">
          {items && t.count.replace('{n}', String(items.length))}
        </p>
        <Button variant="primary" className={btn} onClick={() => open('new')}>
          <Plus aria-hidden="true" className="size-4" />
          {t.create}
        </Button>
      </div>
      {error && !editing && <p role="alert">{error}</p>}
      {items?.length === 0 && <p className="text-text-muted">{t.empty}</p>}
      <ul>
        {items?.map((s) => (
          <li key={s.id} className="flex items-center gap-3 border-t border-line py-2.5">
            <div className="min-w-0 flex-1">
              <p lang="en">{s.expression}</p>
              <p className="text-sm text-text-muted">{s.meaningFr}</p>
            </div>
            <Button
              variant="outline"
              className={btn}
              aria-label={t.editFor.replace('{title}', s.expression)}
              onClick={() => open(s)}
            >
              {t.edit}
            </Button>
          </li>
        ))}
      </ul>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogTitle className="pr-10 text-base font-semibold">
            {item ? t.editTitle : t.create}
          </DialogTitle>
          <DialogDescription className="mb-3 text-sm text-text-muted">{t.hint}</DialogDescription>
          {error && <p role="alert">{error}</p>}
          <SurpriseForm
            item={item}
            onSave={(input) =>
              change((token) =>
                item ? updateSurprise(token, item.id, input) : createSurprise(token, input),
              )
            }
            onRemove={() => item && change((token) => deleteSurprise(token, item.id))}
          />
        </DialogContent>
      </Dialog>
    </section>
  );
}
