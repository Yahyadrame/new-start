# Sprint 8 : une appli plus vivante

Conception : `docs/plan-animations.md`. Maquettes à ouvrir dans le navigateur : `design/animations/index.html`. Décisions du 17/12 dans `docs/decisions.md`. Une PR fait moins de 400 lignes, avec ses tests unitaires. Tout est codé, sans vidéo ni image lourde, et chaque animation a sa version calme pour `prefers-reduced-motion`.

Ordre : NS-801, puis NS-802 et NS-803, puis NS-804 et NS-805, puis NS-806, NS-807, NS-808 et NS-809.

## NS-801 Socle sonore et mouvement (S)
- [x] Un seul contexte audio et la fanfare de fin respecte le son coupé. (PR1)
- [x] Un petit module de mouvement partagé : durées, courbes, `useReducedMotion`. (PR1)
- [x] Une seule façon de faire parler la voix du téléphone : `listen-game`, `stress-game`, `say-it-game` et `use-line-player` passent par `speak` de `shared/sound`. (PR2)

## NS-802 Juste ou raté vivant dans les jeux (M)
- [x] Verdict animé (la bonne réponse rebondit, la mauvaise secoue doucement), son court qui respecte le son coupé et mot de Kiki en anglais (« Nice! », « Almost! », « 3 in a row! »), dans les 4 jeux à choix. (PR1)
- [x] Jauge de la série de bonnes réponses et écran de fin (avec NS-808). (PR2) « Raté » est devenu « Presque » (PR1).

## NS-803 Personnage qui parle (M)
- [x] Logique pure : bouche à deux nombres, chronologie des mots, 11 humeurs, mouvement doux (`shared/character`). (PR1)
- [x] Composant `TalkingCharacter` : dessin SVG de Kiki, clignement, sourcils, une seule boucle d'images, arrêt hors écran. (PR2)
- [x] Repris du personnage de l'accueil et des pièces de stickers, clair et sombre. (PR3)

## NS-804 Mots qui s'allument (M)
- [x] Les mots de la réplique s'allument quand ils sont dits (fond vert, texte noir) dans « Regarder », avec une durée estimée mot par mot. (PR1)
- [x] Même chose sur les boutons « Écouter » : « Répéter », « Décortiquer », « Jouer » et « Libre ». (PR2)
- [x] Les heures exactes des mots viennent de Groq Whisper, déjà utilisé, avec NS-805. (NS-805 PR1)

## NS-805 Piste de bouche fabriquée avec les voix (M)
- [x] `gen-audio.ts` produit, pour chaque réplique, les ouvertures de bouche et les heures des mots, moins de 5 Ko par épisode. (PR1 heures des mots, PR2 bouche par les sons du dictionnaire CMU)

## NS-806 Lecteur de série au format vidéo (L)
- [x] Lecteur 16:9, décor en trois couches, caméra douce, personnage qui parle et autre qui écoute, sous-titres, vitesse, répéter la réplique, plein écran paysage.
- PR1 : lecteur et décor du café. PR2 : caméra et plein écran. PR3 : deuxième décor (la rue, avec Jade).

## NS-807 Moment « À toi » (M)
- [x] Après la réplique, l'élève répète ; l'écran affiche « J'ai entendu… » et le personnage réagit (rit gentiment, corrige).

## NS-808 Fin de partie vivante (S)
- [x] Le personnage réagit, les progrès réels s'affichent (XP, ce qui a été revu), sans faux chiffres.

## NS-809 Écran « Aujourd'hui » (L)
- [x] Accueil du jour avec le personnage, épisode du jour, défi de 2 minutes, série de jours avec 2 jours de repos par semaine.
- [x] Surprise après le défi : expression du jour et scène bonus.
- [x] Rappel doux, jamais de message qui culpabilise.
