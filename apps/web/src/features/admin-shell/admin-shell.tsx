'use client';

import type { TwoFactorStatus } from '@newstart/shared';
import { Button, cn, Sheet, SheetContent, SheetTitle, SheetTrigger, Skeleton } from '@newstart/ui';
import {
  ChartColumn,
  Eye,
  History,
  LayoutDashboard,
  Megaphone,
  Menu,
  Newspaper,
  PanelLeft,
  Plus,
  BookOpen,
  Bot,
  CreditCard,
  Search,
  Settings,
  Users,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { rememberAppVisit } from '../../shared/auth/admin-home';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { applyTheme, storeTheme } from '../../shared/theme';
import { QUICK_ACTIONS } from './actions';
import { AdminBell } from './admin-bell';
import { QuickSearch } from './quick-search';
import { needsTwoFactor, TwoFactorGate } from './two-factor';

const t = fr.adminShell;

type NavItem = { href: string; label: string; Icon: LucideIcon };

/** Les entrées s'ajoutent ici au fil des tickets du sprint 7. */
const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: t.groups.pilot,
    items: [
      { href: '/admin', label: t.nav.home, Icon: LayoutDashboard },
      { href: '/admin/stats', label: t.nav.stats, Icon: ChartColumn },
    ],
  },
  {
    group: t.groups.content,
    items: [
      { href: '/admin/agents', label: t.nav.agents, Icon: Bot },
      { href: '/admin/content', label: t.nav.content, Icon: BookOpen },
      { href: '/admin/statuses', label: t.nav.statuses, Icon: Newspaper },
      { href: '/admin/announcements', label: t.nav.announcements, Icon: Megaphone },
    ],
  },
  {
    group: t.groups.students,
    items: [{ href: '/admin/users', label: t.nav.users, Icon: Users }],
  },
  {
    group: t.groups.manage,
    items: [
      { href: '/admin/revenue', label: t.nav.revenue, Icon: CreditCard },
      { href: '/admin/log', label: t.nav.journal, Icon: History },
      { href: '/admin/settings', label: t.nav.settings, Icon: Settings },
    ],
  },
];

const PAGES = NAV.flatMap(({ items }) => items);

const MENU_KEY = 'ns-admin-menu';

const readMini = () => {
  try {
    return window.localStorage.getItem(MENU_KEY) === 'mini';
  } catch {
    return false;
  }
};

type Access = 'loading' | 'admin' | 'denied';

/** Sans réponse claire, on n'ajoute pas de barrière ici : la vraie garde est celle de l'API. */
async function loadSecurity(token: string): Promise<Partial<TwoFactorStatus>> {
  try {
    const res = await fetch('/api/admin/security', {
      headers: { authorization: `Bearer ${token}` },
    });
    return res.ok ? ((await res.json()) as Partial<TwoFactorStatus>) : {};
  } catch {
    return {};
  }
}

