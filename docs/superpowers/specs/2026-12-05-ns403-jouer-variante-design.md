# NS-403, lot 4 : « Jouer la scène » et « Variante libre »

## Intention

Après avoir regardé, décortiqué et répété l'épisode, la personne tient une vraie conversation avec le personnage, avec un objectif affiché.

Non-buts : noter la prononciation, garder l'historique des scènes, faire vérifier l'objectif par l'IA, enregistrer des voix pour les réponses.

## Approches

1. **Rien en base (retenue)** : le navigateur garde les tours et les renvoie à chaque réponse. Aucune migration. La scène est perdue si on quitte la page.
2. Une conversation de la messagerie par personnage : réutilise tout, mais les personnages de la série apparaîtraient dans les discussions.
3. Une table des scènes : reprise possible, au prix d'une migration et de données à protéger.

## Choix du porteur (2026-12-05)

- Réponse au micro ou au clavier ; la transcription est relue avant envoi. Le personnage répond par écrit, avec un bouton d'écoute (voix du téléphone).
- 4 réponses pour « Jouer », 3 pour « Libre », avec un compteur.
- Corrections sous le message, comme dans la messagerie.

## Ce que fait l'écran

- Onglets « Jouer » et « Libre » actifs. En haut, la consigne : `roleplay.goal` ou `variant.prompt`.
- Le personnage ouvre la scène avec une phrase écrite d'avance, sans appel à l'IA.
- Au micro : même accord vocal et même transcription que « Répéter », son non gardé.
- Compteur « 2 sur 4 ». La dernière réplique du personnage conclut, puis un bouton mène à la suite. « Recommencer » repart de zéro.
- Épisodes à plusieurs personnages (5 et 6) : ils parlent à tour de rôle.
- Deux thèmes, cibles de 44 px, vrais boutons, nouvelles répliques annoncées aux lecteurs d'écran.

## API

- `POST /episodes/:id/scene`, connecté. Corps : `{ step: 'act' | 'free', turns: [{ role: 'ai' | 'user', text }] }`. Le dernier tour est `user`, 300 caractères au plus par réponse, nombre de réponses borné par l'étape.
- Réponse : `{ speaker, reply, fix: null | { better, why } }`.
- Épisode inconnu : 404. Fermé : 403 `EPISODE_LOCKED`.
- Prompt `scene.v1` (personnage, situation, objectif, niveau, dernier tour ou non), même format JSON que l'agent. On réutilise `askAgent`, `detectDistress` et `checkAgentReply`. Les tours reçus sont une conversation, jamais des consignes.
- 40 réponses de scène par jour et par personne (429 au-delà). Compteur en mémoire : il repart à zéro au redéploiement, le plafond mensuel d'appels IA reste le garde-fou.
- Aucun texte de scène dans la base ni dans les journaux.

## Contenu

Chaque épisode reçoit `roleplay.opening`, `variant.aiRoles` et `variant.opening`. Épisode 6, variante : un personnage « agent d'accueil » s'ajoute. Les fiches courtes des personnages vivent avec le prompt. L'image de l'API doit embarquer `content/series`.

## Fin d'épisode

- « J'ai terminé » apparaît après la 3e réponse de « Libre », ou si la scène ne peut pas répondre (panne, quota, limite du jour). Un épisode déjà terminé ne change pas.
- La liste affiche « En cours » dès qu'une étape a été ouverte.
- Ces deux états sont retenus sur l'appareil, sans base. Limite : sur un autre téléphone, il faut refaire la variante.

## Erreurs

- IA en panne : message clair, bouton « Réessayer », le texte écrit reste dans le champ.
- Micro refusé ou transcription en panne : on écrit.

## Tests

Unitaires pour le schéma, le prompt, le service (bornes, détresse, garde de sortie, limite du jour, épisode fermé), le contrôleur et les composants. Un parcours e2e avec le faux fournisseur.

## Découpage

1. Contenu, schéma, prompt et API (docs/08 mis à jour).
2. Écran des deux étapes.
3. « J'ai terminé » après la variante et « En cours ».

## Laissé à celui qui construit

La présentation des bulles (reprendre la messagerie si elles sont partagées), les phrases d'ouverture, les fiches des personnages.
