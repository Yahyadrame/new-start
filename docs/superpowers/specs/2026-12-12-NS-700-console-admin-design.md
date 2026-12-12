# Console d'administration (NS-700) : conception

## Le besoin
Un vrai espace d'administration, distinct de l'appli des élèves : annonces à tous les utilisateurs, statistiques, inscrits, usage, chiffre d'affaires, contenus. Le contenu des messages privés n'en fait pas partie. Demande du porteur : d'abord le plan, le développement seulement si le besoin se confirme.

## Approches
| Approche | Pour | Contre |
| --- | --- | --- |
| **A. Même application, mise en page dédiée sous `/admin`** (retenue dans ce plan) | Aucun coût. Session, composants, CI et aperçus réutilisés. | Même domaine que l'appli ; la vraie barrière reste l'API. |
| B. Application séparée `apps/admin` | Isolation plus forte. | Environ deux sprints de socle avant la première page utile. |
| C. Outil tiers branché sur la base | Tableaux rapides à obtenir. | La base entière, messages compris, devient lisible ; données personnelles chez un tiers. |

## Ce qui existe déjà
Rôle administrateur et garde d'accès, journal `AdminLog`, banque de statuts, annonces, activité quotidienne (`DailyActivity`).

Ce qui manque : double authentification, conservation des tokens IA consommés, abonnements et paiements (le chiffre d'affaires reste à zéro avant NS-508).

## Sécurité et confidentialité
- Chaque route admin porte sa garde ; un test le vérifie sur tous les contrôleurs.
- Promotion en administrateur par la commande seulement.
- Double authentification avant toute page qui montre des données personnelles.
- L'API admin ne lit jamais les messages, corrections, carnets ni médias.
- E-mails et numéros masqués dans les listes ; l'affichage complet est journalisé.
- Âge montré par tranche seulement ; pas d'export des inscrits.

## Pièges connus
- Le seed réécrit les contacts à chaque déploiement : à changer avant de les gérer dans la console.
- Offre gratuite de la base : index et période limitée à 365 jours pour les statistiques.
- Vercel Hobby interdit l'usage commercial : à revoir avant d'activer le paiement.

## Décisions à prendre avant le développement
1. Emplacement : A (recommandé), B ou C.
2. Double authentification : application de codes TOTP (recommandé, gratuit), Google obligatoire, ou clés d'accès.
3. Comptes : suspendre depuis la console (recommandé), sans suppression.
4. Annonces : statut, bannière et notification (recommandé) ; un contact « Équipe New Start » plus tard.
5. Graphiques : Recharts (recommandé, gratuit) ou SVG maison.
6. Contacts, mots et série : gardés dans le dépôt, la console les lit et les active (recommandé), ou modifiables en base.
