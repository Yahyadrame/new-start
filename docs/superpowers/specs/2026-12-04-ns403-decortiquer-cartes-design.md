# NS-403, lot 2 : « Décortiquer » en cartes

## Intention

Remplacer la liste des expressions par des cartes, pour chercher le sens avant de le lire.

## Approches

- A, cartes à retourner l'une sous l'autre : petite, tout reste à portée.
- B, tout visible avec « Écouter » : la plus rapide, mais rien à chercher.
- C, une carte à la fois (**choisie par le porteur**) : une seule chose à l'écran, comme « Regarder » ; plus de code et de tests.

## Ce que fait l'écran

- Une carte et sa position (« 1 sur 4 »), puis « Précédente » et « Suivante », désactivées aux extrémités.
- Face avant : l'expression en anglais et « Voir le sens ». Un toucher retourne la carte : français et astuce. Un second toucher revient à l'anglais.
- Changer de carte revient à la face anglaise et coupe le son.
- « Écouter » lit l'expression anglaise avec la voix du navigateur, quelle que soit la face. Sans voix anglaise : même message que dans « Regarder », le reste marche.
- La carte est un vrai bouton, le texte retourné est annoncé aux lecteurs d'écran, cibles de 44 px, deux thèmes.
- Pas d'animation de retournement (choix du développeur : le contenu change sur place).

## Hors périmètre

Ajout au carnet, révisions, score, mémorisation de la position, changement d'API.

## Tests

Unitaires : retournement, navigation, retour à la face anglaise, lecture et sans voix. e2e et axe sur `/series/s1e01`. `docs/05-ecrans.md`, `docs/decisions.md` et `backlog/` mis à jour. Une PR sous 400 lignes, aucune dépendance nouvelle.
