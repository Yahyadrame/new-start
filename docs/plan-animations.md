# Plan des animations : rendre l'appli plus vivante

Analyse du 17/12/2026. Aucun code modifié, rien installé. Ce document propose, le porteur choisit.

## 0. Planches jouables (version 2, après retour du porteur)

La première planche (`design/maquette-animations.html`, silhouettes et mascotte simple) a été jugée trop sage. Nouvelle version, à ouvrir dans le navigateur : **`design/animations/index.html`**.

| Fichier | Contenu |
| --- | --- |
| `index.html` | Les 3 directions jouées en direct, le choix, la recommandation, poids et fluidité, questions |
| `serie.html` | L'épisode en format vidéo 16:9 : deux scènes (le café, la rue la nuit), téléphone, plein écran paysage, ordinateur ; sous-titres karaoké, FR au choix, vitesse, « répéter la réplique », moment « À toi » avec « J'ai entendu… » et réaction du personnage |
| `jeux.html` | Vrai ou faux, Mot manquant, Écoute et choisis : personnage qui réagit en anglais, jauge, série de bonnes réponses, bandeau du bas, fin de partie avec ce qui a été revu |
| `quotidien.html` | Écran « Aujourd'hui » (4 moments : matin, défi fait, tout fait, jour de repos), rappel doux, série de jours avec repos, surprise après le défi |
| `kit.js`, `kit.css` | Le moteur commun : personnage SVG qui parle (bouche à deux nombres, clignement, sourcils, regard, rotation de tête simulée, main), sons synthétisés, voix du navigateur, une seule boucle d'images arrêtée hors écran |
| `scene.js`, `scene.css` | Le lecteur de la série : décor en 3 couches, caméra, distribution, répliques |

Tout est codé (SVG, CSS, JS), sans bibliothèque, sans image, sans fichier son, sans vidéo. Code commun et lecteur : environ 23 Ko compressés en tout, non minifiés. Les personnages (toi, Sam, Jade) reprennent le style 3D doux du héros de l'accueil et des portraits essais.

**Trois directions** (même moteur, réglage de rendu) :
- **A, dessin animé net** : aplats et contour noir comme les stickers, caméra fixe. Le plus léger.
- **B, studio 3D doux** : volumes en dégradés, caméra qui glisse, parallaxe. **Recommandée** : continuité avec l'inscription et l'accueil.
- **C, cinéma de nuit** : bandes noires, lumière de côté, caméra lente. Bon candidat pour le plein écran de la série.

**Panier pour commencer** : (1) le personnage qui parle et la piste de bouche fabriquée avec les voix, (2) l'épisode en format vidéo avec un moment « À toi », (3) les réactions dans les jeux (un composant pour six jeux).

**Vraie 3D (Three.js)** non maquettée : environ 150 Ko de bibliothèque plus 300 Ko à 1 Mo par personnage, modélisation longue ou payante, contraire à la décision « sans 3D lourde » du 28/11.

**Nouvelles questions** : direction choisie ; « toi » joué par le personnage de l'accueil ou plus tard par l'avatar de l'élève ; prénom de ce personnage ; réactions des jeux en anglais ; un ou deux jours de repos par semaine.

## 1. Ce que l'appli montre aujourd'hui

Relevé dans le code (`apps/web/src/features`).

**Série** (`series/`)
- Liste des épisodes : un petit dessin SVG de 64 px par épisode (`episode-art.tsx`), un titre, un résumé, un bouton. Rien ne bouge.
- Étape « Regarder » (`episode-player.tsx`) : le même dessin de 64 px, le nom de la personne qui parle, la phrase en anglais et en français, des boutons lecture, vitesse et sous-titres. La voix joue (fichiers Gemini pour Jade et « toi », sinon voix du téléphone) mais l'écran ne bouge pas pendant qu'elle parle.
- « Décortiquer », « Répéter », « Jouer », « Libre » : du texte et des boutons. Dans « Jouer » et « Libre » (`scene.tsx`), les répliques sont des bulles sans avatar ; elles apparaissent d'un coup.
- Répéter : après l'essai, les mots non reconnus sont soulignés (`spoken-result.tsx`). C'est juste, mais sec.

