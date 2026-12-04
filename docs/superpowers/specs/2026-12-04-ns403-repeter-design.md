# NS-403, lot 3 : « Répéter »

## Besoin
La personne dit une réplique à voix haute et voit quels mots ont été reconnus. La note de prononciation détaillée attend la V2.

## Comportement
- L'onglet « Répéter » s'active. Toutes les répliques de l'épisode, une à la fois, « Précédente » et « Suivante » toujours disponibles.
- Pour chaque réplique : texte anglais et français, « Écouter le modèle », bouton micro (un appui pour commencer, un autre pour finir, 60 s au plus).
- Après l'envoi : chaque mot est marqué reconnu ou « pas reconnu » (jamais « faux »), avec un soulignement et un texte pour les lecteurs d'écran, pas la couleur seule. « Réessayer » relance.
- Accord vocal demandé avant le premier enregistrement (fenêtre existante, texte propre à la série). L'audio n'est pas gardé.
- Refus, micro absent ou écoute indisponible : message simple ; on peut toujours écouter et passer.
- Rien n'est enregistré côté serveur, rien ne bloque « J'ai terminé », pas d'XP.

## Comparaison
Dans le navigateur : minuscules, sans ponctuation, apostrophes unifiées, puis plus longue suite de mots communs dans l'ordre (un mot en trop ne décale pas le reste). Le prénom n'est jamais marqué (la transcription l'écrit mal). Limite : « you're » et « you are » comptent comme différents.

## Approches
1. **Retenue** : route existante `POST /onboarding/level-test/transcribe`, comparaison dans le navigateur. API inchangée ; nom de route trompeur.
2. Route dédiée à la série, comparaison côté serveur : plus de code pour un besoin absent.
3. Reconnaissance du navigateur : absente de Firefox, instable sur iPhone, hors de notre accord vocal.

## Non
Note en pourcentage, historique, réécoute de sa propre voix, changement d'API.

## Laissé à l'implémentation
Déplacer vers `shared/` le hook d'enregistrement et l'appel de transcription (la série ne doit pas importer `onboarding`). Tests unitaires pour la comparaison et l'écran, e2e d'accessibilité, deux thèmes.

## Coût
0 € : quota gratuit de transcription Groq, partagé avec le reste de l'appli.
