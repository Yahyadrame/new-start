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
      <p className="text-center text-[15px] text-text-muted">
        {t.noAccount}{' '}
        <Link href="/signup" className="inline-flex min-h-11 items-center font-semibold underline">
          {t.signupLink}
        </Link>
      </p>
    </FlowShell>
  );
}
