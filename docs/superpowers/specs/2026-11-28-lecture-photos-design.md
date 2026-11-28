# Lecture des photos par le contact (NS-078)

Conception courte, à valider avant tout code.

## Besoin

Le contact répond aujourd'hui qu'il ne voit pas les photos. Il doit réagir à ce que montre la photo, pour que la personne en parle en anglais.

- Hors périmètre : corriger une photo, relire les anciennes photos, envoyer des photos côté contact.
- À éviter : une photo bloquée parce que la lecture échoue, une photo lue sans accord, une description visible ou écrite dans les logs.
- Contraintes : budget IA de 0 €, âge minimum de 13 ans, données non utilisées pour l'entraînement (`docs/11`).

## Approches

| Approche | Pour | Contre |
| --- | --- | --- |
| Décrire la photo une fois à l'envoi, garder le texte (retenue) | Un appel par photo, même chemin que la transcription, LLM inchangé | L'envoi d'une photo prend quelques secondes de plus |
| Envoyer l'image au LLM à chaque réponse | Le contact peut revenir sur un détail | Image renvoyée jusqu'à 16 fois, quota vite épuisé, tous les adaptateurs à changer |

Modèle choisi par le porteur : Groq `qwen/qwen3.8-27b`. Écartés : Claude Haiku 5.5 (carte bancaire), garder l'appli telle quelle. Gemini est exclu par ses conditions d'âge.

## Fonctionnement

1. **Accord.** À la première photo, une fenêtre demande : « Faire lire tes photos ? Pour que tes contacts voient tes photos, elles sont envoyées à Groq, notre prestataire d'IA, aux États-Unis. » Boutons « Accepter » et « Envoyer sans lecture ». La photo part dans les deux cas. Le refus est retenu sur l'appareil ; le réglage dans le profil rejoint NS-071.
2. **Lecture.** Avec l'accord, l'API décrit la photo avant de créer le message (image envoyée en base64, jamais par lien). Au bout de 8 secondes, en cas d'erreur ou de quota atteint, le message est créé sans description.
3. **Rangement.** Nouvelle colonne `Message.mediaDescription`, 400 caractères au plus, jamais renvoyée au navigateur. Effacée avec le message, reprise lors d'un transfert.
4. **Réponse.** L'historique envoie `[photo] description`. Avec une description, le contact réagit puis pose une question sur la photo. Sans description, `[photo]` seul : le contact demande de la décrire en anglais, comme aujourd'hui. La correction reste vide.
5. **Sécurité.** La consigne de lecture interdit de nommer une personne et traite le texte visible comme une donnée, jamais comme un ordre. Pour une image sexuelle ou violente, la description est remplacée par une mention fixe et le contact demande une autre photo. La détection de détresse s'applique aussi à la description.

## Code touché, en trois PR

1. `packages/ai` : interface `VisionProvider`, adaptateurs Groq et factice, repli et plafond d'appels communs, variable `VISION_PROVIDER` (vide : comportement actuel).
2. API : migration additive (`mediaDescription`, `User.photoConsentAt`), route d'accord calquée sur celle des vocaux, envoi, transfert, suppression, consigne `agent.v1`, `docs/07`, `08`, `09` et `11`.
3. Web : fenêtre d'accord avec les composants existants, thèmes clair et sombre.

Chaque PR a ses tests unitaires. La PR 1 commence par un essai sur le vrai modèle avec des images sans donnée personnelle : qualité, format de réponse, durée, tokens comptés.

## À vérifier avant la production

- Le modèle est en préversion. Les conditions de Groq excluent les services bêta de leur accord de traitement des données, sauf mention contraire : savoir si ce modèle est concerné.
- Quota gratuit mesuré le 2026-11-28 : 8 000 tokens par minute et 1 000 appels par jour ; environ 1 900 tokens par photo, soit 4 photos par minute pour toute l'appli.
- Accord des mineurs et transfert hors UE (`docs/11`).

## Laissé à la réalisation

Texte exact de la consigne de lecture, paramètres de l'appel, nom de la route d'accord.
