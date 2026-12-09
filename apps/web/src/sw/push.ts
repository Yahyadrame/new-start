/** Ce que les gestionnaires lisent du worker ; en test, un faux objet suffit. */
export interface PushScope {
  addEventListener(type: string, listener: (event: never) => void): void;
  registration: { showNotification(title: string, options: object): Promise<void> };
  clients: {
    matchAll(
      options: object,
    ): Promise<{ navigate(url: string): Promise<{ focus(): unknown } | null>; focus(): unknown }[]>;
    openWindow(url: string): Promise<unknown>;
  };
}

interface WorkerEvent {
  waitUntil(promise: Promise<unknown>): void;
}
interface PushEvent extends WorkerEvent {
  data?: { json(): unknown };
}
interface ClickEvent extends WorkerEvent {
  notification: { close(): void; data?: { url?: unknown } };
}

/** N'accepte qu'un chemin du site : jamais une adresse externe ni `//hôte`. */
export function safePath(url: unknown): string {
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//') ? url : '/';
}

/** Notifications push (NS-611). Le payload vient de l'API : { title, body, url? }. */
export function registerPush(scope: PushScope): void {
  scope.addEventListener('push', ((event: PushEvent) => {
    let payload: { title?: unknown; body?: unknown; url?: unknown } | undefined;
    try {
      payload = event.data?.json() as typeof payload;
    } catch {
      return;
    }
    if (!payload || typeof payload.title !== 'string') return;
    event.waitUntil(
      scope.registration.showNotification(payload.title, {
        body: typeof payload.body === 'string' ? payload.body : undefined,
        data: { url: safePath(payload.url) },
      }),
    );
  }) as (event: never) => void);

  scope.addEventListener('notificationclick', ((event: ClickEvent) => {
    event.notification.close();
    const url = safePath(event.notification.data?.url);
    event.waitUntil(
      scope.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
        const open = windows[0];
        if (!open) return scope.clients.openWindow(url);
        return open.navigate(url).then((client) => (client ?? open).focus());
      }),
    );
  }) as (event: never) => void);
}
