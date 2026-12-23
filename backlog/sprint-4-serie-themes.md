# Sprint 4 — Série semaine 1 et thèmes (E5, E2)

## NS-401 — Contenu des épisodes · M

_Décidé le 2026-12-03 : d'abord le texte (JSON et schéma `Episode`), images et voix plus tard._

- [x] Convertir les 7 scripts de la semaine 1 en `content/series/s1/e01.json` … `e07.json` (format de `docs/03-contenu-pedagogique.md`).
- [ ] Générer les illustrations originales (style constant par personnage) et les voix fixes ; fichiers sur Cloudinary.

## NS-402 — Écran Série (6) · S

_L'écran est l'onglet « Série » de « Jouer » (NS-307, NS-308)._

_Première version (B2, décisions du 2026-11-30 et du 2026-12-03) : texte seul, tous les épisodes ouverts._

- [x] Liste des 7 épisodes, présentée comme les jeux : dessin, jour, titre, phrase, « Lire ».
- [x] Page de lecture `/series/[episodeId]` : répliques en anglais et en français, expressions, teaser, « [prénom] » remplacé.
- [x] Fait / ouvert / fermé ; « J'ai terminé » ouvre le suivant le lendemain. L'état « en cours » et le déblocage après la variante libre viendront avec NS-403.

## NS-403 — Lecteur d'épisode (14) · L

