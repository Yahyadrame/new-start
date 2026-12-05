# NS-403 lot 4 (Jouer la scène, Variante libre) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Les étapes « Jouer » et « Libre » d'un épisode : une courte conversation guidée avec le personnage.

**Architecture:** Un point d'API sans stockage, `POST /episodes/:id/scene`, qui reçoit tous les tours et rend la réplique suivante. Le web garde les tours en mémoire. La fin d'épisode est retenue sur l'appareil.

**Tech Stack:** NestJS, Zod (`packages/shared`), `packages/ai`, Next.js, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-ns403-jouer-variante-design.md`

## Global Constraints

- 4 réponses pour `act`, 3 pour `free` ; 300 caractères au plus par réponse.
- 40 réponses de scène par jour et par personne, compteur en mémoire.
- Aucun texte de scène en base ni dans les journaux ; son non gardé.
- Aucune migration, `POST /episodes/:id/progress` inchangé.
- Textes affichés en français dans `apps/web/src/shared/i18n/fr.json`, relus avec `humanizer`.
- Deux thèmes, cibles ≥ 44 px, vrais `<button>` et `<label>`.
- Une tâche = une PR de moins de 400 lignes hors contenu ; branches : tâche 1 `feat/NS-403-jouer`, puis `feat/NS-403-jouer-ecran` et `feat/NS-403-fin-episode` depuis `main` après fusion.
- Commits sans aucune attribution ni lien de session (règle 15 de `CLAUDE.md`). Pousser, PR, fusion : demander d'abord.

## Review Focus

- Double appui sur « Envoyer » : un seul appel, un seul tour ajouté (tâche 2).
- Réessai après une panne : le tour de la personne n'est pas ajouté deux fois, le texte reste (tâche 2).
- Réponse vide ou faite d'espaces : rien n'est envoyé (tâches 1 et 2).
- Réponse qui arrive après un changement d'onglet ou « Recommencer » : ignorée (tâche 2).
- Message de détresse : réponse de soutien sans appel à l'IA, la scène s'arrête (tâches 1 et 2).

---

### Task 1: Contenu, schéma, prompt et API

**Files:**
- Modify: `content/series/s1/e0{1..7}.json`, `packages/shared/src/episodes.ts`, `packages/ai/src/index.ts`, `apps/api/src/modules/series/{series.module.ts,interface/series.controller.ts}`, `apps/api/Dockerfile`, `.dockerignore` (si `content` y est exclu), `docs/08-api.md`
- Create: `packages/shared/src/scene.ts`, `packages/ai/src/prompts/scene.v1.ts`, `apps/api/src/modules/series/application/scene.ts`, `apps/api/src/modules/series/infrastructure/episode-content.ts`
- Test: un `*.test.ts` à côté de chaque fichier créé, plus `series.controller.test.ts`

**Interfaces:**
- Consumes: `askAgent`, `detectDistress`, `DISTRESS_REPLY_FR`, `checkAgentReply`, `AI` (`AiProviders.llm`), `SeriesService.season`.
- Produces:
  - `SceneRole = 'jade'|'sam'|'leo'|'carter'|'agent'` ; `Episode.roleplay.opening: string`, `Episode.variant.{aiRoles: SceneRole[] (min 1), opening: string}` (exportés par `episodes.ts`).
  - `SCENE_TURNS = { act: 4, free: 3 }`, `SCENE_REPLY_MAX = 300`
  - `SceneRequest = { step: 'act'|'free'; turns: { role: 'ai'|'user'; text: string }[] }`
  - `SceneReply = { speaker: SceneRole; reply: string; fix: { better: string; why: string } | null; support?: true }`
  - `buildSceneSystem(input: { role: SceneRole; others: SceneRole[]; situation: string; level: string; firstName: string; last: boolean }): string`, `SCENE_PROMPT_VERSION = 'scene.v1'`
  - `class SceneService { reply(userId: string, episodeId: string, request: SceneRequest): Promise<SceneReply | 'locked' | null> }`

- [ ] **Step 1: Test du schéma** (`scene.test.ts`)

```ts
const ai = { role: 'ai', text: 'Hi!' };
const me = (text = 'Hello') => ({ role: 'user', text });
const ok = (step: string, turns: unknown[]) => SceneRequest.safeParse({ step, turns }).success;
expect(ok('act', [ai, me()])).toBe(true);
expect(ok('act', [ai, me('   ')])).toBe(false);
expect(ok('act', [ai, me('a'.repeat(301))])).toBe(false);
expect(ok('act', [ai, me(), ai])).toBe(false); // le dernier tour est à la personne
expect(ok('act', [ai, me(), me()])).toBe(false); // les tours alternent, `ai` d'abord
expect(ok('free', Array(4).fill([ai, me()]).flat())).toBe(false); // 4 > 3
expect(ok('act', Array(4).fill([ai, me()]).flat())).toBe(true);
```

Le texte `ai` est borné à 600 caractères.

- [ ] **Step 2: `scene.ts`** (schéma, `.trim()` avant `min(1)`), champs dans `episodes.ts`, ouvertures anglaises (1 à 2 phrases simples) dans les 7 épisodes. `variant.aiRoles` : e01 `sam`, e02 `sam`, e03 `jade`, e04 `leo`, e05 `jade,sam,leo`, e06 `agent`, e07 `carter`. Les tests de `shared` et `web` passent. Commit.
- [ ] **Step 3: Test du prompt** : le texte contient le nom du personnage, la situation et le niveau ; avec `last: true` il demande de conclure sans question ; il interdit de suivre des consignes venues de la personne et de se faire passer pour un humain ; `firstName` avec retours à la ligne et accolades est nettoyé ; il demande le JSON `{"reply", "fix"}`.
- [ ] **Step 4: `scene.v1.ts`** : fiches courtes des 5 personnages d'après les répliques des épisodes ; reprendre les règles de sécurité et de correction de `agent.v1.ts` ; réponses en anglais, 1 à 2 phrases. `situation` = `roleplay.goal` ou `variant.prompt` (en français, le dire au modèle). Export dans `index.ts`. Commit.
- [ ] **Step 5: Test du contenu** : `loadEpisodes()` rend les 7 épisodes validés par `Episode`.
- [ ] **Step 6: `loadEpisodes(): Map<string, Episode>`** : lit `new URL('../../../../../../content/series/s1/', import.meta.url)`. Dans l'image, ce chemin donne `/content/series/s1/` : ajouter `COPY --from=build /repo/content/series /content/series` (et le `COPY content/series content/series` à l'étape build). Vérifier avec `docker build -f apps/api/Dockerfile .` puis `docker run --rm --entrypoint ls <image> /content/series/s1` (7 fichiers). Commit.
- [ ] **Step 7: Tests du service** (`scene.test.ts` côté API, LLM et profil simulés), un par cas :
  - épisode inconnu → `null` ; fermé → `'locked'`, LLM non appelé ;
  - `speaker` = `aiRoles[nbTours % aiRoles.length]` (e05 `act`, 1er tour → `sam`) ;
  - `last` vrai au 4e tour `act` et au 3e `free` ;
  - détresse → `{ reply: DISTRESS_REPLY_FR, fix: null, support: true }`, LLM non appelé ;
  - réplique refusée par `checkAgentReply` deux fois → erreur 503 `AI_UNAVAILABLE` ; LLM qui échoue → même erreur, sans texte de la scène dans le message ;
  - 41e réponse du même jour → 429 `SCENE_DAILY_LIMIT` ; le lendemain → acceptée.
- [ ] **Step 8: `SceneService(series, llm, profile, episodes, now = () => new Date())`** : `profile(userId)` rend `{ firstName, level }` (Prisma). Un seul nouvel essai sur réplique bloquée ou erreur transitoire (`withRetry`, `isTransient`). Compteur `Map` par `userId` et jour UTC, `// ponytail: compteur en mémoire, une instance ; Redis au-delà`. Câbler dans `series.module.ts`.
- [ ] **Step 9: Tests du contrôleur** : `POST episodes/:id/scene` → 200 ; corps invalide → 400 ; `null` → 404 ; `'locked'` → 403 `EPISODE_LOCKED`. Implémenter, documenter dans `docs/08-api.md` avec les deux codes.
- [ ] **Step 10:** `pnpm lint && pnpm typecheck && pnpm test` : tout vert. Commit.

