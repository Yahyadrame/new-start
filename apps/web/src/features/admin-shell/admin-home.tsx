import Link from 'next/link';
import fr from '../../shared/i18n/fr.json';

const t = fr.adminShell.home;

/** Accueil de la console. Les tableaux de bord arrivent avec NS-705 : rien d'inventé d'ici là. */
export function AdminHome() {
  return (
    <main className="p-6">
      <h1 className="font-display text-2xl font-semibold">{t.title}</h1>
      <p className="mt-2 text-muted-foreground">{t.intro}</p>
      <Link href="/admin/statuses" className="mt-4 inline-flex min-h-11 items-center underline">
        {t.statuses}
      </Link>
    </main>
  );
}
