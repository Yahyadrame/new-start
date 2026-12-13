import { Button } from '@newstart/ui';
import Link from 'next/link';
import { BackControl, Coach, FlowShell } from '../../shared/flow';
import fr from '../../shared/i18n/fr.json';
import { LoginForm } from './login-form';

const t = fr.login;

/** Retour d'une personne qui a déjà un compte : adresse e-mail, puis code. */
export function LoginScreen() {
  return (
    <FlowShell>
      <div>
        <BackControl href="/" />
      </div>
      <Coach title={t.title} />
      <LoginForm />
      <div className="mt-auto flex flex-col gap-2.5 lg:mt-4">
        <p className="text-center text-[15px] text-text-muted">{t.noAccount}</p>
        <Button asChild size="lg" variant="outline" className="border-text-muted">
          <Link href="/signup">{t.signupLink}</Link>
        </Button>
      </div>
    </FlowShell>
  );
}
