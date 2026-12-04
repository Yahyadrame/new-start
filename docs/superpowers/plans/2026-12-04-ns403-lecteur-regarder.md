# Lecteur d'épisode, étape « Regarder » : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (ou subagent-driven-development). Cases à cocher.

**Goal:** écouter un épisode réplique par réplique dans le lecteur à 5 étapes.

**Architecture:** un hook `useLinePlayer` pilote `window.speechSynthesis` ; un composant `EpisodePlayer` l'affiche ; `EpisodeScreen` le place dans des `Tabs`. Aucun changement d'API.

**Tech Stack:** React, `Tabs` et `Button` de `@newstart/ui`, Lucide, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-ns403-lecteur-regarder-design.md`

## Global Constraints

- Aucune dépendance nouvelle. Chaque PR sous 400 lignes. Tests unitaires dans la même PR.
- Textes dans `apps/web/src/shared/i18n/fr.json` (clé `series.player`), relus avec `humanizer`.
- Deux thèmes, vrais `<button>`, cibles de 44 px, pas d'emoji en icône.
- Commits en Conventional Commits, sans aucune mention de Claude. Rien n'est poussé sans accord.

## Review Focus

- `cancel()` déclenche `onend`/`onerror` de l'ancienne réplique : elle ne doit pas faire avancer (tâche 1).
- `getVoices()` est vide au premier rendu : ce n'est pas « pas de voix » (tâche 1).
- iOS n'autorise la voix que depuis un geste : `speak` est appelé directement dans le gestionnaire de clic (tâche 1).
- Changer de vitesse en cours de lecture : la réplique reprend à la nouvelle vitesse (tâche 1).
- Changer d'étape ou quitter la page : le son s'arrête (tâches 1 et 3).

---

### PR 1 (branche `feat/NS-403-lecteur`, avec la conception et ce plan)

### Task 1: hook `useLinePlayer`

**Files:** Create `apps/web/src/features/series/use-line-player.ts`, `use-line-player.test.ts`

**Interfaces, Produces:**

```ts
export function useLinePlayer(texts: readonly string[]): {
  index: number;            // réplique affichée, 0 au départ
  playing: boolean;
  ended: boolean;           // la dernière réplique a été lue ou dépassée
  voiceAvailable: boolean;  // false : pas de speechSynthesis, ou liste de voix non vide sans « en »
  rate: 1 | 0.75;
  play(): void; pause(): void; replay(): void;
  next(): void; previous(): void; toggleRate(): void;
};
```

Chaque énoncé : `lang = 'en-US'`, `rate`. Toujours `cancel()` avant `speak()`. `next`/`previous` bornés ; s'ils sont appelés en lecture, la nouvelle réplique est lue. `onerror` : `playing = false`, sans avancer.

- [ ] Tests avec un faux `speechSynthesis` (`speak` garde l'énoncé, le test appelle `onend`) :
  - « Lecture enchaîne jusqu'à la dernière réplique puis `ended` »
  - « Pause arrête ; reprendre relit la même réplique »
  - « le `onend` d'une réplique annulée n'avance pas »
  - « Précédente et Suivante restent dans les bornes »
  - « la vitesse 0,75 relance la réplique en cours avec `rate === 0.75` »
  - « liste de voix vide : disponible ; que des voix `fr-FR` : indisponible ; `voiceschanged` met à jour »
  - « le démontage appelle `cancel` »
- [ ] `pnpm --filter @newstart/web test use-line-player` : échec attendu
- [ ] Écrire le hook, relancer : vert
- [ ] Commit `feat(series): enchaîne les répliques avec la voix du navigateur (NS-403)`

### Task 2: composant `EpisodePlayer`

**Files:** Create `apps/web/src/features/series/episode-player.tsx`, `episode-player.test.tsx` ; Modify `fr.json`

**Interfaces:** Consumes `useLinePlayer`, `EpisodeArt`. Produces `EpisodePlayer({ episode: Episode, name: string })`.

Une réplique : personnage, anglais (`lang="en"`), français, « {n} sur {total} ». Boutons : Précédente, Lecture/Pause, Suivante, Revoir, vitesse (`1×`/`0,75×`), sous-titres en cycle `EN+FR` (défaut) → `aucun` → `EN`. « [prénom] » remplacé par `name` à l'écran et dans les textes passés au hook. `ended` : teaser. Sans voix : message, Lecture et Revoir désactivés.

- [ ] Tests : « affiche la réplique 1 en EN et FR avec 1 sur 12 » ; « le cycle des sous-titres masque FR puis tout » ; « le prénom est remplacé à l'écran et dans la voix » ; « le teaser n'apparaît qu'à la fin » ; « sans voix : message, Suivante marche »
- [ ] Échec attendu, écrire, vert
- [ ] `pnpm lint && pnpm typecheck && pnpm test`
- [ ] Commit `feat(series): affiche le lecteur réplique par réplique (NS-403)`

### PR 2 (branche `feat/NS-403-etapes`, après fusion de la PR 1)

### Task 3: les 5 étapes dans `EpisodeScreen`

**Files:** Modify `episode-screen.tsx`, `episode-screen.test.tsx`, `fr.json`

Barre `Regarder | Décortiquer | Répéter | Jouer | Libre`, défilable à 320 px. Les trois dernières `disabled`, nom accessible « {étape}, bientôt ». Regarder : `EpisodePlayer`. Décortiquer : la section expressions actuelle. La liste des répliques et le teaser fixe disparaissent. `FinishEpisode` reste sous les étapes.

- [ ] Tests : « Regarder est choisie et montre la première réplique » ; « Décortiquer montre les expressions et coupe le son » ; « les trois étapes à venir sont désactivées » ; adapter les tests existants du prénom et du texte complet
- [ ] Échec attendu, écrire, vert
- [ ] Commit `feat(series): ajoute les étapes au lecteur d'épisode (NS-403)`

### Task 4: bout en bout et documentation

**Files:** Modify `apps/web/e2e/play.spec.ts`, `docs/05-ecrans.md`, `backlog/sprint-4-serie-themes.md` (cocher Regarder ; vitesse et sous-titres compris, « image + audio » précisé : dessin et voix du navigateur)

- [ ] e2e : sur `/series/s1e01`, Suivante passe à « 2 sur 12 », Décortiquer montre une expression
- [ ] `pnpm build && pnpm test:e2e` (avec `E2E_ALL=1`) : vert, axe compris
- [ ] Captures claires et sombres comparées à la maquette (écran 14)
- [ ] Commit `docs(series): note l'étape Regarder et la teste de bout en bout (NS-403)`
