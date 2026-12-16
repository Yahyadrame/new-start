'use client';

import {
  ADMIN_PAGE_SIZE,
  type AdminLogItem,
  type AdminStatusesPage,
  type StatusState,
} from '@newstart/shared';
import {
  Badge,
  Button,
  cn,
  Input,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@newstart/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { AdminGenerate } from './admin-generate';
import {
  AdminStatusesError,
  fetchAdminLog,
  fetchAdminStatuses,
  importStatuses,
  setStatusItemState,
  setStatusItemsState,
} from './admin-statuses-api';

const t = fr.adminStatuses;

/** Un onglet par état de la banque, dans l'ordre du travail à faire, puis l'ajout et le journal. */
const LISTS = ['DRAFT', 'APPROVED', 'ARCHIVED'] as const satisfies readonly StatusState[];
type Tab = StatusState | 'add' | 'log';

/** Les changements d'état proposés selon l'état actuel. */
const ACTIONS: Record<StatusState, { to: StatusState; label: string }[]> = {
  APPROVED: [
    { to: 'ARCHIVED', label: t.archive },
    { to: 'DRAFT', label: t.toDraft },
  ],
  DRAFT: [
    { to: 'APPROVED', label: t.approve },
    { to: 'ARCHIVED', label: t.archive },
  ],
  ARCHIVED: [{ to: 'APPROVED', label: t.approve }],
};

const when = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

type Notice = { ok: boolean; text: string };

/** Gestion de la banque de statuts, en onglets : listes par état, ajout, journal. Réservée à l'équipe. */
export function AdminStatusesScreen() {
  const router = useRouter();
  // Les raccourcis de la console arrivent avec « ?tab=add ».
  const [tab, setTab] = useState<Tab>(() =>
    typeof window !== 'undefined' && window.location.search === '?tab=add' ? 'add' : 'DRAFT',
  );
  const [filter, setFilter] = useState<StatusState>('DRAFT');
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState<AdminStatusesPage | null>(null);
  const [log, setLog] = useState<AdminLogItem[] | null>(null);
  const [error, setError] = useState<'forbidden' | 'load' | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      if (!session) return router.replace('/');
      try {
        const [list, entries] = await Promise.all([
          fetchAdminStatuses(session.accessToken, { state: filter, q, page }),
          fetchAdminLog(session.accessToken),
        ]);
        setData(list);
        setLog(entries);
        setError(null);
      } catch (e) {
        setError(e instanceof AdminStatusesError && e.status === 403 ? 'forbidden' : 'load');
      }
    })();
  }, [router, filter, q, page, reload]);

  /** Lance une action avec le jeton, puis recharge la liste et le journal. */
  async function act(run: (token: string) => Promise<unknown>) {
    setNotice(null);
    const session = await ensureSession();
    if (!session) return router.replace('/');
    try {
      await run(session.accessToken);
      setSelected(new Set());
      setReload((n) => n + 1);
    } catch (e) {
      setNotice({
        ok: false,
        text: e instanceof AdminStatusesError && e.detail ? e.detail : t.saveError,
      });
    }
  }

  const changeTab = (next: string) => {
    setTab(next as Tab);
    setNotice(null);
    // « Ajouter » et « Journal » gardent la dernière liste chargée.
    if (next === 'add' || next === 'log') return;
    setFilter(next as StatusState);
    goTo(1);
  };
  /** Changer de page ou de filtre vide la sélection : on ne valide jamais des entrées qu'on ne voit plus. */
  const goTo = (next: number) => {
    setPage(next);
    setSelected(new Set());
  };
  const toggle = (id: string) =>
    setSelected((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const allIds = data?.items.map((i) => i.id) ?? [];
  const allSelected = allIds.length > 0 && allIds.every((id) => selected.has(id));
  const batch = (state: StatusState) =>
    act(async (token) => {
      const { updated } = await setStatusItemsState(token, [...selected], state);
      setNotice({ ok: true, text: t.batch.done.replace('{updated}', String(updated)) });
    });
  const search = (e: FormEvent) => {
    e.preventDefault();
    setQ(input.trim());
    goTo(1);
  };
  async function pickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // permet de choisir le même fichier une seconde fois
    if (!file) return;
    const csv = await file.text();
    setNotice(null);
    const session = await ensureSession();
    if (!session) return router.replace('/');
    try {
      const { read, added } = await importStatuses(session.accessToken, csv);
      setNotice({
        ok: true,
        text: t.import.done.replace('{added}', String(added)).replace('{read}', String(read)),
      });
      setReload((n) => n + 1);
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof AdminStatusesError && err.detail ? err.detail : t.import.error,
      });
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / ADMIN_PAGE_SIZE)) : 1;
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-3.5 pb-12 md:px-6">
      {notice && (
        <p
          role={notice.ok ? 'status' : 'alert'}
          className={cn('text-sm', !notice.ok && 'font-medium')}
        >
          {notice.text}
        </p>
      )}

      {error === 'forbidden' && <p role="alert">{t.forbidden}</p>}
      {error === 'load' && <p role="alert">{t.error}</p>}
      {!error && !data && <Skeleton className="h-40 w-full rounded-3xl" />}

      {data && (
        <Tabs value={tab} onValueChange={changeTab}>
          <TabsList aria-label={t.filtersLabel} className="max-w-full overflow-x-auto">
            {LISTS.map((state) => (
              <TabsTrigger key={state} value={state} className="whitespace-nowrap">
                {`${t.tabs[state]} (${data.counts[state] ?? 0})`}
              </TabsTrigger>
            ))}
            <TabsTrigger value="add">{t.tabs.add}</TabsTrigger>
            <TabsTrigger value="log">{t.tabs.log}</TabsTrigger>
          </TabsList>

          <TabsContent value={tab} className="flex flex-col gap-5">
            {tab === 'add' && (
              <>
                <section
                  aria-labelledby="admin-import"
                  className="flex flex-col gap-2 rounded-3xl border border-line bg-surface-1 p-4"
                >
                  <h2 id="admin-import" className="text-base font-semibold">
                    {t.import.title}
                  </h2>
                  <p className="text-sm text-text-muted">{t.import.hint}</p>
                  <label className="flex flex-col gap-1.5 text-sm font-medium">
                    {t.import.label}
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={pickFile}
                      className="text-sm"
                    />
                  </label>
                </section>

                <AdminGenerate onDone={() => setReload((n) => n + 1)} />
              </>
            )}
            {tab === 'log' && (
              <section aria-labelledby="admin-log" className="flex flex-col gap-2">
                <h2 id="admin-log" className="text-base font-semibold">
                  {t.log.title}
                </h2>
                {log?.length === 0 && <p className="text-sm text-text-muted">{t.log.empty}</p>}
                <ol className="flex flex-col gap-2">
                  {log?.map((l) => (
                    <li key={l.id} className="rounded-2xl bg-surface-1 p-3 text-sm">
                      <p className="font-medium">
                        {t.log[l.action]} · {l.admin ?? t.log.unknown}
                      </p>
                      <p className="text-text-muted">{l.detail}</p>
                      <time dateTime={l.createdAt} className="text-xs text-text-muted">
                        {when(l.createdAt)}
                      </time>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {tab !== 'add' && tab !== 'log' && (
              <>
                <form role="search" onSubmit={search} className="flex gap-2">
                  <label className="sr-only" htmlFor="admin-search">
                    {t.searchLabel}
                  </label>
                  <Input
                    id="admin-search"
                    type="search"
                    value={input}
                    placeholder={t.searchPlaceholder}
                    onChange={(e) => setInput(e.target.value)}
                  />
                  <Button type="submit" variant="secondary">
                    {t.searchButton}
                  </Button>
                </form>

                <p className="text-sm text-text-muted">
                  {data.total === 1 ? t.totalOne : t.total.replace('{total}', String(data.total))}
                </p>
                {data.items.length === 0 && <p className="text-text-muted">{t.empty}</p>}
                {data.items.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
                      <input
                        type="checkbox"
                        className="size-5"
                        checked={allSelected}
                        onChange={() => setSelected(allSelected ? new Set() : new Set(allIds))}
                      />
                      {t.batch.selectAll}
                    </label>
                    {selected.size > 0 && (
                      <>
                        <span className="text-sm text-text-muted">
                          {selected.size === 1
                            ? t.batch.countOne
                            : t.batch.count.replace('{n}', String(selected.size))}
                        </span>
                        <Button variant="primary" onClick={() => batch('APPROVED')}>
                          {t.batch.approve}
                        </Button>
                        <Button variant="outline" onClick={() => batch('ARCHIVED')}>
                          {t.batch.archive}
                        </Button>
                      </>
                    )}
                  </div>
                )}
                <ul className="flex flex-col gap-3">
                  {data.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col gap-2 rounded-3xl border border-line p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                        <label className="-m-3 grid size-11 place-items-center">
                          <input
                            type="checkbox"
                            className="size-5"
                            aria-label={t.batch.select.replace('{body}', item.bodyEn)}
                            checked={selected.has(item.id)}
                            onChange={() => toggle(item.id)}
                          />
                        </label>
                        <Badge variant="neutral">{item.kind}</Badge>
                        <span>{t.states[item.state]}</span>
                        <span>· {item.source}</span>
                        {[item.level, item.topicSlug, item.agentSlug].filter(Boolean).map((v) => (
                          <span key={v}>· {v}</span>
                        ))}
                      </div>
                      <p className="font-semibold">{item.headline}</p>
                      <p lang="en">{item.bodyEn}</p>
                      <p className="text-text-muted">{item.bodyFr}</p>
                      <div className="flex flex-wrap gap-2">
                        {ACTIONS[item.state].map((a) => (
                          <Button
                            key={a.to}
                            variant="outline"
                            aria-label={t.actionFor
                              .replace('{action}', a.label)
                              .replace('{headline}', item.bodyEn)}
                            onClick={() =>
                              act(async (token) => setStatusItemState(token, item.id, a.to))
                            }
                          >
                            {a.label}
                          </Button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>

                <nav aria-label={t.title} className="flex items-center justify-between gap-3">
                  <Button variant="outline" disabled={page <= 1} onClick={() => goTo(page - 1)}>
                    {t.previous}
                  </Button>
                  <span className="text-sm text-text-muted">
                    {t.page.replace('{page}', String(page)).replace('{pages}', String(pages))}
                  </span>
                  <Button variant="outline" disabled={page >= pages} onClick={() => goTo(page + 1)}>
                    {t.next}
                  </Button>
                </nav>
              </>
            )}
          </TabsContent>
        </Tabs>
      )}
    </main>
  );
}
