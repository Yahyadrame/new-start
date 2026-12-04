# NS-403, lot 1 : l'étape « Regarder »

## Intention

La page d'un épisode ne montre que du texte. On veut pouvoir l'écouter, réplique par réplique, dans le lecteur prévu par la maquette (écran 14).

## Découpage de NS-403

1. Regarder (ce document). 2. Décortiquer (cartes des expressions). 3. Répéter (enregistrement et comparaison). 4. Jouer la scène, variante libre, état « en cours », nouveau déblocage.

## Approches

- Voix : **voix du navigateur** (retenue : 0 €, marche tout de suite, qualité variable selon le téléphone) ; fichiers Gemini préparés à l'avance (plus naturelle, environ 80 fichiers à produire et héberger) ; pas de son (n'entraîne pas l'écoute).
- Écran : **lecteur de la maquette avec ses 5 étapes** (retenu : les lots suivants s'y ajoutent) ; bouton « Écouter » sur la page actuelle (une PR, mais écran à refaire plus tard).

## Ce que fait l'écran

- En-tête actuel (retour, titre), puis la barre des étapes. « Regarder » et « Décortiquer » sont actives ; « Répéter », « Jouer » et « Libre » sont grisées, avec « Bientôt » pour les lecteurs d'écran.
- Regarder : le dessin de l'épisode, une réplique à la fois (personnage, anglais, français) et sa position (« 3 sur 12 »).
- Commandes : Précédente, Lecture / Pause, Suivante, Revoir (relit la réplique), vitesse 1× ou 0,75×, sous-titres EN, EN+FR (par défaut) ou aucun.
- Lecture enchaîne les répliques jusqu'à la dernière. Pause arrête ; reprendre relit la réplique en cours depuis son début.
- Après la dernière réplique : le teaser.
- Décortiquer : la liste actuelle des expressions, sans changement (les cartes viennent au lot 2).
- « J'ai terminé » reste sous le lecteur, quelle que soit l'étape : la règle de déblocage ne change pas.
- « [prénom] » est remplacé à l'écran et dans la voix.
- Sans synthèse vocale ou sans voix anglaise : un message le dit, Précédente et Suivante marchent toujours.
- Quitter la page ou changer d'étape coupe le son.
- Les deux thèmes, cibles de 44 px, vrais boutons.

## Hors périmètre

Audio préenregistré, voix différente par personnage, image par scène, mémorisation des réglages, changement d'API.

## Contraintes et tests

Aucune dépendance nouvelle (`speechSynthesis`, `Tabs` de `packages/ui`). PR sous 400 lignes. Tests unitaires de l'enchaînement avec une synthèse simulée ; e2e et axe sur l'écran. `docs/05-ecrans.md` et `backlog/` mis à jour, décision notée dans `docs/decisions.md`.
