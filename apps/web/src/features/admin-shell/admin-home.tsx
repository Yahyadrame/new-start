import { Button } from '@newstart/ui';
import Link from 'next/link';
import fr from '../../shared/i18n/fr.json';
import { QUICK_ACTIONS } from './actions';

/** Tableau de bord. Les chiffres et les courbes arrivent avec NS-704 : rien d'inventé d'ici là. */
export function AdminHome() {
  return (
    <main className="px-3.5 pb-12 md:px-6">
      <div className="flex flex-wrap gap-2.5">
        {QUICK_ACTIONS.map(({ href, label, Icon }, i) => (
          <Button key={label} asChild variant={i === 0 ? 'primary' : 'outline'}>
            <Link href={href} className="gap-2">
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </Link>
          </Button>
        ))}
      </div>
      <p className="mt-4 text-text-muted">{fr.adminShell.home.intro}</p>
    </main>
  );
}
