import { Button } from '@newstart/ui';
import Link from 'next/link';
import { QUICK_ACTIONS } from './actions';
import { AdminKpis } from './admin-kpis';
import { AdminOverview } from './admin-overview';

/** Tableau de bord : raccourcis puis chiffres réels. La courbe arrive avec NS-705 PR2. */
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
      <div className="mt-4">
        <AdminKpis />
      </div>
      <AdminOverview />
    </main>
  );
}
