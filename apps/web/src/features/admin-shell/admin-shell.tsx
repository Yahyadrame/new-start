'use client';

import { Button, cn, Skeleton } from '@newstart/ui';
import { Eye, LayoutDashboard, Menu, Newspaper, X, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { rememberAppVisit } from '../../shared/auth/admin-home';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';

const t = fr.adminShell;

type NavItem = { href: string; label: string; Icon: LucideIcon };

/** Les entrées s'ajoutent ici au fil des tickets du sprint 7. */
const NAV: NavItem[] = [
  { href: '/admin', label: t.nav.home, Icon: LayoutDashboard },
  { href: '/admin/statuses', label: t.nav.statuses, Icon: Newspaper },
];

type Access = 'loading' | 'admin' | 'denied';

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

const isCurrent = (pathname: string, href: string) =>
  href === '/admin' ? pathname === href : pathname.startsWith(href);

function Nav({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <nav aria-label={t.navLabel}>
      <ul className="flex flex-col gap-1">
        {NAV.map(({ href, label, Icon }) => {
          const current = isCurrent(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium',
                  current ? 'bg-accent text-on-accent' : 'text-text-muted',
                )}
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Cadre de la console d'administration : barre latérale sur ordinateur, menu repliable sur mobile,
 * pas de barre du bas. La vraie barrière reste l'API (garde admin) ; ici on évite d'afficher la
 * console à un compte qui n'en a pas le droit.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [access, setAccess] = useState<Access>('loading');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      if (!session) return router.replace('/');
      const next = await loadAccess(session.accessToken);
      // Sans cela, « Voir l'application » renverrait aussitôt ici.
      if (next === 'admin') rememberAppVisit(session.user.id);
      setAccess(next);
    })();
  }, [router]);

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

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_1fr]">
      <header className="flex items-center justify-between border-b border-line p-3 md:hidden">
        <span className="font-display text-lg font-semibold">{t.title}</span>
        <Button
          variant="ghost"
          size="icon"
          aria-expanded={open}
          aria-controls="admin-menu"
          aria-label={open ? t.closeMenu : t.openMenu}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </Button>
      </header>
      <aside
        id="admin-menu"
        className={cn(
          'border-b border-line p-3 md:block md:min-h-dvh md:border-r md:border-b-0 md:p-4',
          open ? 'block' : 'hidden',
        )}
      >
        <p className="mb-4 hidden font-display text-lg font-semibold md:block">{t.title}</p>
        <Nav pathname={pathname} onNavigate={() => setOpen(false)} />
        <Link
          href="/chats"
          className="mt-4 flex min-h-11 items-center gap-3 px-3 text-sm text-text-muted"
        >
          <Eye aria-hidden="true" className="size-5" />
          {t.viewApp}
        </Link>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
