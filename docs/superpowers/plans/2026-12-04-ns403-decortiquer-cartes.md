# NS-403 lot 2 : cartes de « Décortiquer » Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer la liste des expressions par une carte à la fois, à retourner et à écouter.

**Architecture:** Un composant `ExpressionCards` tient la position ; sa carte interne est montée avec `key={index}`. Elle appelle `useLinePlayer([en])` : un seul texte, donc pas d'enchaînement, et le démontage coupe le son et revient à la face anglaise.

**Tech Stack:** React, `Button` de `@newstart/ui`, Lucide, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-ns403-decortiquer-cartes-design.md`

## Global Constraints

- Aucune dépendance nouvelle, aucun changement d'API, PR sous 400 lignes.
- Textes dans `fr.json` ; vrais boutons, cibles ≥ 44 px, deux thèmes, pas d'animation.

## Review Focus

- « [prénom] » dans une expression : remplacé à l'écran et dans la voix (test, tâche 1).
- Changer de carte pendant la lecture : le son est coupé (test, tâche 1).
- Expression longue à 320 px : pas de défilement horizontal (couvert par `e2e/responsive.spec.ts`).

---

### Task 1: Composant et branchement

**Files:**
- Create: `apps/web/src/features/series/expression-cards.tsx`, `expression-cards.test.tsx`
- Modify: `episode-screen.tsx` (le contenu de l'onglet `breakdown`), `episode-screen.test.tsx`, `apps/web/src/shared/i18n/fr.json`

**Interfaces:**
- Consumes: `useLinePlayer(texts)` → `{ replay, voiceAvailable }`.
- Produces: `ExpressionCards({ expressions: Episode['expressions'], name: string })`.
- Textes : `series.cards` = `see` « Voir le sens », `listen` « Écouter », `previous` « Précédente », `next` « Suivante » ; réutiliser `series.player.position` et `series.player.noVoice`.

- [ ] **Step 1: Tests qui échouent** (synthèse simulée comme dans `episode-screen.test.tsx`)
  - « montre l'anglais d'abord » : « 1 sur N », texte `en` présent avec `lang="en"`, `tip` absent.
  - « retourne la carte puis revient » : toucher la carte montre `fr` et `tip` ; second toucher les retire.
  - « revient à l'anglais en changeant de carte et coupe le son » : après retournement et « Écouter », « Suivante » donne « 2 sur N », `tip` absent, `cancel` appelé.
  - « désactive les extrémités » : « Précédente » désactivée à 1, « Suivante » à N.
  - « lit l'expression anglaise, sans enchaîner » : « Écouter » appelle `speak` une fois avec `en`, même carte retournée ; `onend` ne change pas la position.
  - « sans voix anglaise » : « Écouter » désactivé, `noVoice` affiché, la carte se retourne.
  - « remplace [prénom] » : à l'écran et dans le texte lu.
- [ ] **Step 2:** `pnpm --filter web test expression-cards` → FAIL (module absent).
- [ ] **Step 3: Implémenter.** La carte est un `<button type="button">` dans une zone `aria-live="polite"` ; « Écouter » (icône `Volume2`) appelle `replay`.
- [ ] **Step 4:** Brancher dans `episode-screen.tsx` (retirer la liste et `heading`) ; adapter le test « Décortiquer » (il voit `en`, plus `tip`).
- [ ] **Step 5:** `pnpm --filter web test series`, `pnpm lint`, `pnpm typecheck` → verts.
- [ ] **Step 6:** `git commit -m "feat(series): présente les expressions en cartes (NS-403)"`

### Task 2: e2e et documentation

**Files:** `apps/web/e2e/` (le test de `/series/s1e01` qui ouvre « Décortiquer »), `docs/05-ecrans.md`, `docs/decisions.md`, `backlog/sprint-4-serie-themes.md`

- [ ] **Step 1:** e2e : ouvrir « Décortiquer », « Voir le sens » visible, toucher la carte, l'astuce apparaît, « Suivante » donne « 2 sur N » ; axe sans violation.
- [ ] **Step 2:** Mettre à jour l'écran 14, noter la décision (forme C), cocher « Étape Décortiquer ».
- [ ] **Step 3:** `pnpm test`, `pnpm build`, e2e → verts.
- [ ] **Step 4:** `git commit -m "chore(series): vérifie et documente les cartes (NS-403)"`
