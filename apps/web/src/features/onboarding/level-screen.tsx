'use client';

import type { QuizLevel } from '@newstart/shared';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import { BackControl, FlowShell, Progress } from '../../shared/flow';
import fr from '../../shared/i18n/fr.json';
import { LevelTest } from './level-test';
import { Quiz } from './quiz';

/**
 * Le quiz, puis deux questions à Jade et le niveau : étape 3 de l'inscription, ou refait depuis le profil
 * (`retake`). Le niveau n'est enregistré qu'à la fin, on peut donc revenir en arrière sans rien perdre.
 */
export function LevelScreen({ retake = false }: { retake?: boolean }) {
  const router = useRouter();
  const [quizLevel, setQuizLevel] = useState<QuizLevel>();
  // Sans session, inutile de faire passer les 8 questions.
  useEffect(() => {
    void ensureSession().then((session) => {
      if (!session) router.replace('/signup');
    });
  }, [router]);

  return (
    <FlowShell>
      <div className="flex">
        {retake ? (
          <BackControl href="/profile/learning" />
        ) : (
          <Progress label={fr.level.stepLabel} percent={90} />
        )}
      </div>
      {quizLevel ? <LevelTest quizLevel={quizLevel} /> : <Quiz onDone={setQuizLevel} />}
    </FlowShell>
  );
}
