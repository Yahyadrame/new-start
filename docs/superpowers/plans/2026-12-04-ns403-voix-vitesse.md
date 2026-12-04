# NS-403 : voix par personnage et vitesse Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dans « Regarder », distinguer les personnages à l'oreille et laisser régler la vitesse.

**Architecture:** Tout passe par `useLinePlayer`, qui choisit la voix, la hauteur, la vitesse et le silence. Le lecteur lui donne les personnages et affiche un `<select>`.

**Tech Stack:** `speechSynthesis`, React, Vitest, Playwright. Aucune dépendance nouvelle.

**Spec:** `docs/superpowers/specs/2026-12-04-ns403-voix-vitesse-design.md`

## Global Constraints
- Vitesses : `0.5, 0.75, 1, 1.25, 1.5, 2` ; départ `0.75` ; silence `1000` ms.
- Textes dans `fr.json` ; cible ≥ 44 px ; deux thèmes ; PR sous 400 lignes.

## Review Focus
- Pause pendant le silence : rien ne repart (test, tâche 1).
- Quitter l'onglet pendant le silence : rien ne se lit ensuite (test, tâche 1).
- Téléphone avec une seule voix anglaise : la hauteur distingue encore (test, tâche 1).
- iPhone : la réplique suivante part bien après le silence (essai sur téléphone, non testable ici).

---

### Task 1: Le hook

**Files:** Modify `apps/web/src/features/series/use-line-player.ts`, `use-line-player.test.ts`

**Interfaces:**
- Produces: `RATES`, `type Rate`, `useLinePlayer(texts: readonly string[], speakers?: readonly Speaker[])` → `rate: Rate`, `setRate(rate: Rate): void` (remplace `toggleRate`). `Speaker` = `Episode['lines'][number]['speaker']`.

- [ ] **Step 1: Tests qui échouent** (horloge simulée de Vitest)
  - vitesse de départ : `utterance.rate === 0.75`.
  - `setRate(2)` en lecture relit la réplique à 2.
  - après `onend`, `speak` n'est rappelé qu'au bout de 1000 ms.
  - `pause` pendant le silence : aucun nouvel appel après 1000 ms ; idem au démontage.
  - deux voix anglaises : `jade` et `toi` reçoivent des `voice` différentes ; la voix `fr-FR` n'est jamais choisie.
  - une seule voix : `pitch` différent entre `jade` et `toi`.
  - sans `speakers` : `pitch` 1.
- [ ] **Step 2:** `pnpm --filter web test use-line-player` → FAIL.
- [ ] **Step 3: Implémenter.** Hauteurs : `toi` 1, `jade` 1.25, `sam` 0.85, `leo` 0.7, `carter` 1.1. Voix : voix `en*` triées par `voiceURI`, indice du personnage dans cet ordre modulo leur nombre. `stop()` annule aussi la minuterie.
- [ ] **Step 4:** Même commande → PASS.
- [ ] **Step 5:** Commit avec la tâche 2 (la suppression de `toggleRate` casse le lecteur entre les deux).

### Task 2: Le lecteur, e2e et documents

**Files:** Modify `episode-player.tsx`, `episode-player.test.tsx`, `apps/web/e2e/play.spec.ts`, `docs/05-ecrans.md`, `docs/decisions.md`, `backlog/sprint-4-serie-themes.md`

**Interfaces:** Consumes: `RATES`, `rate`, `setRate`.

- [ ] **Step 1: Test qui échoue** : un `<select>` nommé « Vitesse » propose les six valeurs (« 0,5× » … « 2× »), vaut 0,75 au départ ; choisir 2 relit à 2.
- [ ] **Step 2:** `pnpm --filter web test episode-player` → FAIL.
- [ ] **Step 3:** Implémenter : `<select aria-label={t.speed}>` (≥ 44 px, jetons de thème) ; `series.player.speed` devient « Vitesse » ; passer `episode.lines.map((l) => l.speaker)` au hook.
- [ ] **Step 4:** e2e : choisir 1,5× dans « Regarder ». Mettre à jour écran 14, décision (A, vitesses), ligne de backlog cochée.
- [ ] **Step 5:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, e2e `play screens-accessibility responsive` → verts.
- [ ] **Step 6:** `git commit -m "feat(series): donne une voix à chaque personnage et règle la vitesse (NS-403)"`
