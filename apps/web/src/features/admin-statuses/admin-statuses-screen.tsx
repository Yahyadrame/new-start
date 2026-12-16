'use client';

import {
  ADMIN_PAGE_SIZE,
  type AdminLogItem,
  type AdminStatusesPage,
  type StatusState,
} from '@newstart/shared';
import {
  Avatar,
  AvatarFallback,
  Button,
  cn,
  Input,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@newstart/ui';
import { Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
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

/** Les boutons d'une ligne selon l'état. « Écarter » permet de refuser un brouillon. */
const ACTIONS: Record<StatusState, { to: StatusState; label: string; ghost?: boolean }[]> = {
  DRAFT: [
    { to: 'ARCHIVED', label: t.discard, ghost: true },
    { to: 'APPROVED', label: t.publish },
  ],
  APPROVED: [{ to: 'ARCHIVED', label: t.archive }],
  ARCHIVED: [{ to: 'APPROVED', label: t.restore }],
};

const card = 'rounded-2xl border border-line bg-surface-1 p-4';

// Onglets et boutons de la maquette : coins de 10 à 12 px, onglet actif sur fond de carte.
const tabClass =
  'whitespace-nowrap rounded-[9px] data-[state=active]:bg-surface-1 data-[state=active]:text-text';
const btn = 'rounded-[10px] px-3.5';

/** Initiales du contact ; « NS » quand l'entrée vaut pour tous. */
const initials = (name: string | null) => (name ?? 'New Start').slice(0, name ? 2 : 1);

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
  const fileInput = useRef<HTMLInputElement>(null);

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
    setPage(1);
  };
  /** Publie d'un coup les brouillons affichés (50 au plus, une page). */
  const publishAll = () =>
    act(async (token) => {
      const ids = data?.items.map((i) => i.id) ?? [];
      const { updated } = await setStatusItemsState(token, ids, 'APPROVED');
      setNotice({ ok: true, text: t.done.replace('{updated}', String(updated)) });
    });
  const search = (e: FormEvent) => {
    e.preventDefault();
    setQ(input.trim());
    setPage(1);
  };
  async function importFile(file: File | undefined) {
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

  const pickFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permet de choisir le même fichier une seconde fois
    void importFile(file);
  };
  const dropFile = (e: DragEvent) => {
    e.preventDefault();
    void importFile(e.dataTransfer.files[0]);
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / ADMIN_PAGE_SIZE)) : 1;
  return (
    <main className="flex w-full flex-col gap-5 px-3.5 pb-12 md:px-6">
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
          <TabsList
            aria-label={t.filtersLabel}
            className="max-w-full overflow-x-auto rounded-xl bg-surface-2"
          >
            {LISTS.map((state) => (
              <TabsTrigger key={state} value={state} className={tabClass}>
                {state === 'DRAFT'
                  ? `${t.tabs[state]} (${data.counts[state] ?? 0})`
                  : t.tabs[state]}
              </TabsTrigger>
            ))}
            <TabsTrigger value="add" className={tabClass}>
              {t.tabs.add}
            </TabsTrigger>
            <TabsTrigger value="log" className={tabClass}>
              {t.tabs.log}
            </TabsTrigger>
          </TabsList>

          <TabsContent value={tab} className="flex flex-col gap-5">
            {tab === 'add' && (
              <div className="grid items-start gap-3.5 lg:grid-cols-2">
                <section aria-labelledby="admin-import" className={cn(card, 'flex flex-col gap-3')}>
                  <h2 id="admin-import" className="text-base font-semibold">
                    {t.import.title}
                  </h2>
                  <div
                    data-testid="drop-zone"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={dropFile}
                    className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-line p-6 text-center text-text-muted"
                  >
                    <Upload aria-hidden="true" className="size-5" />
                    <p>{t.import.drop}</p>
                    <Button
                      className={btn}
                      variant="outline"
                      onClick={() => fileInput.current?.click()}
                    >
                      {t.import.label}
                    </Button>
                    <input
                      ref={fileInput}
                      type="file"
                      accept=".csv,text/csv"
                      aria-label={t.import.label}
                      onChange={pickFile}
                      className="hidden"
                    />
                  </div>
                  <p className="text-sm text-text-muted">{t.import.hint}</p>
                </section>

                <AdminGenerate onDone={() => setReload((n) => n + 1)} />
              </div>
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
              <section aria-labelledby="admin-list" className={card}>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
                  <h2 id="admin-list" className="text-base font-semibold">
                    {t.cards[tab]}
                  </h2>
                  {tab === 'DRAFT' ? (
                    data.items.length > 0 && (
                      <Button className={btn} variant="outline" onClick={publishAll}>
                        {t.publishAll}
                      </Button>
                    )
                  ) : (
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
                      <Button className={btn} type="submit" variant="outline">
                        {t.searchButton}
                      </Button>
                    </form>
                  )}
                </div>
                {data.items.length === 0 && <p className="text-text-muted">{t.empty}</p>}
                <ul>
                  {data.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center gap-3 border-t border-line py-2.5"
                    >
                      <Avatar aria-hidden="true" className="size-9">
                        <AvatarFallback className="bg-accent text-xs uppercase text-on-accent">
                          {initials(item.agentName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-48 flex-1">
                        <p lang="en">« {item.bodyEn} »</p>
                        <p className="text-sm text-text-muted">
                          {[
                            item.agentName ?? t.allContacts,
                            item.level,
                            item.state !== 'DRAFT' &&
                              (item.views === 1
                                ? t.viewsOne
                                : t.views.replace('{n}', String(item.views))),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        <p className="text-sm text-text-muted">{item.bodyFr}</p>
                      </div>
                      <div className="ml-auto flex gap-2">
                        {ACTIONS[item.state].map((a) => (
                          <Button
                            key={a.to}
                            variant={a.ghost ? 'ghost' : 'primary'}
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

                {pages > 1 && (
                  <nav
                    aria-label={t.title}
                    className="flex items-center justify-between gap-3 border-t border-line pt-3"
                  >
                    <Button
                      variant="outline"
                      disabled={page <= 1}
                      onClick={() => setPage(page - 1)}
                    >
                      {t.previous}
                    </Button>
                    <span className="text-sm text-text-muted">
                      {t.page.replace('{page}', String(page)).replace('{pages}', String(pages))}
                    </span>
                    <Button
                      variant="outline"
                      disabled={page >= pages}
                      onClick={() => setPage(page + 1)}
                    >
                      {t.next}
                    </Button>
                  </nav>
                )}
              </section>
            )}
          </TabsContent>
        </Tabs>
      )}
    </main>
  );
}