async function loadAccess(token: string): Promise<Access> {
  try {
    const res = await fetch('/api/me', { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) return 'denied';
    const me = (await res.json()) as { role?: string };
    return me.role === 'ADMIN' ? 'admin' : 'denied';
  } catch {
    return 'denied';
  }
}

/** Le nombre de statuts à relire, affiché dans le menu. Sans réponse, pas de pastille. */
async function loadDrafts(token: string): Promise<number> {
  try {
    const res = await fetch('/api/admin/statuses', {
      headers: { authorization: `Bearer ${token}` },
    });
    if (!res.ok) return 0;
    const page = (await res.json()) as { counts?: { DRAFT?: number } };
    return page.counts?.DRAFT ?? 0;
  } catch {
    return 0;
  }
}

const isCurrent = (pathname: string, href: string) =>
  href === '/admin' ? pathname === href : pathname.startsWith(href);

function SideMenu({
  pathname,
  mini,
  drafts,
  onCreate,
  onNavigate,
  onToggle,
}: {
  pathname: string;
  mini: boolean;
  drafts: number;
  onCreate: () => void;
  onNavigate?: () => void;
  onToggle?: () => void;
}) {
  const row = cn(
    'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium',
    mini && 'justify-center px-0',
  );
  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className={cn('flex items-center gap-3', mini && 'justify-center')}>
        {!mini && (
          <>
            <Image src="/logo-icon.svg" alt="" width={38} height={38} loading="eager" />
            <p className="font-display text-lg leading-tight font-semibold">
              {t.brand}
              <span className="block font-sans text-xs text-text-muted">{t.subtitle}</span>
            </p>
          </>
        )}
        {onToggle && (
          <Button
            variant="ghost"
            size="icon"
            className={cn(!mini && 'ml-auto')}
            aria-label={mini ? t.expandMenu : t.collapseMenu}
            title={`${mini ? t.expandMenu : t.collapseMenu} (Ctrl+B)`}
            onClick={onToggle}
          >
            <PanelLeft aria-hidden="true" />
          </Button>
        )}
      </div>
      <Button
        variant="outline"
        className={cn('w-full gap-2 rounded-xl', mini && 'px-0')}
        title={t.create}
        onClick={onCreate}
      >
        <Plus aria-hidden="true" className="size-5" />
        <span className={cn(mini && 'sr-only')}>{t.create}</span>
      </Button>
      <nav
        aria-label={t.navLabel}
        className="min-h-0 flex-1 overflow-y-auto [scrollbar-color:var(--color-line)_var(--color-surface-1)] [scrollbar-width:thin]"
      >
        {NAV.map(({ group, items }) => (
          <div key={group}>
            <p className={cn('px-3 pt-4 pb-1 text-xs text-text-muted', mini && 'sr-only')}>
              {group}
            </p>
            <ul className={cn('flex flex-col gap-1', mini && 'mt-3')}>
              {items.map(({ href, label, Icon }) => {
                const current = isCurrent(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => onNavigate?.()}
                      title={mini ? label : undefined}
                      aria-current={current ? 'page' : undefined}
                      className={cn(row, current ? 'bg-accent text-on-accent' : 'text-text-muted')}
                    >
                      <Icon aria-hidden="true" className="size-5" />
                      <span className={cn(mini && 'sr-only')}>{label}</span>
                      {href === '/admin/statuses' && drafts > 0 && !mini && (
                        <span className="ml-auto rounded-full bg-surface-2 px-2 text-[11px] text-text">
                          {drafts}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <Link
        href="/chats"
        title={t.viewApp}
        className={cn(row, 'border-t border-line text-text-muted')}
      >
        <Eye aria-hidden="true" className="size-5" />
        <span className={cn(mini && 'sr-only')}>{t.viewApp}</span>
      </Link>
      <div className={cn('flex items-center gap-3 px-1', mini && 'justify-center px-0')}>
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-on-accent"
        >
          AD
        </span>
        <p className={cn('text-sm leading-tight font-medium', mini && 'sr-only')}>
          {t.me.name}
          <span className="block text-xs text-text-muted">{t.me.role}</span>
        </p>
      </div>
    </div>
  );
}

function toggleTheme() {
  const forced = document.documentElement.getAttribute('data-theme');
  const dark = forced
    ? forced === 'dark'
    : window.matchMedia('(prefers-color-scheme: dark)').matches;
  const next = dark ? 'light' : 'dark';
  applyTheme(next);
  storeTheme(next, window.localStorage);
}

/**
 * Cadre de la console d'administration : barre latérale réductible sur ordinateur, tiroir sur mobile,
 * pas de barre du bas. La vraie barrière reste l'API (garde admin) ; ici on évite d'afficher la
 * console à un compte qui n'en a pas le droit.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [access, setAccess] = useState<Access>('loading');
  const [open, setOpen] = useState(false);
  // Le serveur n'affiche que le squelette : lire le stockage ici ne gêne pas l'hydratation.
  const [mini, setMini] = useState(() => typeof window !== 'undefined' && readMini());
  const [searching, setSearching] = useState(false);
  const [drafts, setDrafts] = useState(0);
  const [security, setSecurity] = useState<Partial<TwoFactorStatus>>({});
  const [checked, setChecked] = useState(0);
  const title = PAGES.find(({ href }) => isCurrent(pathname, href))?.label ?? t.brand;
  const create = () => {
    setOpen(false);
    setSearching(true);
  };

  const toggleMini = () =>
    setMini((value) => {
      try {
        window.localStorage.setItem(MENU_KEY, value ? 'full' : 'mini');
      } catch {
        // Stockage indisponible : le choix vaut pour cette visite.
      }
      return !value;
    });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!(event.ctrlKey || event.metaKey) || (key !== 'b' && key !== 'k')) return;
      event.preventDefault();
      if (key === 'k') setSearching(true);
      else toggleMini();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      if (!session) return router.replace('/');
      const [next, status] = await Promise.all([
        loadAccess(session.accessToken),
        loadSecurity(session.accessToken),
      ]);
      // Sans cela, « Voir l'application » renverrait aussitôt ici.
      if (next === 'admin') rememberAppVisit(session.user.id);
      if (next !== 'admin') return setAccess(next);
      setSecurity(status);
      setAccess(next);
      if (!needsTwoFactor(status)) setDrafts(await loadDrafts(session.accessToken));
    })();
  }, [router, checked]);

  if (access === 'loading') {
    return (
      <main className="p-6" aria-busy="true">
        <Skeleton className="h-8 w-48" />
      </main>
    );
  }
  if (access === 'denied') {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p role="alert">{t.denied}</p>
        <Button asChild variant="outline">
          <Link href="/">{t.backToApp}</Link>
        </Button>
      </main>
    );
  }

  if (needsTwoFactor(security)) {
    return <TwoFactorGate status={security} onDone={() => setChecked((n) => n + 1)} />;
  }

  return (
    <div className="admin-console min-h-dvh md:flex">
      <aside
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 border-r border-line bg-surface-1 p-3 transition-[width] motion-reduce:transition-none md:block',
          mini ? 'w-[4.5rem]' : 'w-64',
        )}
      >
        <SideMenu
          pathname={pathname}
          mini={mini}
          drafts={drafts}
          onCreate={create}
          onToggle={toggleMini}
        />
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex flex-wrap items-center gap-3 bg-bg px-3.5 py-3.5 md:px-6">
          <Sheet direction="left" open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label={t.openMenu}>
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent
              aria-describedby={undefined}
              className="inset-y-0 right-auto w-72 max-w-[85vw] rounded-none p-3 [&>[aria-hidden]:first-child]:hidden"
            >
              <SheetTitle className="sr-only">{t.navLabel}</SheetTitle>
              <SideMenu
                pathname={pathname}
                mini={false}
                drafts={drafts}
                onCreate={create}
                onNavigate={() => setOpen(false)}
              />
            </SheetContent>
          </Sheet>
          <h1 className="font-display text-[22px] leading-tight font-bold">{title}</h1>
          <Button
            variant="outline"
            className="order-last w-full justify-start gap-2 rounded-xl bg-surface-1 md:order-none md:ml-auto md:w-60"
            onClick={() => setSearching(true)}
          >
            <Search aria-hidden="true" className="size-5" />
            <span className="flex-1 text-left text-text-muted">{t.search.button}</span>
            <kbd className="rounded-full bg-surface-2 px-2 font-sans text-xs">Ctrl K</kbd>
          </Button>
          <div className="ml-auto flex gap-3 md:ml-0">
            <AdminBell />
            <Button
              variant="outline"
              size="icon"
              className="rounded-xl bg-surface-1"
              aria-label={t.theme}
              onClick={toggleTheme}
            >
              <Sun aria-hidden="true" />
            </Button>
          </div>
        </header>
        {children}
      </div>
      <QuickSearch
        open={searching}
        onOpenChange={setSearching}
        entries={[...QUICK_ACTIONS, ...PAGES]}
      />
    </div>
  );
}
