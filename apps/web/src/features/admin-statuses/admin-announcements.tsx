'use client';

import {
  ANNOUNCEMENT_CHANNELS,
  type AdminAnnouncementItem,
  type AnnouncementChannel,
  type AnnouncementInput,
  type AnnouncementItem,
} from '@newstart/shared';
import {
  Avatar,
  AvatarFallback,
  Button,
  cn,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@newstart/ui';
import { Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAdminAnnouncements,
  updateAnnouncement,
} from './admin-announcements-api';

const t = fr.adminStatuses.announcements;

const STATES = ['live', 'planned', 'over'] as const;
type State = (typeof STATES)[number];

const stateOf = (a: AdminAnnouncementItem, now: number): State => {
  if (a.endsAt && Date.parse(a.endsAt) <= now) return 'over';
  return Date.parse(a.startsAt) > now ? 'planned' : 'live';
};

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

const period = (a: AdminAnnouncementItem, state: State) => {
  if (state === 'planned') return t.from.replace('{date}', day(a.startsAt));
  if (!a.endsAt) return t.noEnd;
  return (state === 'over' ? t.endedOn : t.until).replace('{date}', day(a.endsAt));
};

/** ISO vers la valeur d'un champ datetime-local (heure de l'appareil) et retour. */
const toLocal = (iso: string | null) => {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const toIso = (local: string) => (local ? new Date(local).toISOString() : null);

const tabClass =
  'whitespace-nowrap rounded-[9px] data-[state=active]:bg-surface-1 data-[state=active]:text-text';
const btn = 'rounded-[10px] px-3.5';

/** Ce que verront les élèves, pour chaque canal choisi. */
function Preview({
  title,
  body,
  channels,
  button,
}: {
  title: string;
  body: string;
  channels: AnnouncementChannel[];
  button: string | null;
}) {
  if (!channels.length) return <p className="text-sm text-text-muted">{t.noChannel}</p>;
  const shownTitle = title || t.previewTitle;
  const shownBody = body || t.previewBody;
  return (
    <section
      aria-label={t.previewLabel}
      className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-3"
    >
      <h3 className="text-sm font-medium">{t.previewLabel}</h3>
      {channels.map((channel) => (
        <div key={channel} className="rounded-xl border border-line bg-surface-1 p-3 text-sm">
          <p className="mb-1 text-xs text-text-muted">{t.channels[channel].label}</p>
          <p className="font-medium">{shownTitle}</p>
          {channel !== 'notification' && <p className="text-text-muted">{shownBody}</p>}
          {channel === 'banner' && button && (
            <span className="mt-2 inline-block rounded-full bg-accent px-3 py-1 text-xs text-on-accent">
              {button}
            </span>
          )}
        </div>
      ))}
    </section>
  );
}

/** Le formulaire d'une annonce : nouvelle quand `item` est absent. */
function AnnouncementForm({
  item,
  onSave,
  onRemove,
}: {
  item?: AnnouncementItem | undefined;
  onSave: (input: AnnouncementInput) => void;
  onRemove: () => void;
}) {
  const [title, setTitle] = useState(item?.title ?? '');
  const [body, setBody] = useState(item?.body ?? '');
  const [startsAt, setStartsAt] = useState(toLocal(item?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(toLocal(item?.endsAt ?? null));
  const [channels, setChannels] = useState<AnnouncementChannel[]>(item?.channels ?? ['status']);
  const [buttonLabel, setButtonLabel] = useState(item?.button?.label ?? '');
  const [buttonPath, setButtonPath] = useState(item?.button?.path ?? '');
  const hasButton = buttonLabel.trim() !== '' && buttonPath.trim() !== '';
  const halfButton = !hasButton && (buttonLabel.trim() !== '' || buttonPath.trim() !== '');

  const toggle = (channel: AnnouncementChannel) =>
    setChannels((now) =>
      now.includes(channel) ? now.filter((c) => c !== channel) : [...now, channel],
    );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      title,
      body,
      startsAt: toIso(startsAt),
      endsAt: toIso(endsAt),
      channels,
      button: hasButton ? { label: buttonLabel.trim(), path: buttonPath.trim() } : null,
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium">
        {t.titleLabel}
        <Input value={title} maxLength={80} required onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        {t.bodyLabel}
        <textarea
          value={body}
          maxLength={280}
          required
          rows={3}
          onChange={(e) => setBody(e.target.value)}
          className="min-h-11 w-full rounded-3xl border border-line bg-surface-1 px-4 py-3 text-base text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        {t.startsLabel}
        <Input
          type="datetime-local"
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        {t.endsLabel}
        <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
      </label>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-sm font-medium">{t.channelsLabel}</legend>
        {ANNOUNCEMENT_CHANNELS.map((channel) => (
          <label key={channel} className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5 accent-[var(--color-accent)]"
              checked={channels.includes(channel)}
              onChange={() => toggle(channel)}
            />
            <span>
              {t.channels[channel].label}
              <span className="block text-text-muted">{t.channels[channel].hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t.buttonLabel}
          <Input
            value={buttonLabel}
            maxLength={24}
            onChange={(e) => setButtonLabel(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t.buttonPath}
          <Input
            value={buttonPath}
            maxLength={120}
            placeholder="/games"
            pattern="/(?!/)[\w\-/?=&#.]*"
            onChange={(e) => setButtonPath(e.target.value)}
          />
        </label>
      </div>
      {halfButton && (
        <p role="status" className="text-sm text-text-muted">
          {t.buttonBoth}
        </p>
      )}
      <Preview
        title={title}
        body={body}
        channels={channels}
        button={hasButton ? buttonLabel.trim() : null}
      />
      <div className="flex flex-wrap justify-end gap-2">
        {item && (
          <Button
            variant="ghost"
            className={cn(btn, 'mr-auto')}
            aria-label={t.removeFor.replace('{title}', item.title)}
            onClick={onRemove}
          >
            {t.remove}
          </Button>
        )}
        <Button
          type="submit"
          variant="primary"
          className={btn}
          disabled={channels.length === 0 || halfButton}
        >
          {item ? t.save : t.publish}
        </Button>
      </div>
    </form>
  );
}

/** Les annonces de l'équipe, en onglets selon leur état ; création et modification en fenêtre. */
export function AdminAnnouncements() {
  const [items, setItems] = useState<AdminAnnouncementItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<State>('live');
  // null : fenêtre fermée ; 'new' : nouvelle annonce.
  const [editing, setEditing] = useState<AnnouncementItem | 'new' | null>(null);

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
  const load = (token: string) => fetchAdminAnnouncements(token).then(setItems);

  useEffect(() => {
    void withToken(load, t.loadError);
  }, []);

  /** Enregistre ou supprime, ferme la fenêtre et recharge. En cas d'échec, la saisie reste. */
  const change = (run: (token: string) => Promise<unknown>) =>
    void withToken(async (token) => {
      await run(token);
      setEditing(null);
      await load(token);
    }, t.saveError);

  const open = (next: AnnouncementItem | 'new') => {
    setError(null);
    setEditing(next);
  };
  const item = editing === 'new' ? undefined : (editing ?? undefined);
  const now = Date.now();
  const shown = items?.filter((a) => stateOf(a, now) === tab);

  return (
    <main className="flex w-full flex-col gap-5 px-3.5 pb-12 md:px-6">
      {error && !editing && <p role="alert">{error}</p>}
      <Tabs value={tab} onValueChange={(v) => setTab(v as State)}>
        <TabsList
          aria-label={t.tabsLabel}
          className="max-w-full overflow-x-auto rounded-xl bg-surface-2"
        >
          {STATES.map((state) => (
            <TabsTrigger key={state} value={state} className={tabClass}>
              {t.tabs[state]}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={tab}>
          <section
            aria-labelledby="admin-announcements"
            className="rounded-2xl border border-line bg-surface-1 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
              <h2 id="admin-announcements" className="text-base font-semibold">
                {t.tabs[tab]}
              </h2>
              <Button variant="primary" className={btn} onClick={() => open('new')}>
                <Plus aria-hidden="true" className="size-4" />
                {t.create}
              </Button>
            </div>
            {shown?.length === 0 && <p className="text-text-muted">{t.empty[tab]}</p>}
            <ul>
              {shown?.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center gap-3 border-t border-line py-2.5"
                >
                  <Avatar aria-hidden="true" className="size-9">
                    <AvatarFallback className="bg-accent text-xs text-on-accent">NS</AvatarFallback>
                  </Avatar>
                  <div className="min-w-48 flex-1">
                    <p>{a.title}</p>
                    <p className="text-sm text-text-muted">
                      {period(a, tab)} · {a.channels.map((c) => t.channels[c].label).join(', ')} ·{' '}
                      {a.views === 1 ? t.viewOne : t.views.replace('{n}', String(a.views))}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-xs',
                      tab === 'live' ? 'bg-accent text-on-accent' : 'bg-surface-2',
                    )}
                  >
                    {t.chips[tab]}
                  </span>
                  <Button
                    variant="outline"
                    className={btn}
                    aria-label={t.editFor.replace('{title}', a.title)}
                    onClick={() => open(a)}
                  >
                    {t.edit}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        </TabsContent>
      </Tabs>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogTitle className="pr-10 text-base font-semibold">
            {item ? t.editTitle : t.create}
          </DialogTitle>
          <DialogDescription className="mb-3 text-sm text-text-muted">{t.hint}</DialogDescription>
          {error && <p role="alert">{error}</p>}
          <AnnouncementForm
            item={item}
            onSave={(input) =>
              change((token) =>
                item ? updateAnnouncement(token, item.id, input) : createAnnouncement(token, input),
              )
            }
            onRemove={() => item && change((token) => deleteAnnouncement(token, item.id))}
          />
        </DialogContent>
      </Dialog>
    </main>
  );
}
