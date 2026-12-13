# NS-417 : quiz de niveau qui s'adapte

## But

Le test actuel est un long échange écrit avec Jade (5 questions). Le porteur veut un test attirant et varié, dans l'esprit de Duolingo, qui donne envie de continuer après l'inscription. Il reste après la création du compte.

Hors sujet : test avant l'inscription, niveau C2, copie des dessins ou du personnage de Duolingo.

## Parcours

1. 8 questions rapides, avec barre de progression.
2. 2 questions à Jade, à l'écrit ou à la voix (micro actuel).
3. Fête au résultat : niveau, 3 points forts, 3 points à travailler (écran actuel, animé).

## Les questions rapides

Quatre formes : choisir l'image d'un mot, écouter et choisir (voix du navigateur, bouton pour réécouter), remettre des mots dans l'ordre, compléter une phrase. Un mot anglais touché est lu à voix haute, et le bouton pour couper le son déjà en place s'applique.

Après chaque réponse : vert ou rouge, la bonne réponse, un son, puis « Continuer ».

Banque de 8 questions par niveau (A1 à C1), soit 40, écrites dans `packages/shared`. Images : petits dessins SVG originaux.

## Adaptation

On commence en A2. Bonne réponse : la question suivante monte d'un niveau. Mauvaise : elle descend d'un niveau. Aucune question ne revient. Le niveau du quiz est le niveau le plus haut réussi au moins deux fois, sinon A1. Tout se calcule dans le navigateur, sans appel à l'IA.

Si l'appareil n'a pas de voix anglaise, les questions d'écoute sont remplacées.

## Jade et le résultat

Jade pose 2 des 5 questions actuelles, choisies selon le niveau du quiz : A1-A2 (1, 2), B1 (2, 3), B2-C1 (4, 5). L'IA reçoit les deux réponses et le niveau du quiz, et rend le résultat au format actuel, plafonné à C1. Coût : 0 €, un seul appel comme aujourd'hui.

Si l'IA ne répond pas, on garde l'écran d'erreur actuel et la personne renvoie sa réponse.

## Changement d'API

`POST /onboarding/level-test/answer` : `position` passe de 1-5 à 1-2, et le corps gagne `quizLevel`. Le serveur fait confiance à ce niveau : tricher ne change que son propre parcours. Le web et l'API sont livrés ensemble. La table `LevelTestAnswer` ne change pas.

Pendant le déploiement, un test commencé sur l'ancienne version doit être repris depuis le début.

## Approches

- A. Questions fixes et variées : simple, mais trop facile ou trop dur selon la personne.
- **B. Quiz qui monte ou descend (choisi)** : adapté à chacun, sans coût.
- C. Tout généré et jugé par l'IA : plus lent, résultats moins fiables, quotas vite atteints.

## Découpage

1. Banque de questions et règle d'adaptation, avec tests.
2. Écrans des 8 questions.
3. Jade en 2 questions, API, fête au résultat. Le quiz devient visible à cette étape.

Refaire le test depuis le profil fera l'objet d'un ticket séparé.

## Accessibilité

Vrais boutons, deux thèmes, couleur toujours doublée d'un texte, mots à ordonner au toucher ou au clavier (pas de glisser obligatoire), animations coupées si l'appareil le demande.
