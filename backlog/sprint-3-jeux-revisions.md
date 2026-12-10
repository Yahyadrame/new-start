# Sprint 3 — Noyau, jeux et révisions (E3, E4)

## NS-301 — Générateur de questions · M

_Fonctions pures dans `packages/shared/src/game-questions.ts` (faites, 2026-11-20). Reste : stocker les phrases d'exemple (colonne ou table, génération LLM relue) et la route qui sert les questions._

- [ ] Questions générées depuis `Expression` : Vrai ou faux (traduction juste ou celle d'une autre expression), Mot manquant (phrase d'exemple + 3 leurres de la même semaine), Associer (4 paires).
- [ ] Les phrases d'exemple sont générées une fois par le LLM, relues, et stockées (pas de génération à chaque partie).

## NS-302 — Écran Jeux (7) · S

- [x] Défi du jour, série de jours, grille ; les jeux V2 affichés comme « Bientôt ». _Série de jours faite le 2026-11-21 (ligne sous le titre, lue dans le progrès). Jeux à venir annoncés « Bientôt ». Défi du jour : API faite (`GET /games/daily`, `POST /games/daily/results`, bonus de 20 XP la première fois du jour) ; reste la carte sur l'écran Jeux. Liste des jeux et deux colonnes sur ordinateur faites le 2026-11-30 : un logo par jeu, « Jouer » ouvre la partie à la place de la liste, deux jeux annoncés « Bientôt ». Cartes « Défi du jour » (citron, bouton noir) et « À réviser » (ligne bordée) reprises de la maquette le 2026-12-03 (<https://claude.ai/artifact/ADnaFktHuH1hw4uG4vfKMh>)._

## NS-303 — Jeu en cours (8) · L

_Découpé le 2026-11-20 : (1) API `GET /games/:type/questions` pour Vrai ou faux et Associer (faite, Mot manquant compris depuis le 2026-12-09 : les 399 phrases d'exemple de NS-301 sont en base), (2) écran de jeu (Vrai ou faux, Associer et Mot manquant faits), (3) contre-la-montre et record, (4) écran de fin et XP, (5) envoi des résultats et des expressions ratées (crée les cartes NS-304)._

- [ ] Les 4 jeux du MVP, retour immédiat avec sens et exemple, bouton écouter.
- [x] Contre-la-montre : 60 s, combo x2/x3, record personnel (record gardé sur l'appareil, serveur plus tard).
- [x] Écran de fin : score, XP gagnés, Rejouer (fait dans chacun des trois jeux).

## NS-304 — Révisions espacées · M

_Découpé le 2026-11-20 : (1) ordonnanceur `ts-fsrs` dans `modules/reviews/domain` (fait), (2) modèle `ReviewCard`, migration, stockage et service (fait), (3) routes `GET /reviews/due` et `POST /reviews/:id/grade` (faites), (4) cartes créées depuis le carnet et les jeux, (5) carte « À réviser » sur l'écran Jeux : séance carte par carte, notes À revoir / Difficile / Bien / Facile (faite le 2026-11-21)._
_Décidé le 2026-11-20 : les cartes ne viennent que des expressions ratées dans les jeux ; le carnet n'en crée pas (voir `docs/decisions.md`). La tranche 4 attend donc NS-303._

- [ ] Algorithme FSRS (librairie `ts-fsrs`) ; une carte est créée pour chaque expression ratée dans un jeu (faite : l'écran envoie les expressions ratées à `POST /reviews/missed`).
- [ ] `GET /reviews/due`, `POST /reviews/:id/grade`.

## NS-305 — Hors connexion (17) · L

- [ ] PWA (Serwist) : interface, jeux de base et 200 prochaines cartes en cache. _Interface en cache faite (tranche 1) ; jeux hors ligne faits (tranche 2, 60 dernières questions par jeu) ; cartes de révision restantes._
- [x] File d'attente des réponses, synchronisée au retour du réseau. _Faite (tranche 3) : dans `localStorage` plutôt qu'IndexedDB, les envois étant de petits nombres (voir decisions.md)._
- [ ] Écran et bandeau « Pas de connexion ». _Bandeau fait (2026-11-21, `shared/network`, sur toutes les pages). Écran dédié `/offline` et service worker Serwist faits le 2026-12-09 (tranche 1 sur 3)._

## NS-306 — Argot récent · M

- [x] Ajouter 60 expressions récentes (réseaux, séries et animés récents) relues à la main, au même format que `data/expressions.csv`. _Faites : rangs 340 à 399, semaine 4, registre Familier, fréquence 0 (non mesurée). Relecture du porteur dans la PR._

## NS-307 — Maquettes de la navigation avec « Jouer » et « Statuts » · M

_Maquettes : <https://claude.ai/artifact/ADnaFktHuH1hw4uG4vfKMh>. Choix du 2026-11-29 : barre A, « Jouer » B, statuts A. Planche ordinateur « Jouer », redessinée pour le choix B, validée par le porteur le 2026-11-29._

- [x] Barre du bas et barre latérale, thèmes clair et sombre, validées par le porteur avant tout code ; `docs/02`, `05` et `13` mis à jour.

## NS-308 — Onglet « Jouer » : jeux et série au même endroit · M

_Maquette retenue : deux onglets, « Jeux » puis « Série ». Fait le 2026-11-29 : adresse `/play`, onglet « Série » en « Bientôt ». La liste des jeux reste dans NS-302._

- [x] Après NS-307. Les anciennes adresses `/games` et `/series` redirigent vers le nouvel écran.

## NS-309 — Personnages animés, retours et sons dans les jeux · L (à découper)

- [ ] Une démo validée par le porteur fixe le style (visuels originaux) avant de coder.
- [ ] Réactions à chaque réponse et célébration de fin sur les jeux existants ; sons désactivables ; `prefers-reduced-motion` respecté.

## NS-310 — Jeu « Écoute et choisis » · M

- [x] Jeu codé (branche feat/NS-310) : voix du navigateur (speechSynthesis, gratuite, déjà utilisée par la série), mêmes phrases que Mot manquant, aucun changement d'API. Reste à faire écouter sur iPhone.

## NS-311 — Jeu « Dis-le » · L (à découper)

- [ ] Jeu proposé, à valider avec le porteur. Il indique si les mots ont été compris, sans noter finement la prononciation.

## NS-313 — Écran de fin de partie · S

- [x] Demandé à l'essai du 2026-12-10 : après chaque jeu, un écran de statistiques (XP, réussite, temps) avec un son et une animation.

## NS-314 — Traduction dans les jeux · S

- [x] Demandé le 2026-12-10 : voir le français d'une réponse. Il s'affiche après la réponse (choix du porteur, pour ne pas la souffler).

## NS-315 — Phrases de Mot manquant en français · S

- [x] Demandé le 2026-12-10 : après la réponse, la phrase complétée s'affiche avec son français.

## NS-312 — Jeu « Le bon temps » (accent tonique) · M

- [ ] Jeu proposé, à valider avec le porteur.
