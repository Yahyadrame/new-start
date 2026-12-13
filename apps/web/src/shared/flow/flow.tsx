import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import type { InputHTMLAttributes, ReactNode } from 'react';
import fr from '../i18n/fr.json';
import styles from './flow.module.css';

const backClass =
  'grid size-11 shrink-0 place-items-center rounded-full bg-surface-1 focus-visible:outline-2 focus-visible:outline-accent-text';

/** Écrans d'entrée (inscription, code, connexion, test) : sur ordinateur, le personnage est à gauche. */
export function FlowShell({ children }: { children: ReactNode }) {
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[5fr_6fr]">
      <aside
        aria-hidden="true"
        className="sticky top-0 hidden h-dvh flex-col items-center justify-center gap-6 bg-black p-10 text-center lg:flex"
      >
        <img src="/welcome/hero.webp" alt="" className="w-full max-w-md" />
        <p className="font-display text-3xl font-bold text-white">
          <span className="block">{fr.welcome.title[0]}</span>
          <span className="block text-accent">{fr.welcome.title[1]}</span>
        </p>
      </aside>
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-6 pt-5 pb-6 lg:py-10">
        {children}
      </main>
    </div>
  );
}

export function BackControl(props: { href: string } | { onClick: () => void }) {
  const arrow = <ChevronLeft aria-hidden="true" className="size-5" />;
  return 'href' in props ? (
    <Link href={props.href} aria-label={fr.signup.back} className={backClass}>
      {arrow}
    </Link>
  ) : (
    <button type="button" onClick={props.onClick} aria-label={fr.signup.back} className={backClass}>
      {arrow}
    </button>
  );
}

export function Progress({ label, percent }: { label: string; percent: number }) {
  return (
    <div role="img" aria-label={label} className="h-2.5 flex-1 rounded-full bg-surface-2">
      <div
        className="h-full rounded-full bg-accent transition-[width] duration-500"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

/** Le personnage pose la question : le titre de l'écran est dans sa bulle. */
export function Coach({ title, reply }: { title: string; reply?: string | undefined }) {
  return (
    <div className="flex items-end gap-2">
      <span aria-hidden="true" className={styles.face} />
      <div
        key={reply ?? title}
        className={`${styles.say} mb-4 rounded-3xl border border-line bg-surface-1 px-4 py-3.5 font-display text-[21px] leading-tight font-bold tracking-[-0.02em]`}
      >
        <h1 className={reply ? 'sr-only' : undefined}>{title}</h1>
        <p role="status">{reply}</p>
      </div>
    </div>
  );
}

/**
 * Code à 6 chiffres : un seul vrai champ (collage et remplissage automatique gardés),
 * transparent, posé sur six cases.
 */
export function CodeInput({
  value,
  onValue,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { value: string; onValue: (value: string) => void }) {
  return (
    <div className="relative">
      <input
        {...props}
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        // Pas de maxLength : un code collé avec des espaces serait coupé avant le nettoyage.
        onChange={(e) => onValue(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="peer absolute inset-0 z-10 w-full cursor-text opacity-0"
      />
      <div
        aria-hidden="true"
        className={`${styles.boxes} grid grid-cols-6 gap-2`}
        data-next={Math.min(value.length, 5)}
      >
        {Array.from({ length: 6 }, (_, i) => (
          <span
            key={i}
            className="grid aspect-[4/5] place-items-center rounded-2xl border border-line bg-surface-1 font-display text-2xl font-bold"
          >
            {value[i]}
          </span>
        ))}
      </div>
    </div>
  );
}
