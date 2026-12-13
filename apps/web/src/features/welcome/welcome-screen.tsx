import { Button } from '@newstart/ui';
import { ArrowRight, Clock, MessageSquareMore, Play, Star } from 'lucide-react';
import Link from 'next/link';
import fr from '../../shared/i18n/fr.json';
import styles from './welcome.module.css';

const t = fr.welcome;

const features = [
  { Icon: MessageSquareMore, label: t.features.chat },
  { Icon: Play, label: t.features.story },
  { Icon: Clock, label: t.features.time },
];

/** Écran 1 des maquettes : le personnage et ses bulles, la promesse, puis les deux entrées. */
export function WelcomeScreen() {
  return (
    <main
      className={`${styles.page} mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3.5 px-5 pt-[max(1.125rem,env(safe-area-inset-top))] pb-5`}
    >
      <div className={`${styles.brand} flex items-center gap-2.5`}>
        <img src="/logo-icon.svg" alt={t.logoAlt} width={40} height={40} />
        <span className="font-display text-xl font-bold tracking-[-0.02em]">{t.brand}</span>
      </div>

      <div className={`${styles.panel} -mx-2 rounded-[32px] pb-4`}>
        <div className={styles.stage}>
          <img
            src="/welcome/hero.webp"
            alt={t.heroAlt}
            width={740}
            height={680}
            fetchPriority="high"
            className={styles.hero}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 50 50"
            className={styles.spark}
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
          >
            <path d="M6 46h12M10 28l12 8M30 6l6 16" />
          </svg>
          <ul aria-label={t.bubblesLabel} lang="en">
            <li className={`${styles.bubble} ${styles.coach}`}>
              <img
                src="/welcome/robot.webp"
                alt=""
                width={26}
                height={26}
                className="rounded-full"
              />
              {t.bubbles.coach}
            </li>
            <li className={`${styles.bubble} ${styles.friend}`}>
              {t.bubbles.friend}
              <img src="/welcome/lea.webp" alt="" width={26} height={26} className="rounded-full" />
            </li>
            <li className={`${styles.bubble} ${styles.cheer}`}>
              {t.bubbles.cheer}
              <Star aria-hidden="true" className="size-4 fill-accent text-accent" />
            </li>
          </ul>
          <div aria-hidden="true" className={styles.bars}>
            <i />
            <i />
            <i />
          </div>
        </div>

        <h1
          className={`${styles.title} text-center font-display text-[clamp(2.25rem,11vw,3rem)] leading-[1.02] font-bold tracking-[-0.03em]`}
        >
          <span className="block">{t.title[0]}</span>{' '}
          <span className="block text-accent-text">{t.title[1]}</span>
        </h1>
      </div>

      <p className={`${styles.subtitle} text-center text-[15px] text-text-muted`}>{t.subtitle}</p>

      <ul
        aria-label={t.featuresLabel}
        className={`${styles.features} grid grid-cols-3 divide-x divide-line`}
      >
        {features.map(({ Icon, label }) => (
          <li
            key={label}
            className="flex flex-col items-center gap-2 px-2 text-center text-[12.5px] leading-tight font-semibold"
          >
            <span
              className={`${styles.icon} grid size-11 place-items-center rounded-[13px] bg-surface-1`}
            >
              <Icon aria-hidden="true" className="size-5.5 text-accent-text" />
            </span>
            {label}
          </li>
        ))}
      </ul>

      <div className={`${styles.actions} mt-auto flex flex-col gap-2.5`}>
        <Button asChild size="lg" className="rounded-full">
          <Link href="/signup">
            {t.start}
            <ArrowRight aria-hidden="true" className="size-5" />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="rounded-full border-text-muted">
          <Link href="/login">{t.login}</Link>
        </Button>
        <p className="text-center text-[13px] text-text-muted">{t.note}</p>
      </div>
    </main>
  );
}