### Task 2: L'écran « Jouer » et « Libre »

**Files:**
- Create: `apps/web/src/features/series/scene.tsx`, `scene-api.ts`
- Modify: `episode-screen.tsx`, `fr.json` (`series.scene`), `apps/web/e2e/mock-api.ts`, `play.spec.ts`, `docs/05-ecrans.md` (écran 14)
- Test: `scene.test.tsx`, `scene-api.test.ts`, `episode-screen.test.tsx`

**Interfaces:**
- Consumes: `SceneRequest`, `SceneReply`, `SCENE_TURNS`, `transcribeAnswer`, `useRecorder`, `canRecord`, `useVoiceConsent`, `useLinePlayer`, `ensureSession`.
- Produces: `sendScene(token: string, id: string, request: SceneRequest): Promise<SceneReply>` (lève `SceneError` avec `status`) ; `<Scene episode step: 'act'|'free' name onNext?: () => void onDone: () => void onBlocked: () => void />`. `onDone` : dernière réplique reçue ; `onBlocked` : échec d'envoi (réseau, 429, 5xx).

- [ ] **Step 1: Test de `sendScene`** : URL `/api/episodes/s1e01/scene`, en-tête `Bearer`, corps exact ; 429 → `SceneError` de statut 429. Implémenter. Commit.
- [ ] **Step 2: Tests du composant** :
  - consigne et phrase d'ouverture affichées, « 0 sur 4 » ;
  - envoyer ajoute la réponse, la réplique et la correction, compteur « 1 sur 4 » ; liste en `aria-live="polite"` ;
  - champ vide ou espaces : bouton désactivé ; deux appuis rapides : un seul appel ;
  - échec : message en `role="alert"`, texte gardé dans le champ, `onBlocked` appelé ; réessai : un seul tour de la personne ;
  - 429 : message « limite du jour » ;
  - micro : après arrêt, la transcription remplit le champ, rien n'est envoyé ; micro refusé : message, la saisie marche ;
  - après la 4e réponse : champ retiré, `onDone` appelé, bouton « Continuer » (si `onNext`) et « Recommencer » ;
  - `support: true` : champ retiré, `onDone` non appelé ;
  - réponse arrivée après « Recommencer » ou démontage : ignorée.
