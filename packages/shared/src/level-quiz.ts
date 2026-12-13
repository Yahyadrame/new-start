/** Quiz de niveau (NS-417) : la difficulté monte ou descend selon la réponse précédente. */
export const QUIZ_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;
export type QuizLevel = (typeof QUIZ_LEVELS)[number];
export const QUIZ_LENGTH = 8;

type Choice = { choices: readonly string[]; answer: string };
type Body =
  | ({ kind: 'image'; word: string } & Choice)
  | ({ kind: 'listen'; say: string } & Choice)
  | ({ kind: 'gap'; sentence: string } & Choice)
  /** `words` est dans le bon ordre ; l'écran les mélange. */
  | { kind: 'order'; hint: string; words: readonly string[] };

export type QuizQuestion = Body & { id: string; level: QuizLevel };
export type QuizAnswer = { id: string; level: QuizLevel; correct: boolean };

/** Les choix d'une question `image` sont des noms de dessins (`apps/web/public/quiz/<nom>.svg`). */
const image = (word: string, ...choices: string[]): Body => ({
  kind: 'image',
  word,
  choices,
  answer: word,
});
const listen = (say: string, answer: string, ...choices: string[]): Body => ({
  kind: 'listen',
  say,
  answer,
  choices,
});
const gap = (sentence: string, answer: string, ...choices: string[]): Body => ({
  kind: 'gap',
  sentence,
  answer,
  choices,
});
const order = (hint: string, sentence: string): Body => ({
  kind: 'order',
  hint,
  words: sentence.split(' '),
});

const BANK: Record<QuizLevel, Body[]> = {
  A1: [
    image('apple', 'house', 'apple', 'dog'),
    image('house', 'house', 'book', 'car'),
    image('dog', 'sun', 'car', 'dog'),
    listen('My name is Sam.', 'Il donne son prénom.', 'Il donne son âge.', 'Il donne son prénom.'),
    listen('It is five o’clock.', '5 h', '4 h', '5 h', '9 h'),
    gap('I ___ from Senegal.', 'am', 'is', 'am', 'are'),
    gap('She ___ two brothers.', 'has', 'has', 'have', 'is'),
    order('J’aime le café.', 'I like coffee'),
  ],
  A2: [
    image('umbrella', 'key', 'umbrella', 'bread'),
    image('key', 'key', 'clock', 'umbrella'),
    listen('I usually walk to work.', 'à pied', 'en bus', 'à pied', 'en voiture'),
    listen('Turn left after the bank.', 'à gauche', 'à gauche', 'à droite', 'tout droit'),
    gap('Yesterday we ___ to the market.', 'went', 'go', 'went', 'gone'),
    gap('This bag is ___ than that one.', 'cheaper', 'cheap', 'cheapest', 'cheaper'),
    order('Que fais-tu ce soir ?', 'What are you doing tonight'),
    order('Il ne boit jamais de thé.', 'He never drinks tea'),
  ],
  B1: [
    image('bridge', 'ladder', 'bridge', 'suitcase'),
    listen(
      'I’m looking forward to the weekend.',
      'Il a hâte d’être au week-end.',
      'Il regrette le week-end.',
      'Il a hâte d’être au week-end.',
    ),
    listen(
      'The meeting has been put off until Friday.',
      'La réunion est repoussée.',
      'La réunion est repoussée.',
      'La réunion est annulée.',
    ),
    gap('I have lived here ___ 2020.', 'since', 'since', 'for', 'during'),
    gap('If it rains, we ___ at home.', 'will stay', 'stayed', 'will stay', 'would stay'),
    gap('You should ___ smoking.', 'give up', 'give in', 'give away', 'give up'),
    order('As-tu déjà visité Londres ?', 'Have you ever visited London'),
    order('Je cherche mes clés.', 'I am looking for my keys'),
  ],
  B2: [
    listen(
      'I would rather you didn’t tell anyone.',
      'Il demande de garder le secret.',
      'Il demande de prévenir tout le monde.',
      'Il demande de garder le secret.',
    ),
    listen(
      'We ran out of time before the last question.',
      'Le temps a manqué.',
      'Le temps a manqué.',
      'Ils ont fini en avance.',
    ),
    gap(
      'By the time we arrived, the film ___.',
      'had started',
      'has started',
      'had started',
      'starts',
    ),
    gap('I wish I ___ more time.', 'had', 'have', 'will have', 'had'),
    gap('He denied ___ the money.', 'taking', 'to take', 'taking', 'take'),
    gap('The report must ___ by noon.', 'be sent', 'be sent', 'send', 'sending'),
    order('Si j’avais su, je serais venu.', 'If I had known I would have come'),
    order('Plus tu t’entraînes, plus tu progresses.', 'The more you practise the better you get'),
  ],
  C1: [
    listen(
      'She can hardly have missed the announcement.',
      'Elle l’a sûrement vue ou entendue.',
      'Elle l’a sûrement manquée.',
      'Elle l’a sûrement vue ou entendue.',
    ),
    listen(
      'Far be it from me to criticise, but this needs work.',
      'Une critique polie.',
      'Une critique polie.',
      'Un refus de critiquer.',
    ),
    gap('Not only ___ late, he also forgot the files.', 'was he', 'he was', 'was he', 'he had'),
    gap('___ I known, I would have helped.', 'Had', 'If', 'Had', 'Have'),
    gap('The new rules are ___ to cause confusion.', 'bound', 'bound', 'likely', 'sure'),
    gap('His argument does not hold ___.', 'water', 'ground', 'water', 'weight'),
    order('Rarement ai-je vu un tel talent.', 'Rarely have I seen such talent'),
    order('Quoi qu’il arrive, reste calme.', 'Whatever happens keep your head'),
  ],
};

export const QUIZ_QUESTIONS: readonly QuizQuestion[] = QUIZ_LEVELS.flatMap((level) =>
  BANK[level].map((body, i) => ({ ...body, id: `${level}-${i + 1}`, level })),
);

/** Question suivante, ou rien après la huitième. Niveau épuisé : on prend le plus proche. */
export function nextQuestion(
  answers: readonly QuizAnswer[],
  canListen: boolean,
  random: () => number = Math.random,
): QuizQuestion | undefined {
  if (answers.length >= QUIZ_LENGTH) return undefined;
  const at = answers.reduce(
    (level, a) => Math.min(Math.max(level + (a.correct ? 1 : -1), 0), QUIZ_LEVELS.length - 1),
    QUIZ_LEVELS.indexOf('A2'),
  );
  const asked = new Set(answers.map((a) => a.id));
  const free = QUIZ_QUESTIONS.filter((q) => !asked.has(q.id) && (canListen || q.kind !== 'listen'));
  const distance = (q: QuizQuestion) => Math.abs(QUIZ_LEVELS.indexOf(q.level) - at);
  const closest = Math.min(...free.map(distance));
  const pool = free.filter((q) => distance(q) === closest);
  return pool[Math.floor(random() * pool.length)];
}

/** Le niveau le plus haut réussi au moins deux fois, sinon A1. */
export function quizLevel(answers: readonly QuizAnswer[]): QuizLevel {
  const passed = (level: QuizLevel) =>
    answers.filter((a) => a.level === level && a.correct).length >= 2;
  return [...QUIZ_LEVELS].reverse().find(passed) ?? 'A1';
}
