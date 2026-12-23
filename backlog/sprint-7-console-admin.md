# Sprint 7 : console d'administration

Conception : `docs/superpowers/specs/2026-12-12-NS-700-console-admin-design.md`. Plan seulement : rien n'est commencé. Une PR fait moins de 400 lignes, avec ses tests. Reprend NS-605 (tableaux de bord) dans NS-704 et NS-705.

Ordre : A, puis B et D (en parallèle possible), puis C, E, F. 28 PR.

## A. Socle et sécurité

### NS-701 Console : mise en page dédiée (M)
- [x] Barre latérale sur ordinateur, menu repliable sur mobile, deux thèmes, pas de barre du bas ; un non-admin voit « Réservé à l'équipe ».
- PR1 : mise en page `/admin`, navigation, garde d'affichage.
- PR2 : page des statuts dans le nouveau cadre, accueil, tests de bout en bout et d'accessibilité.

### NS-702 Journal commun (S)
- [x] Chaque action admin est notée avec sa cible ; liste paginée et filtrable. (Fait : #522 et cette PR ; les actions sur les comptes et les contacts s'y ajoutent avec NS-709 et NS-711.)
- PR1 : colonne cible, service commun, `GET /admin/log`.
- PR2 : écran Journal.

### NS-703 Double authentification (L)
- [x] Sans code valide, toute route admin répond 403 ; 5 essais au plus ; réinitialisation par commande. (Fait : #524, #525 et cette PR. Facultative par défaut, `ADMIN_2FA_REQUIRED=true` l'exige de tous ; clé affichée à saisir, sans QR code.)
- PR1 : codes TOTP et chiffrement du secret.
- PR2 : routes, session et garde.
- PR3 : écrans et commande de réinitialisation.

### NS-714 Arrivée directe dans la console (S)
- [x] Un administrateur arrive sur `/admin` à la connexion et à l'ouverture de l'appli ; « Voir l'application » le laisse dans l'appli jusqu'à la prochaine connexion ; un élève ne voit aucun changement.
- Une PR.

## B. Statistiques (après NS-701)

### NS-704 API des statistiques (M)
- [x] Inscrits, actifs (jour, 7 et 30 jours), activité par jour, rétention J1/J7, répartitions ; 365 jours au plus.
- PR1 : index, vue d'ensemble, séries par jour.
- PR2 : rétention et répartitions.

### NS-705 Tableau de bord (M)
- [x] Chiffres clés par période, courbes, rétention ; états vide et erreur, aucun chiffre inventé.
- PR1 : cartes et période.
- PR2 : courbes.
- PR3 : rétention et répartitions.

### NS-706 Usage et coût de l'IA (M)
- [x] Appels, tokens, échecs par jour et par fournisseur, sans identifiant d'utilisateur ; tarifs en variables.
- PR1 : table et enregistreur.
- PR2 : API et carte.

## C. Inscrits (après NS-702 et NS-703)

### NS-707 Liste des inscrits (M)
- [x] Liste paginée, identifiants masqués, recherche par e-mail ou numéro exact.
- PR1 : API. PR2 : écran.

### NS-708 Fiche d'un inscrit (M)
- [x] Profil, consentements, activité sur 30 jours, sans aucun contenu de message (test dédié).
- PR1 : API. PR2 : écran.

### NS-709 Suspendre un compte (S, selon décision 3)
- [x] Sessions coupées, connexion refusée, réversible, noté au journal.
- PR1 : API. PR2 : boutons et confirmation.

## D. Annonces (après NS-701)

### NS-710 Annonces sur plusieurs canaux (L)
- [x] Statut, bannière, notification ; bouton facultatif ; aperçu ; nombre de vues.
- PR1 : modèle et API.
- PR2 : formulaire.
- PR3 : bannière côté élève.
- PR4 : envoi des notifications par lots.

## E. Contenus (après NS-701)

### NS-711 Contacts IA (S)
- [x] Liste, statistiques, activation ; le seed ne réécrit plus l'activation.
- Une PR.

### NS-712 Mots, expressions et série en lecture (S)
- [x] Consultation et taux d'épisodes terminés.
- Une PR.

## F. Revenus (bloqué par NS-504 à NS-508)

### NS-713 Revenus (M)
- [ ] Offres en lecture avec « Paiement désactivé » (fait, PR1), puis chiffre d'affaires par devise, abonnés, échecs, remboursements (PR2, après NS-508 : volontairement non fait).
- PR1 : offres. PR2 : chiffre d'affaires, après NS-508.

## G. Rangement et tableau de bord (demande du 16/12)

### NS-715 Une console rangée, comme un vrai tableau de bord (L)
Maquette validée par le porteur le 16/12 (menu repliable, cartes, courbes, onglets).
- [x] Cadre : logo, menu par groupes, réductible (Ctrl+B) et retenu ; tiroir sur mobile ; thème clair ou sombre.
- [x] Statuts en onglets, annonces sur leur page.
- [x] Tableau de bord avec les vrais chiffres et les courbes (Recharts), après NS-704.
- PR1 : cadre. PR2 : statuts et annonces. PR3 : tableau de bord.

### NS-716 Réglages : limites et administrateurs en lecture (M)
- [x] Onglet Limites : messages, vocaux, photos et transcriptions par jour, vocaux activés ou non, tels que le serveur les applique. Onglet Administrateurs : liste (contact masqué, double authentification active ou non). Aucun bouton d'écriture.
- Maintenance : volontairement non faite (un réglage modifiable à chaud peut couper tout le monde ; choix du porteur attendu).
- PR1 : API. PR2 : onglets.

### NS-717 Fiabiliser le test « fiche en échec » de admin-users (S)
- [x] Le test attend le message d'erreur au lieu de lire la boîte de dialogue dès son ouverture (échec vu en CI sous charge, PR #545).
- Une PR.
