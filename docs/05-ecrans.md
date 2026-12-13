# 05 — Écrans du MVP

Maquettes complètes, en sombre et en clair : <https://claude.ai/artifact/7WBnVmUHi25D7ttJimWESu> (17 écrans + planche logo). Format de référence : 390 × 844 px (téléphone). Sur ordinateur, l'appli s'affiche en deux colonnes (liste à gauche, contenu à droite) au-delà de 1024 px de large.

Refonte façon WhatsApp (NS-033), formes et structure de WhatsApp avec notre palette, ordinateur et mobile, clair et sombre : <https://claude.ai/artifact/8kyDKhtBZfyaKVew3cuKYY>. Elle remplace la disposition des maquettes ci-dessus pour Discussions, Conversation, Série, Jeux, Progrès et Profil. Les autres écrans gardent leur contenu et prennent la nouvelle coquille.

Navigation avec « Jouer » et « Statuts » (NS-307), ordinateur et mobile, clair et sombre : <https://claude.ai/artifact/ADnaFktHuH1hw4uG4vfKMh>. Elle remplace les maquettes précédentes pour la barre de navigation, Série, Jeux et les statuts. Les planches retenues sont la barre A, « Jouer » B et les statuts A ; les autres restent sur le canevas.

- **Mobile (390 px)** : titre de l'écran en haut, recherche, pastilles de filtre, liste avec séparateurs décalés, bouton rond « nouvelle discussion », barre du bas à 5 onglets (Discussions, Statuts, Jouer, Progrès, Profil ; « Statuts » arrive avec son écran, NS-406). La conversation s'ouvre en plein écran avec une flèche de retour.
- **Ordinateur (≥ 1024 px)** : rail de navigation à gauche (72 px), liste des discussions (400 px), conversation à droite. Le rail suit l'ordre de la barre ; Notifications et Profil se placent en bas.
- **Conversation** : bulles de 18 px avec un coin de 6 px côté auteur, fond de conversation légèrement distinct, zone de saisie en pilule, bouton micro vert, carte « Plus naturel » pour les corrections.

