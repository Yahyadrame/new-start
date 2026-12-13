# Quiz de niveau adaptatif : plan

Conception : `docs/superpowers/specs/2026-12-13-NS-417-quiz-niveau-design.md`. Exécution dans la session, tests d'abord, une PR par tâche (moins de 400 lignes).

Contraintes : 8 questions, départ A2, A1 à C1, 40 questions en banque, textes dans `fr.json`, deux thèmes, cibles de 44 px, aucune dépendance ajoutée, aucun coût.

Cas à surveiller : appareil sans voix anglaise (pas de question d'écoute, et le quiz va au bout) ; son coupé pendant une question d'écoute (le bouton « Écouter » reste efficace) ; double toucher sur « Vérifier » (une seule réponse comptée) ; mots répétés dans une phrase à ordonner (chaque pastille compte une fois) ; rechargement au milieu (le quiz repart de zéro, sans erreur).

## Tâche 1 : banque et adaptation

Fichiers : `packages/shared/src/level-quiz.ts`, son test, export dans `index.ts`.

- `QUIZ_LEVELS`, `QuizLevel`, `QUIZ_LENGTH = 8`
- `QuizQuestion` : `{ id, level }` plus `image` (`word`, `choices`, `answer`), `listen` (`say`, `choices`, `answer`), `gap` (`sentence`, `choices`, `answer`) ou `order` (`hint`, `words`)
- `QuizAnswer = { id, level, correct }`
- `nextQuestion(answers, canListen, random?)` : question suivante, `undefined` après 8
- `quizLevel(answers)` : niveau le plus haut réussi au moins deux fois, sinon `A1`

Tests : départ A2 ; monte et descend sans sortir de A1-C1 ; 8 questions sans doublon (tout juste, tout faux, sans écoute) ; règle du résultat ; 8 questions par niveau, identifiants uniques, bonne réponse dans les choix.

## Tâche 2 : écrans des 8 questions

Fichiers : `apps/web/src/features/onboarding/quiz.tsx` et son test, dessins `apps/web/public/quiz/*.svg`, `shared/sound/sound.ts` (son d'erreur, lecture seule d'un texte), `fr.json`.

`Quiz({ onDone }: { onDone: (level: QuizLevel) => void })`. Barre de progression, choix en grandes tuiles, pastilles à toucher pour l'ordre, « Vérifier » puis bandeau juste ou faux avec la bonne réponse, puis « Continuer ».

## Tâche 3 : Jade, API, fête

Fichiers : `packages/shared/src/level-test.ts`, `apps/api/.../level-test.ts` et `evaluate-level.ts`, `level-test.tsx`, `level-screen.tsx`, `level-result.tsx`, e2e, `docs/08-api.md`.

- `jadeQuestions(level: QuizLevel)` : A1-A2 (1, 2), B1 (2, 3), B2-C1 (4, 5)
- `LevelAnswerBody = { position: 1 | 2, text, quizLevel }`
- `evaluateLevel(llm, quizLevel, answers)` ; niveau `C2` ramené à `C1`
- `LevelScreen` enchaîne `Quiz` puis `LevelTest({ quizLevel })` ; résultat animé, sans mouvement si l'appareil le demande.