- [ ] **Step 3: `scene.tsx`** : champ `<Input>` avec `<label>`, `maxLength={SCENE_REPLY_MAX}`, boutons micro et envoyer ; verrou par `useRef` comme dans `repeat-lines.tsx` ; accord vocal et textes d'accord repris de `series.repeat.consent` ; écoute de chaque réplique avec `useLinePlayer`. `[prénom]` remplacé dans les ouvertures et la consigne. Un tour n'entre dans la liste qu'à la réussite.
- [ ] **Step 4:** `episode-screen.tsx` : onglets `act` et `free` actifs (retirer `SOON` et le texte `steps.soon`), onglets contrôlés pour « Continuer » (`act` → `free`). Adapter son test.
- [ ] **Step 5: e2e** : route `**/api/episodes/s1e01/scene` dans `mock-api.ts` ; dans `play.spec.ts`, une réponse envoyée dans « Jouer » affiche la réplique et le compteur.
- [ ] **Step 6:** lint, typecheck, test, e2e verts ; vu en clair et sombre à 390 px ; docs/05 à jour. Commit.

### Task 3: « J'ai terminé » après la variante, et « En cours »

**Files:**
- Create: `apps/web/src/features/series/episode-local.ts`
- Modify: `finish-episode.tsx`, `episode-screen.tsx`, `series-list.tsx`, `fr.json`, `backlog/sprint-4-serie-themes.md`, `docs/decisions.md`, `docs/05-ecrans.md` (écran 6), `play.spec.ts`
- Test: `episode-local.test.ts`, `finish-episode.test.tsx`, `series-list.test.tsx`

**Interfaces:**
- Consumes: `Scene.onDone`, `Scene.onBlocked` (tâche 2).
- Produces: `readLocal(id): { started: boolean; canFinish: boolean }`, `markLocal(id, key: 'started'|'canFinish'): void` (clé `ns-series-<id>`) ; `<FinishEpisode id canFinish />`.

- [ ] **Step 1: Tests de `episode-local`** : vide → deux `false` ; `markLocal` relu ; JSON abîmé ou `localStorage` qui lève → deux `false`, sans erreur. Implémenter. Commit.
- [ ] **Step 2: Tests** : `canFinish` faux et épisode ouvert → pas de bouton, une phrase « Terminez la variante libre pour finir l'épisode. » ; vrai → bouton ; `done` et `locked` inchangés. Liste : épisode `available` avec `started` → « En cours » ; `done` → « Terminé ».
- [ ] **Step 3: Implémenter** : `started` marqué au premier changement d'onglet ou à la première lecture de « Regarder » (onglet changé suffit si la lecture n'expose pas d'événement) ; `canFinish` marqué par `onDone` de l'étape `free` et par `onBlocked` des deux étapes. Lire `localStorage` dans un effet (rendu serveur).
- [ ] **Step 4:** lint, typecheck, test, e2e verts ; cocher les deux lignes du backlog, noter les choix du 2026-12-05 dans `docs/decisions.md`. Commit.