| #   | Écran               | Route                 | Éléments clés                                                                                                  | Notes                                                                                                                          |
| --- | ------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Bienvenue           | `/` (déconnecté)      | Logo, personnage 3D entouré de bulles en anglais, trois avantages, « Parle anglais. Pour de vrai. », « Commencer gratuitement », « J'ai déjà un compte »   |                                                                                                                                |
| 11  | Inscription         | `/signup`             | Quatre étapes avec barre de progression et Retour : 1 prénom, numéro (+221 par défaut), année de naissance, e-mail ; 2 objectifs à cocher (4 au plus) ; 3 centres d'intérêt à cocher (8 au plus, étape facultative) ; 4 consentements, puis envoi du code | Numéro obligatoire, non vérifié tant que les SMS sont désactivés ; case séparée « J'accepte de recevoir des SMS de New Start » ; le premier objectif coché devient l'objectif principal |
| 2   | Test de niveau      | `/onboarding/level`   | Conversation avec Jade, 5 questions, micro, « Écrire plutôt »                                                  | Résultat : niveau CECR estimé                                                                                                  |
| 3   | Discussions         | `/chats`              | Filtres, liste des contacts, bouton « + » vers Explorer                                               | Onglet par défaut une fois connecté                                                                                            |
| 18 | Statuts | `/statuses` (NS-406) | Annonces, Nouveaux, Déjà vus ; statut en plein écran avec barres de progression, « Fermer le statut » et un champ de réponse (la réponse cite le statut dans la discussion) | Contacts IA et nos annonces seulement |
| 19 | Administration des statuts | `/admin/statuses` (NS-406), ligne « Administration » du Profil, visible des administrateurs seulement | Import d'un fichier CSV, filtres par état avec compteurs, recherche, liste paginée avec valider / archiver / brouillon, journal | Pas de maquette : écran interne, composants du design system |
| 12  | Explorer les thèmes | `/explore`            | Recherche, 9 thèmes, contacts du thème avec « Écrire » (« Appel vidéo » reporté en V3, décision du 2026-11-20) |                                                                                                                                |
| 4   | Conversation        | `/chats/[agentSlug]`  | Bulles, correction « Plus naturel », Écouter, Traduire, note vocale, suggestions, micro                        | Temps réel (WebSocket)                                                                                                         |
| 5   | Appel vocal         | `/call/[agentSlug]`   | Minuteur, avatar, sous-titres en direct EN/FR, astuce, micro, FR, haut-parleur, raccrocher                     | V2 (offre Pro)                                                                                                                 |
| 13  | Appel vidéo         | `/video/[agentSlug]`  | Avatar plein écran, vignette « Toi », sous-titres, expression du moment                                        | V3                                                                                                                             |
| 6 | Jouer, onglet Série | `/play?tab=series` | Liste des 7 épisodes (dessin, jour, titre, « Lire »). État « En cours » (retenu sur l’appareil), « Terminé » ou « Fermé » par épisode | `/series` y redirige. Première version en texte ; le suivant ouvre le lendemain de « J'ai terminé » |
| 14  | Lecteur d'épisode   | `/series/[episodeId]` | Scène, sous-titres EN+FR, vitesse de 0,5× à 2×, revoir, barre des 5 étapes (NS-403). Aujourd'hui : étapes Regarder (dessin, voix enregistrées ou, à défaut, voix du navigateur), Décortiquer (une carte par expression, à retourner et à écouter), Répéter, Jouer et Libre (consigne, réponses écrites ou dictées, correction sous le message, compteur, « Écouter » seulement sur les phrases qui ont une voix préparée), bouton « J'ai terminé » après la variante libre (ou si la scène est indisponible)                                          |                                                                                                                                |
| 7 | Jouer, onglet Jeux | `/play` | Série de jours, défi du jour, « À réviser », liste des jeux | `/games` y redirige. Un jeu par ligne (logo, phrase, « Jouer ») ; la partie s'ouvre à la place de la liste ; deux colonnes sur ordinateur |
| 8   | Jeu en cours        | `/games/[gameId]`     | Anneau minuteur, score, record, combo, question, 4 réponses, retour immédiat                                   |                                                                                                                                |
| 9   | Progrès             | `/progress`           | Niveau et XP, 4 chiffres clés, minutes parlées par jour, classement entre amis                                 | Amis en V2 : masquer le bloc au MVP                                                                                            |
| 15  | Notifications       | `/notifications`      | Aujourd'hui / Cette semaine, réglage du rappel unique                                                          |                                                                                                                                |
| 16  | Profil et réglages  | `/profile`            | Accueil : avatar, niveau et 5 rubriques (`/profile/learning`, `notifications`, `appearance`, `notebook`, `data`) ; chaque rubrique est une page avec flèche de retour |                                                                                                                                |
| 10  | Abonnement          | `/plans`              | Avantages, 4 offres, Wave / Orange Money / Carte, « Continuer »                                                |                                                                                                                                |
| 17  | Hors connexion      | état global           | Bandeau « Pas de connexion », révisions et jeux hors ligne                                                     | Service worker (PWA)                                                                                                           |

## États à prévoir pour chaque écran

- **Chargement** : squelettes gris (surface-1), jamais d'écran blanc.
- **Vide** : composant `EmptyState` avec une action.
- **Erreur** : message clair (« Le message n'est pas parti. Touche pour réessayer. »), jamais de code technique.
- **Hors ligne** : écran 17 ou bandeau en haut des listes.
- **Limite gratuite atteinte** : carte douce dans la conversation, lien vers `/plans`, jamais de blocage brutal en plein message.

## Parcours principal du MVP

1. Bienvenue → Inscription → Test de niveau (3 minutes).
2. Résultat → Discussions, où Jade a déjà écrit.
3. Chaque jour : notification → conversation ou épisode → jeu → progrès.
