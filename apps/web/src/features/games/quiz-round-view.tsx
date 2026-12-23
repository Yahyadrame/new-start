import { Button } from '@newstart/ui';
import type { ReactNode } from 'react';
import fr from '../../shared/i18n/fr.json';
import { QuizGauge } from './quiz-gauge';
import { Verdict } from './verdict';

const t = fr.games;

/** Ce que la vue lit d'une question à choix. */
interface Choices {
  choices: string[];
  answer: string;
}

/** Corps commun des jeux à choix : progression, consigne, propositions et correction. */
export function QuizRoundView({
  index,
  total,
  hint,
  prompt,
  reveal,
  question,
  picked,
  answered,
  streak = 0,
  results = [],
  onChoose,
  onNext,
}: Readonly<{
  index: number;
  total: number;
  hint: string;
  /** Ce qui est posé à l'élève (phrase à trou, boutons d'écoute…). */
  prompt: ReactNode;
  /** Ajout facultatif dans la correction. */
  reveal?: ReactNode;
  question: Choices;
  picked: string | null;
  answered: boolean;
  /** Bonnes réponses d'affilée, pour le mot de Kiki. */
  streak?: number;
  /** Réponses données, dans l'ordre, pour la jauge. */
  results?: readonly boolean[];
  onChoose: (choice: string) => void;
  onNext: () => void;
}>) {
  return (
    <section className="flex flex-col gap-5">
      <p className="text-sm text-text-muted">
        {t.progress.replace('{n}', String(index + 1)).replace('{total}', String(total))}
      </p>
      <QuizGauge total={total} results={results} streak={streak} />
      <p>{hint}</p>
      {prompt}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {question.choices.map((choice) => (
          <li key={choice}>
            <Button
              className="min-h-11 w-full"
              variant={answered && choice === question.answer ? 'primary' : 'outline'}
              data-reveal={answered && choice === question.answer ? '' : undefined}
              disabled={answered}
              onClick={() => onChoose(choice)}
            >
              {choice}
            </Button>
          </li>
        ))}
      </ul>
      {answered && (
        <div className="flex flex-col gap-3" role="status">
          <Verdict correct={picked === question.answer} streak={streak}>
            {picked === question.answer ? t.right : `${t.wrong} ${question.answer}.`}
          </Verdict>
          {reveal}
          <Button onClick={onNext}>{index + 1 === total ? t.finish : t.next}</Button>
        </div>
      )}
    </section>
  );
}
