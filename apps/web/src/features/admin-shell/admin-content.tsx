'use client';

import type {
  AdminContentPage,
  AdminEpisodeItem,
  AdminExpressionItem,
  AdminWordItem,
} from '@newstart/shared';
import { Button, Input, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@newstart/ui';
import { Search } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { AdminSurprises } from './admin-surprises';
import { getAdmin } from './stats-api';

const t = fr.adminShell.content;
const card = 'rounded-2xl border border-line bg-surface-1 p-4';
const tab =
  'whitespace-nowrap rounded-[9px] data-[state=active]:bg-surface-1 data-[state=active]:text-text';

type Column<T> = { label: string; cell: (row: T) => string };

/** Une liste du noyau avec recherche et « Voir plus » : les mots et les expressions s'en servent. */
function CoreList<T extends { id: number }>({
  path,
  label,
  columns,
}: {
  path: 'words' | 'expressions';
  label: string;
  columns: Column<T>[];
}) {
  const [rows, setRows] = useState<T[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  const load = useCallback(
    (q: string, cursor: number | null) => {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (cursor !== null) params.set('cursor', String(cursor));
      setState('loading');
      getAdmin<AdminContentPage<T>>(`content/${path}?${params}`).then(
        (page) => {
          setRows((before) => (cursor === null ? page.items : [...before, ...page.items]));
          setNext(page.nextCursor);
          setTotal(page.total);
          setState('ready');
        },
        () => setState('error'),
      );
    },
    [path],
  );
  useEffect(() => load(query, null), [load, query]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setQuery(search.trim());
  };

  return (
    <section className={card} aria-busy={state === 'loading'}>
      <form onSubmit={submit} role="search" className="mb-3 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`search-${path}`}>
          {label}
        </label>
        <Input
          id={`search-${path}`}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t.searchPlaceholder}
          className="max-w-xs"
        />
        <Button type="submit" variant="outline" className="gap-2">
          <Search aria-hidden="true" className="size-5" />
          {t.search}
        </Button>
        {total !== null && (
          <p className="text-sm text-text-muted">
            {t.count.replace('{n}', total.toLocaleString('fr-FR'))}
          </p>
        )}
      </form>
      {state === 'error' && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>{t.error}</p>
          <Button variant="outline" onClick={() => load(query, null)}>
            {fr.adminShell.home.retry}
          </Button>
        </div>
      )}
      {state === 'loading' && !rows.length && <Skeleton className="h-40" />}
      {state === 'ready' && !rows.length && <p className="text-text-muted">{t.none}</p>}
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{label}</caption>
            <thead className="text-text-muted">
              <tr>
                {columns.map((column) => (
                  <th key={column.label} className="py-2 pr-3 font-medium whitespace-nowrap">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-line">
                  {columns.map((column) => (
                    <td key={column.label} className="py-2 pr-3">
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {next !== null && (
        <Button variant="outline" className="mt-3" onClick={() => load(query, next)}>
          {fr.adminShell.journal.more}
        </Button>
      )}
    </section>
  );
}

const wordColumns: Column<AdminWordItem>[] = [
  { label: t.word, cell: (r) => r.text },
  { label: t.translation, cell: (r) => r.translation },
  { label: t.stress, cell: (r) => r.stress ?? '–' },
  { label: t.week, cell: (r) => String(r.week) },
];
const expressionColumns: Column<AdminExpressionItem>[] = [
  { label: t.expression, cell: (r) => r.text },
  { label: t.meaning, cell: (r) => r.meaningFr },
  { label: t.situation, cell: (r) => r.situation },
  { label: t.register, cell: (r) => r.register },
  { label: t.week, cell: (r) => String(r.week) },
];

function Episodes() {
  const [episodes, setEpisodes] = useState<AdminEpisodeItem[] | 'error' | null>(null);
  useEffect(() => {
    getAdmin<AdminEpisodeItem[]>('content/episodes').then(setEpisodes, () => setEpisodes('error'));
  }, []);
  if (episodes === null) return <Skeleton className="h-40" />;
  if (episodes === 'error')
    return (
      <p role="alert" className={card}>
        {t.error}
      </p>
    );
  return (
    <section className={card}>
      <ul className="divide-y divide-line">
        {episodes.map((episode) => (
          <li key={episode.id} className="py-3">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="font-medium">{episode.title}</span>
              <span className="text-text-muted">
                {t.finished
                  .replace('{n}', episode.completed.toLocaleString('fr-FR'))
                  .replace('{rate}', String(Math.round(episode.rate * 100)))}
              </span>
            </div>
            <div
              role="img"
              aria-label={`${episode.title} : ${Math.round(episode.rate * 100)} %`}
              className="mt-2 h-2 rounded-full bg-surface-2"
            >
              <div
                className="h-2 rounded-full bg-accent"
                style={{ width: `${Math.round(episode.rate * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Les mots, les expressions et la série : consultés ici, modifiés dans le dépôt. Les expressions du jour se gèrent ici. */
export function AdminContent() {
  return (
    <main className="p-3.5 md:px-6">
      <Tabs defaultValue="episodes">
        <TabsList
          aria-label={t.tabsLabel}
          className="max-w-full overflow-x-auto rounded-xl bg-surface-2"
        >
          <TabsTrigger value="episodes" className={tab}>
            {t.episodes}
          </TabsTrigger>
          <TabsTrigger value="words" className={tab}>
            {t.words}
          </TabsTrigger>
          <TabsTrigger value="expressions" className={tab}>
            {t.expressions}
          </TabsTrigger>
          <TabsTrigger value="surprises" className={tab}>
            {t.surprises.title}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="episodes">
          <Episodes />
        </TabsContent>
        <TabsContent value="words">
          <CoreList path="words" label={t.words} columns={wordColumns} />
        </TabsContent>
        <TabsContent value="expressions">
          <CoreList path="expressions" label={t.expressions} columns={expressionColumns} />
        </TabsContent>
        <TabsContent value="surprises">
          <AdminSurprises />
        </TabsContent>
      </Tabs>
    </main>
  );
}
