'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import styles from './maintenance.module.css';

const EVERY_MS = 30_000;
const t = fr.maintenance;
/** Accueil, inscription, connexion, pages légales et console restent accessibles pendant la maintenance. */
const OPEN = ['/admin', '/login', '/signup', '/terms', '/privacy'];

/** Pendant la pause, les élèves voient une page d'attente ; une réponse illisible laisse passer. */
export function MaintenanceGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const [paused, setPaused] = useState(false);

  const open = pathname === '/' || OPEN.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const blocked = paused && !open;

  // Un administrateur connecté repart vers sa console : c'est de là qu'il coupe la maintenance.
  useEffect(() => {
    if (!blocked) return;
    void ensureSession().then(async (session) => {
      if (!session) return;
      const role = await fetch('/api/me', {
        headers: { authorization: `Bearer ${session.accessToken}` },
      }).then(
        async (r) => (r.ok ? ((await r.json()) as { role?: string }).role : undefined),
        () => undefined,
      );
      if (role === 'ADMIN') router.replace('/admin');
    });
  }, [blocked, router]);

  useEffect(() => {
    let stopped = false;
    const check = async () => {
      const on = await fetch('/api/maintenance').then(
        async (r) => (r.ok ? ((await r.json()) as { enabled: boolean }).enabled : false),
        () => false,
      );
      if (!stopped) setPaused(on);
    };
    void check();
    const timer = setInterval(check, EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  if (!blocked) return <>{children}</>;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-5 py-6">
      <div className="flex items-center gap-2.5">
        <img src="/logo-icon.svg" alt={t.logoAlt} width={40} height={40} />
        <span className="font-display text-xl font-bold tracking-[-0.02em]">{t.brand}</span>
      </div>
      <div role="status" className="flex flex-col gap-4">
        <div className={`${styles.panel} -mx-2 rounded-[32px] pb-5`}>
          <div className={styles.stage}>
            <img src="/welcome/hero.webp" alt="" width={740} height={680} className={styles.hero} />
            <div className={styles.coach}>
              <img
                src="/welcome/robot.webp"
                alt=""
                width={26}
                height={26}
                className="rounded-full"
              />
              <span lang="en">{t.coach}</span>
              <span aria-hidden="true" className={styles.dots}>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="typing-dot size-1.5 rounded-full bg-white"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </span>
            </div>
          </div>
          <h1 className="text-center font-display text-[clamp(2rem,10vw,2.75rem)] leading-[1.05] font-bold tracking-[-0.03em]">
            <span className="block">{t.title[0]}</span>
            <span className="block text-accent-text">{t.title[1]}</span>
          </h1>
        </div>
        <p className="text-center text-[15px] text-text-muted">{t.body}</p>
        <p className="text-center text-[13px] text-text-muted">{t.hint}</p>
        <Link
          href="/login"
          className="mx-auto inline-flex min-h-11 items-center rounded-full border border-text-muted px-5 text-[15px] font-semibold"
        >
          {t.login}
        </Link>
      </div>
    </main>
  );
}