**Jeux** (`games/`)
- Liste : un logo SVG par jeu, propre et fixe.
- Pendant une partie : aucune image. Une consigne, des boutons, puis « Juste. » ou « Raté. » en texte (`quiz-round-view.tsx`). Ce composant sert à presque tous les jeux à choix.
- Fin de partie (`game-end.tsx`) : un trophée Lucide qui « pop », trois cases de chiffres, une petite fanfare.

**Discussions** : sobres, façon WhatsApp. Seul « en train d'écrire » pulse. La correction « Plus naturel » s'affiche d'un bloc.

**En chiffres**
- Animations dans les écrans de l'appli : 3 (le « pop » de fin de partie, le même sur le résultat du test de niveau, la pulsation « en train d'écrire »). Les seules vraies animations sont sur le démarrage, Bienvenue et la page de pause.
- Sons : 3, synthétisés dans le navigateur, sans fichier (`shared/sound/sound.ts`, `games/end-sound.ts`).
- Personnage animé : aucun. Le héros de Bienvenue est une image fixe (`public/welcome/hero.webp`, 31 Ko).
- La bibliothèque Motion, prévue dans `docs/04-design-system.md`, n'est pas installée.

Le porteur a raison : séries et jeux sont surtout du texte.

**Deux petits défauts vus en passant**
- La fanfare de fin de partie joue même quand le son est coupé (`end-sound.ts` ne lit pas `isMuted`).
- Deux `AudioContext` et trois façons de faire parler la voix du téléphone (`sound.ts > speak`, `listen-game.tsx > say`, `use-line-player.ts`). À regrouper avant d'ajouter des sons.

## 2. Ce que nous avons déjà et qui peut servir