- [x] Étape Regarder : lecture image + audio synchronisés avec les sous-titres (EN, EN+FR, aucun), vitesse 0,75×, revoir. _Un dessin par épisode et la voix du navigateur, une réplique à la fois (décision du 2026-12-04)._
- [x] Étape Décortiquer : cartes des expressions.
- [x] Deux voix naturelles au plus, vitesse réglable de 0,5× à 2× (retours d'essai du 2026-12-04).
- [x] Étape Répéter : enregistrement de l'utilisateur et comparaison simple (STT + similarité ; note de prononciation détaillée en V2).
- [ ] Voix préparées (retour d’essai du 2026-12-04) : épisodes 1 à 7 enregistrés et joués ; voix du téléphone en repli.
- [x] Accord vocal : un seul oui couvre le test de niveau, « Répéter » (son non gardé) et les vocaux de discussion (gardés 30 jours), dont la fenêtre n'est alors jamais montrée.
- [x] Étapes Jouer la scène et Variante libre : conversation guidée avec l'agent du personnage, objectif affiché.
- [x] Teaser de fin.
- [x] État « en cours » dans la liste ; le suivant s'ouvre après la variante libre (repris de NS-402).

## NS-404 — Écran Explorer les thèmes (12) · M

- [x] Recherche, 9 thèmes, contacts par thème, « Écrire ». _« Appel vidéo » reporté en V3 (décision du 2026-11-20, `docs/05-ecrans.md`)._
- [x] Thème Amour masqué pour les mineurs (`TOPIC_ADULT_ONLY`).

## NS-405 — Contacts par thème · M

- [x] Créer 5 contacts par thème (45 au total) sur le modèle des fiches existantes, relus pour la sécurité et la qualité.

## NS-406 — Statuts des contacts IA · L (à découper)

_Maquette retenue (2026-11-29) : liste puis plein écran, écran 18 de `docs/05`._

- [x] Après NS-307. Phrase du jour des contacts et nos annonces ; « Répondre » ouvre la discussion. Aucun statut publié par les utilisateurs, aucune publicité.

## NS-510 — L'IA répète les réponses de la personne dans Jouer/Libre · S

- [x] Signalé à l'essai du 2026-12-09 : le personnage redit parfois la réponse de la personne. Cause probable : le gabarit `scene.v1` ne l'interdit pas. Ajout d'une règle au gabarit, avec test.

## NS-511 — L'IA redit sa propre question dans Jouer/Libre · S

- [x] Signalé à l'essai du 2026-12-09 : après la réponse de la personne, le personnage repose la même question que son ouverture. Le serveur rappelle maintenant au modèle ses répliques déjà dites (ouverture comprise) et lui interdit de les redire. Tests prompt + service.

## NS-512 — Traduire dans Jouer/Libre · M

- [x] Demandé à l'essai du 2026-12-09 : pas de moyen de comprendre une question du personnage. Bouton « Traduire » sur chaque phrase du personnage (`POST /episodes/:id/translate`, 60 par jour).
- [x] Seconde PR : bouton « En anglais » ; aide pour dire sa réponse en anglais depuis le français (même route, `to: "en"`).

## NS-407 — Identité et rôle visibles des contacts · M

- [x] Noms faciles à prononcer (seuls `name` et `initials` changent pour les contacts déjà en base).
- [x] Icône Lucide par thème, rôle dans l'en-tête de conversation, badge de spécialité dans Explorer.

## NS-408 — Contacts professeurs d'anglais · M

- [x] Mode professeur dans le prompt : règle, 2 exemples, un exercice ; langue selon le niveau (decisions.md).
- [x] Thème « Cours d'anglais » avec 10 contacts.


## NS-409 — Contacts populaires · M

- [x] 8 contacts en Sport, Tech, Cinéma et musique, Jeux vidéo et Cuisine (fitness, tennis, boxe, séries, rap, K-pop…). Sans marque déposée dans les personas.
- [x] Quatre nouveaux thèmes avec 5 contacts : Animaux, Argent, Voitures, Famille. Le thème Argent ne donne aucun conseil de placement.

## NS-410 — Répondre à un statut comme sur WhatsApp · M

- [x] La réponse s'écrit sous le statut, sans le quitter.
- [x] Le message part dans la discussion avec le statut cité ; la citation rouvre le statut tant qu'il est visible.
- [x] Le contact sait à quel statut on répond.

## NS-714 — Compte officiel « New Start » · M

- [x] PR1 : `GET /announcements/feed` et `POST /announcements/read` (colonne `User.announcementsReadAt`, migration additive ; les annonces antérieures au compte ne comptent pas comme non lues).
- [x] PR2 : ligne épinglée dans les discussions, écran `/chats/new-start` en lecture seule, compteur de non-lus. Aucun contact ne prend le slug `new-start`.

## NS-411 — Répondre à un statut avec la barre de la discussion · M

_Ajouté le 2026-12-13 : le porteur veut répondre à un statut comme dans la discussion (émojis, stickers, photos, vocal), comme sur WhatsApp, et sans lien vers la discussion après l'envoi._

- [x] Barre d'écriture partagée (`apps/web/src/shared/composer`).
- [x] La route des médias accepte le statut cité.
- [x] La réponse à un statut utilise cette barre ; « Réponse envoyée » sans lien.

### NS-412 Refonte de l'écran Bienvenue (M)

_Ajouté le 2026-12-13 : le porteur fournit une maquette (personnage 3D, bulles, trois avantages) et choisit l'exemple A, sur un seul écran._

- [x] Personnage, bulles en anglais animées, titre « Parle anglais. Pour de vrai. », trois avantages, deux boutons.
- [x] Liens `/signup` et `/login` inchangés ; deux thèmes ; animations coupées si l'appareil le demande.
- [ ] Essai du porteur sur iPhone.

### NS-413 Écrans d'inscription et de connexion dans le style de l'accueil (M)

_Ajouté le 2026-12-13 : le porteur choisit l'exemple A, avec le personnage._

- [x] Inscription, code et connexion : retour rond, barre de progression, personnage qui pose la question, six cases pour le code.
- [x] Test de niveau : même barre et même mise en page.
- [x] Sur ordinateur, personnage à gauche et formulaire à droite.
- [ ] Essai du porteur sur iPhone.

### NS-414 Boutons de la page de connexion (S)

_Ajouté le 2026-12-13 : le porteur veut un plus joli bouton Google et « Créer mon compte » en vrai bouton._

- [x] Bouton Google en pilule blanche, logo centré, à la taille des autres boutons (connexion et inscription).
- [x] « Créer mon compte » est un bouton à contour, pleine largeur.

### NS-415 Inscription vivante : objectifs et passions (M)

_Ajouté le 2026-12-13 : le porteur veut des étapes aussi attirantes que Duolingo, avec le personnage de l'accueil. Parcours et démo validés. Approches écartées : test avant l'inscription (le porteur garde le compte en premier) et simple retouche des puces (pas assez vivant). Suite prévue dans un autre ticket : quiz de niveau qui s'adapte._

- [x] Objectifs et passions en grandes tuiles : icône, nom français, mot anglais.
- [x] Toucher une tuile joue un son, lit le mot anglais, et le personnage réagit.
- [x] Bouton pour couper le son, choix gardé sur l'appareil.
- [x] Deux thèmes ; animations coupées si l'appareil le demande.
- [ ] Essai du porteur en ligne (ordinateur et iPhone).

### NS-416 Objectifs et passions sans limite (S)

_Ajouté le 2026-12-13 : le porteur ne veut plus de limite de 4 objectifs et 8 passions._

- [x] Tout peut être coché, à l'inscription comme au profil ; l'API l'accepte.

### NS-417 Quiz de niveau qui s'adapte (L)

_Ajouté le 2026-12-13. Conception : `docs/superpowers/specs/2026-12-13-NS-417-quiz-niveau-design.md`. Trois PR._

- [x] 8 questions variées qui montent ou descendent selon les réponses, avec correction immédiate.
- [x] 2 questions à Jade, puis le niveau (A1 à C1) fêté à l'écran.
- [x] Deux thèmes, clavier et lecteur d'écran.

### NS-418 Refaire le test de niveau depuis le profil (S)

_Ajouté le 2026-12-13, suite de NS-417._

- [x] « Apprentissage » propose de refaire le test ; l'écran a un retour vers cette rubrique.
- [x] Le niveau ne change qu'à la fin du test.
