# NS-403 : voix préparées pour la série

## Pourquoi

Sur iPhone, la voix du téléphone sonne enrouée et grince un peu. Deux réglages (#416, #417) n'ont pas suffi. Un essai de 3 répliques avec la voix Gemini a été jugé clair.

## Objectif

Des paroles limpides, identiques sur tous les téléphones, sans dépense.

Hors périmètre : voix à la demande côté serveur, voix des discussions et des appels, nouveaux réglages à l'écran.

## Choix

| Voie | Compromis | Décision |
| --- | --- | --- |
| Fichiers Gemini enregistrés une fois, étalés sur plusieurs jours | 0 €, quota proche de 10 par jour (mesure d'un tiers) | **Retenue** |
| Voix libre fabriquée en local | Sans quota, mais voix non écoutée | Écartée |
| Gemini payant | Immédiat, dépense | Écartée |

## Fonctionnement

- Un script (`packages/ai/scripts/gen-audio.ts`) lit `content/series/`, enregistre en MP3 les répliques et les expressions qui manquent, et s'arrête proprement quand le quota est atteint. On le relance les jours suivants. Il demande `GEMINI_API_KEY` et `ffmpeg`, sur le poste uniquement.
- Fichiers dans `apps/web/public/audio/`, versionnés (environ 3 Mo au total), avec une liste « texte anglais → fichier » lue par le lecteur.
- `use-line-player.ts` : si le texte est dans la liste, il est joué par un seul élément `<audio>` réutilisé (iOS n'autorise la suite qu'après un premier toucher), vitesse par `playbackRate`, hauteur conservée. Sinon, voix du téléphone comme aujourd'hui. Si la lecture du fichier échoue, la lecture se met en pause.
- Les phrases avec `[prénom]` ne sont jamais enregistrées : une fois le prénom inséré, elles ne sont pas dans la liste.
- Une voix Gemini par personnage : Jade et « toi » gardent les deux voix de l'essai ; Sam, Leo et Mrs. Carter suivent leur fiche (britannique chaleureux, américain sûr de lui, neutre posée).
- La vitesse de départ reste 0,75×.

## Livraison

1. Script, lecteur et premiers fichiers de l'épisode 1 : essai du porteur sur iPhone, à 0,75× et à 1×, aussi après « Répéter ».
2. Les épisodes suivants, une PR de fichiers à la fois.

## Vérification

Tests unitaires du lecteur (fichier présent, absent, en échec, vitesse, enchaînement) et de la sélection du script (déjà enregistré, `[prénom]`, quota). Un test vérifie que chaque entrée de la liste a son fichier.
