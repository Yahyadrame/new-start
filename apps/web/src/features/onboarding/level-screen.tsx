import { FlowShell, Progress } from '../../shared/flow';
import fr from '../../shared/i18n/fr.json';
import { LevelTest } from './level-test';

/** Étape 3 de l'inscription : le test de niveau. */
export function LevelScreen() {
  return (
    <FlowShell>
      <div className="flex">
        <Progress label={fr.level.stepLabel} percent={90} />
      </div>
      <LevelTest />
    </FlowShell>
  );
}