- **Les pièces des stickers** (`packages/ui/src/stickers/parts.ts`) : un visage rond vert avec 11 paires d'yeux, 5 sourcils, 13 bouches (fermée, « o », grand sourire, ondulée…). C'est un vrai jeu d'expressions, dans notre style, déjà validé. De quoi faire un visage qui parle sans aucune image.
- **Les silhouettes des contacts** (`NeutralAvatar`) : sans visage, voulues neutres. On peut les faire « parler » par un anneau ou des barres, sans leur ajouter de bouche.
- **Les dessins des épisodes** (`episode-art.tsx`) : en SVG, faciles à animer (vapeur du café, éclair qui clignote, lettre qui s'ouvre).
- **Les voix enregistrées** : 47 fichiers, 1 Mo en tout. Le script `packages/ai/scripts/gen-audio.ts` utilise déjà ffmpeg.
- **La transcription Groq** demande déjà l'heure de chaque mot (`providers/groq.ts`, `timestamp_granularities[]=word`). On peut s'en servir une fois, au moment de fabriquer les voix, pour savoir quand chaque mot est dit.
- **Ce que l'élève a dit** : `use-spoken-attempt.ts` reçoit le texte entendu. Aujourd'hui on n'en montre que les mots manqués. On peut montrer la phrase entendue telle quelle.
- **Le style d'animation en place** : petites animations CSS (`end-pop`, `typing-dot`) et une règle globale `prefers-reduced-motion` dans `globals.css`.

## 3. Ce qu'on retient de la vidéo d'exemple (Kamo)

Le dossier `kamo-reference` a été lu hors du dépôt, sans rien copier. On ne reprend ni le caméléon, ni sa police (Baloo), ni ses couleurs.

**Comment elle est faite**
- Une scène en Canvas 2D (`scene.js`, 19 Ko, 168 lignes) redessinée à chaque image, avec une caméra qui zoome d'un personnage à l'autre.
- Les voix viennent de **Kokoro**, une synthèse vocale libre (licence Apache 2.0) qui tourne sur l'ordinateur, sans compte ni quota. Le script `tts.py` récupère, pour chaque réplique, la durée de chaque son (phonème).
- La bouche est pilotée par deux nombres seulement : l'ouverture et l'arrondi. Une table de 26 lignes donne ces deux nombres pour chaque phonème (« a » très ouvert, « u » rond, « m » et « p » fermés). Un petit lissage sur quelques centièmes de seconde évite que la bouche saute.
- La chronologie est fixe (`tl.py`) : chaque réplique a son heure de départ. L'erreur drôle (« See you, spoon? ») est écrite à l'avance.
- Bruitages et musique synthétisés par calcul (`audio.py`) : notes, glissandos, petite musique de marimba qui baisse quand quelqu'un parle.
- Le README le dit lui-même : dans une appli, il faut séparer le personnage de la chronologie et le piloter par états (écoute, parle, réussite, erreur).

**Ce qu'on reprend**
- La bouche à deux nombres (ouverture, arrondi) et la table phonème vers bouche. C'est simple, léger et très convaincant. On la dessine en SVG avec nos pièces de stickers.
- Le personnage piloté par états : `idle`, `speaking`, `listening`, `happy`, `oops`.
- La carte de phrase qui apparaît, dont les mots s'allument, et la petite barre de progression qui « tinte » à chaque réussite.
- Les bruitages synthétisés : même méthode que nos sons actuels, aucun fichier.

**Ce qu'on laisse**
- Le Canvas redessiné en entier 60 fois par seconde avec une caméra : trop lourd pour un téléphone d'entrée de gamme, pas de thème clair et sombre, pas de texte accessible. Chez nous, seul le tracé de la bouche change, dans un SVG.
- La musique de fond : elle gêne l'écoute et le micro.
- La chronologie figée : chez nous, l'erreur vient de ce que l'élève a vraiment dit.

**Poids et coût de cette méthode**
- Dans l'appli : un composant de quelques Ko. Les données de bouche, à 25 images par seconde et deux chiffres par image, font environ 150 octets par réplique, soit 3 à 4 Ko par épisode. Avec les heures des mots, moins de 5 Ko par épisode. La vidéo, elle, pèse 7,6 Mo : on ne livre jamais de vidéo.
- Kokoro : gratuit. Le modèle (environ 300 Mo) ne sert que sur l'ordinateur qui fabrique les voix, il n'est jamais envoyé aux téléphones. Le faire tourner dans le navigateur (version web de Kokoro) demanderait de télécharger 80 Mo ou plus : exclu.
- Deux façons d'obtenir les phonèmes, toutes deux à 0 € :
  - **Garder les voix Gemini déjà validées** (Jade et « toi ») : la transcription Groq donne l'heure de chaque mot, on découpe chaque mot en phonèmes avec un outil libre (le même que Kokoro utilise), et on répartit ces phonèmes dans la durée du mot. Un peu moins précis, invisible sur un visage de 40 à 64 px.
  - **Passer les voix de la série à Kokoro** : phonèmes exacts, plus de quota Gemini, Sam, Leo et Mrs. Carter enregistrés en une soirée. Mais les voix changent, et Jade et « toi » ont déjà été validées à l'oreille. À écouter avant de décider (question 2).
- Les services payants qui donnent la bouche directement (visèmes Azure, horodatage ElevenLabs) ne servent à rien ici : la méthode Kokoro fait la même chose gratuitement.

## 4. Les idées, de la plus utile à la moins utile par rapport à l'effort

Chaque idée réutilise un petit nombre de composants communs (liste en section 6).

### 1. Juste ou raté, enfin vivant (jeux) : effort petit

- **Où** : `QuizRoundView`, donc Vrai ou faux, Mot manquant, Écoute, Accent, Défi du jour et Révisions d'un coup. Puis Associer et Contre la montre.
- **Ce qu'on voit** : le bon choix grossit un instant et se remplit de vert. Un mauvais choix tremble deux fois (150 ms) puis le bon s'allume. Un bandeau monte du bas avec « Juste » ou « Presque. La bonne réponse : … », et le bouton « Suivant » dedans, à portée de pouce. Une petite série de bonnes réponses s'affiche à côté du compteur (« 3 de suite »), sans rien retirer quand elle s'arrête.
- **Ce qu'on entend** : le son juste actuel, un son raté plus doux et moins grave que l'actuel, un petit son de série à 3 et à 5.
- **Pourquoi** : la réponse se sent avant de se lire. Le bandeau en bas garde le pouce au même endroit, la partie va plus vite. La bonne réponse reste affichée assez longtemps pour être retenue.
- **Comment** : CSS seulement (transform et opacity), dans `QuizRoundView` et un composant `AnswerSheet`. Sons ajoutés dans `shared/sound` (synthétisés, 0 Ko). Profiter du passage pour corriger le son coupé ignoré.

### 2. Les mots qui s'allument quand ils sont dits : effort moyen

- **Où** : Regarder, Répéter, les répliques de Jouer et Libre, Dis-le, Écoute (après la réponse).
- **Ce qu'on voit** : pendant que la voix parle, chaque mot passe au surligneur vert au moment où il est prononcé, comme un karaoké. À 0,5× les mots avancent lentement, à 1,5× vite. On peut toucher un mot pour réentendre la phrase.
- **Pourquoi** : l'élève relie le son et l'écrit, c'est là qu'on apprend la prononciation et le découpage des phrases (« gonna », mots avalés). Les yeux ont quelque chose à suivre, l'attention tient mieux.
- **Comment** :
  - Fichiers enregistrés : à la fabrication des voix, on récupère l'heure de chaque mot (Groq, ou Kokoro directement) et on la range dans `audio-manifest.json`. Pendant la lecture, on compare `audio.currentTime` à ces heures. 0 €.
  - Voix du téléphone : l'événement `boundary` de la synthèse vocale donne le mot en cours sur Android et Chrome. Là où il manque (souvent iPhone), on répartit les mots sur la durée selon leur longueur.
  - Un composant `SpokenLine` et un petit hook `useWordClock`, branchés sur `useLinePlayer` qui existe déjà. On en profite pour faire passer les jeux par ce même lecteur.
  - En thème clair, le vert reste un fond, jamais une couleur de texte : le mot dit prend un fond vert et reste noir.

### 3. Un visage qui parle et qui réagit : effort moyen

- **Où** : en haut de Regarder et de Répéter, dans Dis-le, sur la fin de partie et la fin d'épisode. Petit (40 à 64 px) à côté d'une bulle, jamais en plein écran.
- **Ce qu'on voit** : un visage rond fait des pièces de nos stickers. Sa bouche suit les sons de la voix comme dans la vidéo d'exemple, il cligne des yeux de temps en temps. Il change d'expression selon ce qui se passe : content sur une bonne réponse, sourcils levés et bouche ondulée sur une erreur, yeux tournés vers le micro pendant que l'élève parle.
- **Ce qu'on entend** : la voix du personnage, rien de plus. Il se tait et ne bouge plus quand le micro est ouvert, pour que le micro ne capte pas sa voix (règle déjà appliquée dans le code).
- **Pourquoi** : c'est le moment « Duolingo ». On a l'impression de parler à quelqu'un. Les erreurs deviennent drôles plutôt que pénibles.
- **Comment** :
  - Un composant `TalkingFace` en SVG dans `packages/ui`, piloté par un état (`idle`, `speaking`, `listening`, `happy`, `oops`) et, pendant la parole, par deux nombres : ouverture et arrondi de la bouche (méthode de la section 3).
  - La piste de bouche est calculée une fois, à la fabrication des voix, et rangée dans le manifeste. On la lit avec `audio.currentTime`. Pas de Web Audio en direct, qui coupe parfois le son sur iPhone.
  - Voix du téléphone (répliques avec le prénom, voix pas encore enregistrées) : la bouche s'ouvre et se ferme sur chaque mot, sans phonèmes.
- **À trancher** : qui est ce visage. Voir la question 1.

### 4. « J'ai entendu… » : l'erreur drôle et sa correction : effort petit (après l'idée 3, sinon moyen)

- **Où** : Répéter et Dis-le, après un essai au micro.
- **Ce qu'on voit** : le visage dit en bulle « J'ai entendu : See you *spoon* ? » avec le mot de travers, puis « Tu voulais dire : See you *soon* ». Le mot juste s'allume, la voix le redit lentement, et le bouton micro revient tout de suite pour un deuxième essai.
- **Pourquoi** : l'élève voit ce que son anglais a donné, c'est souvent drôle, et c'est la meilleure leçon de prononciation possible. Le rire désamorce la peur de parler.
- **Comment** : le texte entendu existe déjà dans `use-spoken-attempt.ts`, il suffit de le renvoyer. `compareWords` dit déjà quels mots ont raté. Aucun appel en plus, 0 €. Limite : la transcription corrige parfois d'elle-même vers une phrase plausible, l'erreur ne sera donc pas toujours visible. Garder un ton gentil : le personnage rit avec l'élève, pas de lui.

### 5. Fin de partie et fin d'épisode qui récompensent : effort petit

- **Où** : `GameEnd` et `FinishEpisode`.
- **Ce qu'on voit** : les XP comptent jusqu'à leur valeur, la barre de niveau avance du bon morceau, le visage est content. On rappelle une chose concrète apprise : « Tu as dit 8 phrases à voix haute » ou « Nouvelle expression : to be broke ». Pour un épisode, une ligne de suspense vers le suivant (le `teaser` existe déjà).
- **Pourquoi** : on voit le progrès. Le suspense donne envie de revenir demain, sans menace.
- **Comment** : CSS et un petit compteur. Les chiffres viennent des données déjà là. Pas de confettis.

### 6. La scène « Jouer » comme une vraie conversation : effort petit à moyen

- **Où** : `scene.tsx` (Jouer et Libre).
- **Ce qu'on voit** : l'avatar du personnage à côté de ses bulles. Ses bulles arrivent avec un court glissement, précédées de « en train d'écrire » (le composant `TypingBubble` existe). Ses mots s'allument quand il parle (idée 2). La correction de l'élève (« Plus naturel ») glisse sous sa bulle au lieu d'apparaître d'un coup.
- **Pourquoi** : la scène ressemble aux discussions que l'élève connaît déjà. L'attente de la réponse devient un petit suspense plutôt qu'un texte « Envoi… ».
- **Comment** : réutiliser `ContactAvatar`, `TypingBubble` et l'animation d'arrivée des bulles (faite une fois, partagée avec les discussions).

### 7. Des dessins d'épisode qui bougent : effort petit

- **Où** : liste de la série et étape Regarder.
- **Ce qu'on voit** : chaque dessin a sa petite boucle, jouée à l'arrivée puis au toucher : la porte s'entrouvre, la vapeur du café monte, l'éclair clignote, la lettre s'ouvre. Dans Regarder, le dessin est plus grand et sert de décor. L'épisode du jour est mis en avant en haut de la liste.
- **Pourquoi** : la série prend une ambiance, chaque jour a son image. On retrouve facilement où on en est.
- **Comment** : animations CSS sur les tracés SVG existants de `episode-art.tsx`.

### 8. Les sons de l'appli rangés en un seul endroit : effort petit

- **Où** : `shared/sound`.
- **Ce qu'on entend** : une petite famille de sons de même timbre : toucher, juste, raté doux, série, fin, niveau gagné. Tous synthétisés, aucun fichier, comme dans la vidéo d'exemple.
- **Pourquoi** : des sons cohérents donnent une identité. Un raté doux ne vexe pas.
- **Comment** : un seul `AudioContext`, une seule fonction `play(name)`, qui respecte toujours le son coupé. Sert aux idées 1, 4 et 5. Peut être fait avec l'idée 1.

### 9. Progrès qui se remplit : effort petit

- **Où** : `progress-screen.tsx`.
- **Ce qu'on voit** : à l'ouverture, la barre de niveau se remplit jusqu'à sa valeur, les jours actifs de la semaine s'allument l'un après l'autre.
- **Pourquoi** : on sent le chemin parcouru.
- **Comment** : CSS, une fois par ouverture.

### 10. Vibration légère sur une bonne réponse : effort petit

- **Où** : jeux, avec l'idée 1.
- **Comment** : `navigator.vibrate(10)`. Marche sur Android, rien sur iPhone (le navigateur ne le permet pas). Coupée avec le son.

### 11. Logos des jeux qui réagissent au toucher : effort petit, utilité faible

- Le dessin du logo fait un petit mouvement quand on appuie sur « Jouer ». Joli, mais n'aide pas à mieux parler. À garder pour la fin.

### 12. Le héros de Bienvenue qui parle : effort grand, peut devenir payant

- Le héros est une image 3D fixe. Le faire parler demanderait de nouvelles images (bouches, poses) qui gardent exactement le même visage. Possible avec un générateur d'images, mais souvent payant et long à rendre cohérent. Sans coût, on peut lui faire « respirer » légèrement et faire sortir ses bulles l'une après l'autre. Pas recommandé pour commencer.

## 5. Les trois par lesquelles commencer

1. **Idée 1, juste ou raté vivant, avec l'idée 8 (les sons rangés).** Petit effort, un seul composant touché, et six jeux changent d'un coup. Le porteur le voit tout de suite sur son téléphone. Corrige au passage le son qui joue quand il est coupé.
2. **Idée 2, les mots qui s'allument.** C'est le socle de tout ce qui parle : la même étape de fabrication donne les heures des mots et la piste de bouche du visage. C'est aussi l'idée qui aide le plus la prononciation. 0 €.
3. **Idée 3 puis 4, le visage qui parle et « J'ai entendu… ».** C'est le moment de la vidéo d'exemple, fait avec nos propres pièces. L'idée 4 ne coûte presque rien une fois le visage prêt.

Découpage proposé en tickets (chacun sous 400 lignes, avec ses tests) : sons regroupés, retour juste/raté, heures des mots et piste de bouche dans le manifeste, `SpokenLine`, `TalkingFace`, « J'ai entendu… », fin de partie.

## 6. Composants réutilisables à créer

| Composant | Rôle | Où il sert |
| --- | --- | --- |
| `play(name)` dans `shared/sound` | Tous les sons, un seul `AudioContext`, respecte le son coupé | Jeux, fins, erreurs |
| `AnswerSheet` | Bandeau du bas « Juste » ou « Presque », avec Suivant | Tous les jeux |
| `useWordClock` | Dit quel mot est prononcé et la forme de bouche en ce moment | Série, jeux, scène |
| `SpokenLine` | Phrase dont les mots s'allument | Regarder, Répéter, Jouer, Dis-le, Écoute |
| `TalkingFace` (dans `packages/ui`) | Visage SVG piloté par état, bouche à deux nombres, clignement | Série, jeux, fins |
| `HeardBubble` | « J'ai entendu… / Tu voulais dire… » | Répéter, Dis-le |
| Animation d'arrivée des bulles | Glissement court | Scène, discussions |

## 7. Règles techniques

- **Bibliothèque** : presque tout se fait en CSS (transform et opacity) et en SVG, comme le démarrage et Bienvenue aujourd'hui. Motion (gratuite) n'est pas installée ; on ne l'ajoute que si une animation de sortie ou de mise en page le demande vraiment. Pas de Lottie, pas de Rive (décision du 28/11), pas de Canvas plein écran.
- **Téléphone d'entrée de gamme** : on n'anime que `transform` et `opacity`, plus le tracé de la bouche. Une boucle d'image (`requestAnimationFrame`) ne tourne que pendant qu'une voix parle, et s'arrête quand l'onglet est caché.
- **Connexion lente** : aucune image ni son à télécharger en plus. Moins de 5 Ko de données par épisode.
- **Mouvement réduit** : avec `prefers-reduced-motion`, le visage garde une expression fixe par moment, les mots changent de couleur sans glisser, les bandeaux apparaissent sans monter. La règle de `globals.css` couvre le CSS ; `useWordClock` doit aussi la lire.
- **Durées** : 150 à 250 ms (`docs/04-design-system.md`). Pas de rebond, sauf le « pop » de récompense déjà en place.
- **Accessibilité** : le texte reste du vrai texte. Les mots qui s'allument ne sont pas annoncés un à un au lecteur d'écran. Le visage est décoratif (`aria-hidden`). Le bandeau du bas garde `role="status"`.
- **Les deux thèmes** : le vert reste un fond en clair, un seul élément vert dominant par écran. Pendant le karaoké, c'est le mot dit qui porte le vert ; le bouton principal passe alors en contour.

## 8. Où ne rien ajouter

- **Les discussions avec les contacts** : elles doivent rester sobres comme WhatsApp. Seulement l'arrivée des bulles et la correction qui glisse. Pas de visage qui réagit à chaque message, pas de son à chaque envoi.
- **Pendant que le micro écoute** : ni son, ni voix, ni personnage qui bouge.
- **Contre la montre** : 150 ms de retour, puis la question suivante. Pas de bandeau.
- **Connexion, inscription, profil, réglages, console d'administration et tout ce qui touche au paiement** : rien.
- **Le test de niveau** : il reste calme et neutre, sans réaction sur juste ou faux.
- **Pas de musique de fond**, même si la vidéo d'exemple en a une.
- **Pas de culpabilité** : pas de personnage triste quand on n'a pas joué, pas de notification « Jade t'attend », pas de série perdue mise en scène. Le texte « Joue aujourd'hui pour continuer » pourrait devenir « Une partie aujourd'hui et tu fais 4 jours » (à valider).
- **Pas de confettis, pas d'effets néon, pas d'étincelles** (liste « Humaniser l'interface »).

## 9. Ce qui serait payant

Rien dans les idées 1 à 11. Tout repose sur ce qui est gratuit : voix Gemini déjà enregistrées (quota gratuit), transcription Groq (quota gratuit, une fois par fichier), ffmpeg, Kokoro et son découpage en phonèmes (libres, sur l'ordinateur), voix du téléphone.

À signaler :
- Visèmes Azure ou horodatage ElevenLabs : payants au-delà de petits quotas, et inutiles avec la méthode Kokoro.
- Nouvelles images du héros 3D (bouches, poses) : génération d'images souvent payante. Idée 12 seulement.
- Kokoro dans le navigateur : gratuit mais 80 Mo et plus à télécharger. Exclu pour les téléphones.

## 10. Questions pour le porteur

1. **Qui parle à l'écran ?** (a) un visage vert fait des pièces des stickers, petite mascotte nouvelle, le même partout ; (b) les personnages de la série en silhouettes sans visage, qui « parlent » par un anneau et des barres de son ; (c) le héros 3D de Bienvenue en image fixe, sans lèvres ; (d) un mélange : (b) dans la série, (a) dans les jeux. Recommandation : (d).
2. **Les voix de la série** : on garde Gemini pour Jade et « toi » (bouche un peu moins précise), ou on fait écouter des voix Kokoro pour tous les personnages (bouche exacte, plus de quota) ? Recommandation : faire écouter 3 répliques Kokoro avant de choisir.
3. Ce visage a-t-il un prénom, ou reste-t-il sans nom ?
4. Les sons : garde-t-on le style « petites notes » actuel, ou des sons plus marqués comme dans la vidéo ?
5. Peut-on adoucir le texte de la série de jours (section 8) ?
6. On commence bien par les trois idées de la section 5, dans cet ordre ?
