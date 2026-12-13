import { BackControl, Coach, FlowShell, Progress } from '../../shared/flow';
import fr from '../../shared/i18n/fr.json';
import { CodeForm } from './code-form';

const t = fr.code;

/** Étape 2 de l'inscription : le code reçu par e-mail. */
export function CodeScreen() {
  return (
    <FlowShell>
      <div className="flex items-center gap-4">
        <BackControl href="/signup" />
        <Progress label={t.stepLabel} percent={75} />
      </div>
      <Coach title={t.title} />
      <CodeForm />
    </FlowShell>
  );
}
