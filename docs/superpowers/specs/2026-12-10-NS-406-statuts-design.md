# NS-406 : statuts des contacts

## But
Chaque jour, les contacts publient un statut utile (mot, expression, grammaire, prononciation, conseil), nouveau et adapté au niveau de la personne.

Hors sujet : statuts d'utilisateurs, publicité.

## Approches
- Phrases en rotation, écrites à l'avance : gratuit, mais répétitif. Écartée.
- Génération publiée chaque jour : vivante, mais non relue et il faut une tâche planifiée. Écartée.
- **Grande banque relue, un contenu choisi à la lecture** : retenue par le porteur.

## Choix du porteur
- Banque remplie d'abord par les CSV (environ 2 200 entrées) et l'import de fichiers, page admin ensuite, avant le lancement.
- L'IA gratuite écrit des lots en brouillon ; rien n'est publié sans relecture.
- Un statut par contact, par jour et par niveau.
- Les 23 contacts publient (les contacts « Amour » restent cachés aux mineurs).

## Données (migration par ajout seul)
`StatusItem` (type, thème, contact, niveau, titre, texte anglais et français, état brouillon / validé / archivé, empreinte anti-doublon), `StatusPost` (unique : contact, jour, niveau), `StatusView`, `Announcement`.

## Choix du jour (sans tâche planifiée)
À l'appel de `GET /statuses` : entrée validée au hasard, d'abord celle du contact, puis de son thème, puis générale, jamais déjà publiée par ce contact à ce niveau. Si tout est passé, la plus ancienne revient. Le jour est compté en UTC.

Les thèmes sans contenu (tech, art, sciences, livres) utilisent les entrées générales jusqu'aux lots de l'IA.

## Pull requests
1. Migration, schémas, lecture CSV.
2. Remplissage depuis `data/` et commande d'import.
3. API de sélection et « vu ».
4. Onglet Statuts et liste.
5. Plein écran et « Répondre ».
6. Accès admin, journal, import en ligne.
7. Relecture et annonces.
8. Génération IA vers brouillon.
