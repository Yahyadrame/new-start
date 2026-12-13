import { FlowShell } from '../../shared/flow';
import { SignupForm } from './signup-form';

/** Écran 11 des maquettes, en quatre étapes : identité, objectifs, centres d'intérêt, consentements. */
export function SignupScreen() {
  return (
    <FlowShell>
      <SignupForm />
    </FlowShell>
  );
}
