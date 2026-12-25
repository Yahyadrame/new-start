# Journal des décisions

Tenu par Claude Code. Une ligne par décision du porteur du projet. À relire avant chaque ticket.

| Date       | Sujet                                  | Décision                                                                                                                                                                                                                                                                                                                                                                                                                                           | Raison                                                                                                                                  |
| ---------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-12 | Nom de l'appli                         | New Start                                                                                                                                                                                                                                                                                                                                                                                                                                          | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Logo                                   | Piste 1, « la bulle N »                                                                                                                                                                                                                                                                                                                                                                                                                            | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Palette                                | #CCFF00, #000000, #999999, #F2F2F2, thèmes clair et sombre                                                                                                                                                                                                                                                                                                                                                                                         | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Mode de travail                        | Claude Code fait tout (code, infrastructure, déploiement) ; le porteur du projet supervise, choisit et valide                                                                                                                                                                                                                                                                                                                                      | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Git et GitHub                          | Toute action sur GitHub (pousser, PR, fusion, issues, réglages, secrets, tags) demande l'accord du porteur du projet ; commits locaux libres                                                                                                                                                                                                                                                                                                       | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Déploiement                            | Staging en ligne dès le sprint 0, aperçu par PR dès le sprint 1                                                                                                                                                                                                                                                                                                                                                                                    | Tester en temps réel                                                                                                                    |
| 2026-11-12 | Qualité dès le début                   | CI/CD complète au sprint 0 avant toute fonctionnalité ; architecture en composants et en couches vérifiée en CI                                                                                                                                                                                                                                                                                                                                    | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Interfaces                             | Bibliothèques pro (shadcn/ui, Radix, Lucide…) et interfaces humanisées, sans aspect « généré par IA »                                                                                                                                                                                                                                                                                                                                              | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | E-mails et SMS                         | Brevo (SMS seulement sur accord budgétaire)                                                                                                                                                                                                                                                                                                                                                                                                        | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Médias                                 | Cloudinary                                                                                                                                                                                                                                                                                                                                                                                                                                         | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Déploiement                            | Outils gratuits uniquement pour l'instant ; option d'hébergement à choisir en NS-000                                                                                                                                                                                                                                                                                                                                                               | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Paiement et prix                       | Module de paiement développé mais désactivé ; toute l'appli gratuite au lancement, avec limites d'usage raisonnables                                                                                                                                                                                                                                                                                                                               | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Outils gratuits                        | Les plus généreux (limites à revérifier en NS-000)                                                                                                                                                                                                                                                                                                                                                                                                 | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Numéro de téléphone                    | Obligatoire à l'inscription, enregistré pour les SMS futurs, vérifié quand les SMS seront activés, consentement SMS séparé                                                                                                                                                                                                                                                                                                                         | Choix du porteur du projet                                                                                                              |
| 2026-11-12 | Local et en ligne                      | Le porteur du projet développe et teste en local, tout conteneurisé avec Docker (installé sur sa machine), réglé léger ; le déploiement, les builds d'images, SonarQube et les tests lourds tournent en ligne                                                                                                                                                                                                                                      | Machine peu puissante, habitude de tester en local                                                                                      |
| 2026-11-12 | Phase 1 : aperçu en ligne              | Services gérés gratuits : Vercel Hobby (front), Render Free (API + jobs dans le même processus), Neon (base + files pg-boss), Upstash facultatif, SonarQube Cloud, Sentry, Brevo (API HTTP), Cloudinary, UptimeRobot. Pas de serveur à administrer                                                                                                                                                                                                 | Voir l'appli marcher vite, sans coût                                                                                                    |
| 2026-11-12 | Phase 2 : hébergement durable          | VPS ou AWS (crédits du porteur du projet) à décider plus tard sur comparatif de coûts préparé par Claude Code ; fichiers Docker, Helm et Kubernetes préparés dès le sprint 0                                                                                                                                                                                                                                                                       | Choix reporté par le porteur du projet                                                                                                  |
| 2026-11-13 | Dépôt GitHub                           | `new-start`, **public**                                                                                                                                                                                                                                                                                                                                                                                                                            | Actions et SonarQube Cloud illimités ; aucun secret dans le code                                                                        |
| 2026-11-13 | Région Render                          | Francfort (proposition du doc, latence Dakar), sauf avis contraire                                                                                                                                                                                                                                                                                                                                                                                 | Valeur par défaut non contestée                                                                                                         |
| 2026-11-13 | Domaines                               | Sous-domaines gratuits `*.vercel.app` et `*.onrender.com`, pas d'achat de domaine                                                                                                                                                                                                                                                                                                                                                                  | Gratuit uniquement                                                                                                                      |
| 2026-11-13 | API Render                             | **Gardée éveillée** par une sonde. Conséquence : les 750 h/mois sont consommées par ce seul service, donc pas d'aperçu d'API par PR sur Render (l'aperçu front appelle l'API de staging)                                                                                                                                                                                                                                                           | Choix du porteur du projet ; voir risque Neon ci-dessous                                                                                |
| 2026-11-13 | Budget IA                              | 0 €/mois : crédits d'essai seulement ; plafond codé, bascule sur l'adaptateur factice à l'épuisement                                                                                                                                                                                                                                                                                                                                               | Choix du porteur du projet                                                                                                              |
| 2026-11-13 | Autorisation permanente                | Claude Code **pousse les branches et ouvre les PR sans demander**. Il demande toujours pour fusionner, créer un tag ou une release, créer le dépôt, changer un réglage, une protection ou un secret, créer des issues                                                                                                                                                                                                                              | Choix du porteur du projet                                                                                                              |
| 2026-11-13 | Limites gratuites revérifiées (NS-000) | Render : 750 h/espace, veille 15 min, 512 Mo, 1 instance, SMTP sortant bloqué. Neon : 100 CU-heures/projet/mois, 10 branches/projet, suspension de la base à l'épuisement (données conservées), stockage 1 Go selon neon.com (certains comparatifs disent 0,5 Go : à mesurer). Vercel Hobby : usage non commercial, 100 déploiements/jour, 1 build à la fois, 45 min de build. SonarQube Cloud Free : privé jusqu'à 50 000 lignes, public illimité | Sources officielles consultées le 2026-11-13                                                                                            |
| 2026-11-14 | Aperçus par PR (NS-011)                | Front Vercel seulement, qui appelle l'API de staging. `CORS_ORIGINS` accepte un motif `*` pour les URL d'aperçu ; `NEXT_PUBLIC_API_URL` définie en Production et en Preview. Branche Neon par PR et aperçu d'API reportés au ticket NS-021                                                                                                                                                                                                         | Option A du porteur du projet : cohérent avec l'API gardée éveillée                                                                     |
| 2026-11-14 | Supervision (NS-009)                   | Sentry (offre gratuite) dans l'API (`@sentry/nestjs`) et dans le navigateur (`@sentry/browser`), éteint tant que `SENTRY_DSN` ou `NEXT_PUBLIC_SENTRY_DSN` est vide ; aucun corps de requête, cookie, en-tête, identité ni breadcrumb n'est envoyé. Sonde UptimeRobot sur `/health/live`. OpenTelemetry et l'alerte 5xx reportés au ticket NS-022                                                                                                   | Option A du porteur du projet : peu de code, gratuit. La sonde garde Render éveillé mais consomme des CU-heures Neon (risque déjà noté) |
| 2026-11-15 | Traces et OpenTelemetry (NS-022)       | Traces Sentry à 10 % sur l'API de staging (`SENTRY_TRACES_SAMPLE_RATE=0.1` sur Render) pour l'alerte « Failure Rate » > 2 % sur 5 minutes. OpenTelemetry (export OTLP des traces HTTP) éteint tant que `OTEL_EXPORTER_OTLP_ENDPOINT` est vide ; Grafana Cloud seulement sur demande du porteur du projet                                                                                                                                           | Sentry ne propose pas de taux 5xx seul : les 404 comptent aussi. À surveiller si l'alerte devient bavarde                               |
| 2026-11-15 | Fournisseurs IA (NS-010)               | Comparaison sans carte bancaire : LLM Gemini et Groq, STT Groq Whisper, TTS Gemini (Orpheus de Groq si le porteur accepte ses conditions). Les clés vivent dans `.env.ai.local` (ignoré par Git) ; le plafond de crédits reste codé et le repli se fait sur l'adaptateur factice. Les noms de modèles changent vite (`gemini-2.5-flash-lite` n'est plus offert aux nouveaux comptes) : l'ADR date ses mesures                                      | Option 1 du porteur du projet                                                                                                           |

## Risques ouverts

- **Neon et API éveillée** : une API toujours allumée qui interroge la base (pg-boss interroge toutes les 2 s par défaut, `/health/ready` teste la base) empêche Neon de s'endormir. 0,25 CU × 730 h = 182 CU-heures, au-dessus des 100 gratuites : la base serait suspendue vers le 16 du mois. Parade prévue en NS-002 : la sonde ne touche que `/health/live` (sans base), intervalle pg-boss long (≥ 30 s) ou file en mémoire en phase 1, mesure des CU-heures consommées. À revalider avec le porteur du projet si la mesure dépasse 80 CU-heures.
- **Vercel Hobby** : usage personnel et non commercial. À revoir avant d'activer le paiement.

| 2026-11-13 | Tests unitaires | Obligatoires dans chaque PR pour tout code nouveau ou modifié, sans exception non justifiée ; ajoutés à `CLAUDE.md` (règle 4), au modèle de PR et à la définition de « terminé » | Demande du porteur du projet : ne jamais oublier |
| 2026-11-13 | Humaniser | Chaque texte rédigé (interface, PR, commits, docs, rapports) passe par le skill `humanizer` avant livraison ; ajouté à `CLAUDE.md` (règle 14) | Demande du porteur du projet : ne pas l'oublier |
| 2026-11-13 | Attribution | Aucune mention ni logo de Claude sur GitHub (commits, PR, issues) ; réglage `attribution` vide dans `.claude/settings.json` et règle 15 de `CLAUDE.md` | Demande du porteur du projet |
| 2026-11-13 | SonarQube Cloud | Organisation `yahyadrame` sur le plan OSS gratuit (projets publics seulement), projet `Yahyadrame_new-start`, analyse automatique coupée au profit de la CI (pour la couverture), quality gate « Sonar way » par défaut (mêmes seuils que ceux visés). Variables de dépôt `SONAR_ORGANIZATION` et `SONAR_PROJECT_KEY`, secret `SONAR_TOKEN`. Si le dépôt passe en privé, il faudra changer de plan | Gratuit, cohérent avec le dépôt public |
| 2026-11-13 | Protection de `main` | Checks obligatoires : `quality` et `SonarCloud Code Analysis`, branche à jour avant fusion | Quality gate vert exigé (règle 6 de `CLAUDE.md`) |
| 2026-11-13 | Actions GitHub tierces | Épinglées par SHA de commit complet (règle Sonar S7637) ; les actions `actions/*` restent en tag majeur | Sécurité de la chaîne d'approvisionnement |
| 2026-11-13 | Storybook en ligne | Hébergé sur GitHub Pages (`https://yahyadrame.github.io/new-start/`), publié par `.github/workflows/storybook.yml` à chaque fusion sur `main`. Pages activé avec l'accord du porteur du projet | Gratuit, sans compte de plus ; Vercel écarté pour cet usage |
| 2026-11-13 | Images Docker (NS-004) | Une image par application (api, worker, web), multi-étapes, utilisateur `node`, `HEALTHCHECK`. Cible de 250 Mo lue comme **taille compressée** (api 92, worker 62, web 75 Mo). Le worker écrit un fichier de vie lu par le `HEALTHCHECK` | Lecture de la cible à confirmer par le porteur du projet |
| 2026-11-15 | Choix des fournisseurs IA (ADR 0001) | LLM principal Groq `openai/gpt-oss-20b`, secours Gemini `gemini-3.5-flash-lite` ; STT Groq `whisper-large-v3-turbo` ; TTS Gemini à titre provisoire. Le porteur cherche lui-même une meilleure voix (TTS) et une source de voix réelles pour mesurer le STT, sans enregistrer la sienne. Orpheus reste écarté tant que ses conditions ne sont pas acceptées | Mesures du 2026-11-15 dans `docs/adr/0001-fournisseurs-ia.md` ; choix validé par le porteur du projet |
| 2026-11-15 | Sonde de disponibilité (NS-025) | Workflow GitHub Actions toutes les 10 minutes sur `/health/live`, à la place d'UptimeRobot | Le formulaire de création d'UptimeRobot ne s'ouvre pas pour le porteur du projet. Aucun compte de plus, 0 €. Limite : GitHub peut retarder une exécution planifiée de quelques minutes ; si l'API s'endort quand même, passer à Better Stack. |
| 2026-11-15 | Sonde de disponibilité (NS-025), mise à jour | Better Stack (offre gratuite, vérification toutes les 3 minutes) à la place du workflow GitHub Actions, supprimé | GitHub n'a lancé aucune exécution planifiée en plus de 2 heures, même avec des minutes décalées, et l'API de staging dormait (33 s au premier appel). Better Stack la garde éveillée et prévient par e-mail. 0 €, compte créé par le porteur du projet, sans carte. Limite : l'offre gratuite est faite pour le staging ; la production aura une offre qui ne dort pas (à décider avec le porteur). |
| 2026-11-15 | Secrets Kubernetes (NS-007) | Sealed Secrets (gratuit, sans coffre externe) tant qu'on est sur VPS ; External Secrets Operator si on passe sur AWS. NS-007 livré en trois PR (chart de base, résilience et réseau, cibles et secrets) | Budget de 0 € : Sealed Secrets n'a besoin d'aucun service payant. Coût : il faut sauvegarder la clé du contrôleur hors du cluster, car sans elle les secrets chiffrés sont perdus. Rien n'est déployé avant la phase 2. |
| 2026-11-15 | Voix de synthèse (NS-010) | On garde Gemini pour le TTS, avec essais puis repli sur l'adaptateur factice (déjà codé). Orpheus de Groq et ElevenLabs restent écartés pour l'instant | Aucun coût ni condition à accepter. Limite : la voix est moins naturelle que celle d'un service payant, à rouvrir avant la mise en production. Le porteur ne fournit pas sa voix : la source de voix pour le STT reste à trouver. |
| 2026-11-15 | Mise à jour des actions (NS-019) | Dependabot pour les actions GitHub, chaque semaine, en une seule PR groupée | Gratuit et intégré à GitHub, il garde les SHA épinglés à jour sans réglage de dépôt. Renovate écarté : une application de plus à installer | Choix du porteur |
| 2026-11-15 | Clôture du sprint 0 | Aucune approbation exigée sur `main` (le porteur est seul sur le dépôt ; il valide par « fusionne la N »). Dependabot à la place de Renovate. Tickets reportés là où ils servent : NS-016 (pg-boss) au sprint 2, NS-109 (e2e) au sprint 1, NS-017 (BullMQ), NS-021 (aperçu d'API), NS-608 (`release.yml`) et NS-609 (`nightly.yml`) au sprint 6 | Rien de tout cela n'a de parcours ou d'hébergement à servir avant. Les tickets gardent leur numéro, rien n'est perdu. |
| 2026-11-15 | Connexion par code (NS-102) | Le compte n'est créé qu'à la vérification du code : le formulaire d'inscription envoie le profil avec `/auth/otp/request`, qui le garde (avec le code haché) jusqu'à `/auth/otp/verify` ou l'expiration. Jeton d'accès signé avec la bibliothèque `jose` (ES256), clé privée dans `JWT_PRIVATE_KEY`, jamais dans le dépôt. NS-102 livré en 4 PR : envoi des codes, `/otp/request`, `/otp/verify`, `/refresh` et `/logout` | Pas de compte fantôme à nettoyer ; ES256 écrit à la main est un risque inutile. Ordre : API d'abord, écrans Bienvenue et Inscription ensuite (choix du porteur) |
| 2026-11-15 | Cookie de rafraîchissement entre Vercel et Render (NS-102) | Option A : le site redirige `/api/auth/*` vers l'API (rewrite Next), le navigateur ne voit qu'un domaine et le cookie reste `HttpOnly`, `SameSite=Lax`, chemin `/api/auth`. Écartés : `SameSite=None` (cookies tiers bloqués par Safari et Firefox), jeton dans le corps (lisible par un script). Le rewrite est posé avec l'écran d'inscription (NS-105). |
| 2026-11-16 | Schéma d'inscription partagé (NS-105) | Option B : `packages/shared` est créé avec le schéma d'inscription et utilisé d'abord par le site. Le contrôle Sonar a refusé le doublon (23 % de duplication) : l'API passe sur le paquet dans la même PR (option A, choix du porteur), NS-110 est fait ici. Écartés : option A tout de suite (Dockerfile et déploiement Render à revoir, PR trop grosse), schéma dans `apps/web` seulement (contredit `CLAUDE.md`). |
| 2026-11-17 | Test de niveau (NS-106) | Questions fixes (5, de plus en plus difficiles) : le LLM n'intervient qu'une fois, à la fin, pour estimer le niveau CECR. Livraison en deux temps : d'abord le test à l'écrit (garde d'accès, API, écran), puis la voix (micro et transcription Groq) dans une PR à part | Choix du porteur du projet. Un seul appel IA par test, résultat stable et testable en CI ; l'écrit se teste en ligne dès la première PR d'écran |
| 2026-11-18 | Cible des tests e2e (NS-109) | La CI construit le site et le lance sur le runner, puis Playwright le teste ; les aperçus Vercel restent pour les tests à la main | Choix du porteur du projet. Les aperçus sont protégés par la connexion Vercel : tester dessus demandait une clé de contournement et un réglage Vercel. Un build local est reproductible, sans secret, et ne dépend pas de l'attente du déploiement |
| 2026-11-18 | Profil et réglages (NS-107) | Quatre PR : API `GET/PATCH /me`, API export et suppression, écran des réglages, export et suppression dans l'écran. La ligne « Abonnement » de l'écran 16 attend le sprint paiements. Suppression du compte immédiate après confirmation : le compte et ses données partent en cascade, la session est fermée, les sauvegardes expirent seules sous 30 jours | Choix du porteur du projet. Pas de colonne ni de tâche planifiée, conforme à `docs/11-securite-donnees.md` |
| 2026-11-18 | Liste des discussions (NS-201) | Deux PR : API `GET /conversations`, puis écran `/chats`. Les statuts de la ligne du haut sont une constante dans `packages/shared` (une courte phrase par agent, sans migration) et le point « en ligne » s'affiche pour tout agent actif. Une colonne en base reste possible si le contenu doit changer sans redéploiement | Choix du porteur du projet : 12 phrases fixes ne justifient pas une migration |
| 2026-11-20 | Explorer les thèmes (NS-201) | Trois PR : API `GET /topics` et `GET /agents`, API `POST /conversations` (« Écrire »), écran `/explore`. Les 3 thèmes sans contact (Santé, Tech et IA, Cinéma et musique) s'affichent « Bientôt », sans ouvrir de page. Amour est masqué par l'API aux mineurs et aux comptes sans année de naissance, avec un `403 TOPIC_ADULT_ONLY` si l'appel est forcé. Seule l'année de naissance est connue : on ne compte comme majeure que la personne qui l'est à coup sûr (19 ans d'écart d'année ou plus). Le bouton « Appel vidéo » n'apparaît pas au MVP, il arrive avec la V3 | Choix du porteur du projet. Le contrôle d'âge vit côté API, le navigateur ne peut pas le contourner ; pas de bouton mort ni de faux contact |
| 2026-11-20 | Écran Conversation (NS-204) | Trois PR : API `GET /conversations/:id/messages` (pages de 30 par curseur), écran (bulles, historique, pagination en remontant), puis composer avec `POST /conversations/:id/messages` en HTTP (idempotent par `clientId` : un renvoi rend le message déjà enregistré, 200 au lieu de 201). Cette dernière PR est coupée en deux (API, puis composer) pour rester sous 400 lignes. L'envoi passe par HTTP tant que le temps réel (NS-202) n'existe pas ; NS-202 le remplacera par `message.send`. L'agent ne répond pas avant NS-203 | Choix du porteur du projet. Un écran testable tout de suite, sans attendre l'infrastructure temps réel ni l'IA |
| 2026-11-21 | Réponse d'agent (NS-203) | L'agent répond sans file ni temps réel d'abord : l'API l'appelle juste après l'envoi, dans son processus, et l'écran relit l'historique toutes les 2 s. NS-016 (pg-boss) et NS-202 (Socket.IO) remplaceront cette livraison sans changer le contrat des messages. Coût accepté : un sondage à retirer, et une réponse perdue si l'API redémarre pendant l'appel. Découpe : (1) gabarit `agent.v1` dans `packages/ai`, (2) API de la réponse et de la correction, (3) écran (« en train d'écrire… »), (4) modération, détresse et jeux d'évaluation. Le gabarit est une constante TypeScript (`packages/ai/src/prompts/agent.v1.ts`) et non un fichier texte, pour éviter de copier un fichier au build | Choix du porteur du projet : réponse directe, sans file |
| 2026-11-20 | Autonomie jusqu'à 19 h | Le porteur est absent et laisse Claude Code travailler seul : il retient l'option recommandée, pousse, ouvre et fusionne les PR dont la CI et le quality gate sont verts, sans demander. Il ne crée aucun compte et ne pose aucune clé d'API ni aucun secret. Il reste prudent sur les dépenses (règle 11 de CLAUDE.md). Au retour du porteur, un compte rendu liste les décisions prises | Choix du porteur du projet |
| 2026-11-20 | Autonomie prolongée jusqu'à 21 h | Même régime que la ligne précédente, prolongé à la demande du porteur : Claude Code continue sans poser de question, ouvre un navigateur pour vérifier, pousse et fusionne. Toujours ni compte créé, ni clé d'API ou secret posé. | Le porteur n'est pas disponible |
| 2026-11-20 | Garde de sortie de l'agent (NS-203) | Une réponse d'agent est vérifiée par motifs avant d'être enregistrée : pas de « je t'aime », pas de reproche, pas de présentation en humain, aucun contenu sexuel. Une réponse refusée est redemandée deux fois, puis la personne voit le message d'échec ; seule la raison est journalisée, jamais le texte. Pas de modèle de modération pour l'instant : il coûterait un appel de plus par message. | Gratuit, testable, et couvre les règles écrites dans `docs/09-ia-agents.md`. À remplacer ou compléter par un modèle si les motifs laissent passer des cas réels |
| 2026-11-20 | Cartes de révision (NS-304) | Une carte `ReviewCard` n'est créée que pour une expression ratée dans un jeu. Le carnet reste une liste de relecture, sans cartes. | Une entrée du carnet est une phrase corrigée, pas une `Expression` : la clé étrangère de `ReviewCard` ne s'y applique pas | Confirmé par le porteur du projet. La création des cartes arrive avec les jeux (NS-303) |
| 2026-11-20 | Questions de jeu sans état (NS-303) | `GET /games/:type/questions` rend des questions avec leur réponse ; l'écran corrige tout seul et la partie n'a pas de session côté serveur au MVP. Les points et les expressions ratées seront envoyés après coup. | Retour immédiat sans attendre le réseau, et le mode hors connexion de NS-305 en a besoin. Contrepartie : la réponse est visible dans la requête, donc pas de classement fiable | À revoir si on ajoute des classements ou des récompenses sensibles à la triche |
| 2026-11-21 | Autonomie jusqu'à 12 h | Même régime que les précédentes : Claude Code retient l'option recommandée, pousse, ouvre et fusionne les PR dont la CI et le quality gate sont verts, sans demander. Toujours ni compte créé, ni clé d'API ou secret posé, et prudence sur les dépenses. | Choix du porteur du projet |
| 2026-11-21 | Autonomie prolongée jusqu'à 13 h | Même régime que celle de 12 h : option recommandée retenue, PR vertes poussées et fusionnées sans demander. Toujours ni compte créé, ni clé d'API ou secret posé, et prudence sur les dépenses. | Choix du porteur du projet |
| 2026-11-21 | Autonomie prolongée jusqu'à 14 h | Même régime : PR vertes poussées et fusionnées sans demander ; toujours ni compte créé, ni clé d'API ou secret posé, et prudence sur les dépenses. | Choix du porteur du projet |
| 2026-11-21 | Autonomie prolongée jusqu'à 15 h | Même régime que jusqu'à 14 h : PR vertes poussées et fusionnées sans demander ; toujours ni compte créé, ni clé d'API ou secret posé, et prudence sur les dépenses. | Choix du porteur du projet |
| 2026-11-21 | Autonomie prolongée jusqu'à 16 h | Même régime que jusqu'à 15 h : PR vertes poussées et fusionnées sans demander ; toujours ni compte créé, ni clé d'API ou secret posé, et prudence sur les dépenses. | Choix du porteur du projet |
| 2026-11-21 | Contraste du rouge danger (NS-610) | `--color-danger` passe à `#C8363B` en clair et reste `#E5484D` en sombre ; nouveau jeton `--color-danger-solid` (`#C8363B`) pour le fond des boutons rouges. | La règle est 4,5:1 : l'ancien rouge n'atteignait que 3,91:1 sur blanc. Un seul jeton ne tient pas dans les deux thèmes | Maquettes à aligner sur les nouvelles valeurs |
| 2026-11-21 | Accès à l'écran Notifications | Une cloche dans l'en-tête de toutes les pages, avec un point quand il y a du non-lu. | Choix du porteur du projet (plus visible que sur Discussions seule) | Ticket à créer : NS-503, tranche 6 |
| 2026-11-21 | Heure du rappel | Elle se règle au Profil seulement, pas sur l'écran Notifications. | Un seul endroit, pas de doublon à maintenir | — |
| 2026-11-21 | Limite de messages par jour (NS-509) | On garde la variable `MESSAGES_PER_DAY`, pas de table `FeatureFlag`. | Déjà en place ; le changement demande un redémarrage, pas un redéploiement du code | À revoir si on veut régler sans redémarrer |
| 2026-11-21 | Autonomie prolongée jusqu'à 17 h | Même régime que jusqu'à 16 h : PR vertes poussées et fusionnées sans demander ; toujours ni compte créé, ni clé d'API ou secret posé, et prudence sur les dépenses. | Choix du porteur du projet |
| 2026-11-21 | Autonomie prolongée jusqu'à 19 h | Même régime que jusqu'à 17 h : PR vertes poussées et fusionnées sans demander ; toujours ni compte créé, ni clé d'API ou secret posé, et prudence sur les dépenses. | Choix du porteur du projet |
| 2026-11-21 | Défi du jour (NS-302) | Un Vrai ou faux de 10 questions, le même pour tous ce jour-là (graine = jour de la personne). Terminé, il donne 5 XP par bonne réponse plus 20 XP de bonus la première fois du jour ; les fois suivantes, seulement les 5 XP. L'état est retenu dans `DailyActivity.challengeDone` (migration additive). | Choix du porteur du projet (« défi avec bonus d'XP ») | Une personne peut rejouer le défi, sans nouveau bonus |
| 2026-11-21 | Autonomie prolongée jusqu'à 21 h | Même régime que jusqu'à 19 h : PR vertes poussées et fusionnées sans demander ; toujours ni compte créé, ni clé d'API ou secret posé, et prudence sur les dépenses. | Choix du porteur du projet |
| 2026-11-21 | Autonomie prolongée jusqu'à 22 h | Même régime que jusqu'à 21 h : PR vertes poussées et fusionnées sans demander ; toujours ni compte créé, ni clé d'API ou secret posé, et prudence sur les dépenses. | Choix du porteur du projet |
| 2026-11-21 | Autonomie prolongée jusqu'à 23 h | Même régime que jusqu'à 22 h : PR vertes poussées et fusionnées sans demander ; toujours ni compte créé, ni clé d'API ou secret posé, et prudence sur les dépenses. | Choix du porteur du projet |
| 2026-11-21 | Export `pg_dump` (NS-604) | Pas de workflow `backup.yml` pour l'instant : il manipulerait l'adresse de la base et publierait un dump de données personnelles, et il ne sert à rien sans le secret `BACKUP_DATABASE_URL`. On reprend quand le porteur fournit le secret et la version de PostgreSQL de Neon. | Choix du porteur du projet (recommandation suivie) |
| 2026-11-24 | Demande de permission des notifications push (NS-611) | Les deux emplacements : un réglage « Rappels sur ce téléphone » au Profil, à côté de l'heure du rappel, et un encart sur l'écran Notifications. L'encart disparaît après un refus et la demande ne part jamais au premier chargement. | Choix du porteur du projet (option 3) |
| 2026-11-24 | Refonte de l'interface (NS-033, NS-034) | Style WhatsApp Web sur ordinateur et application WhatsApp sur mobile, appliqué à toute l'application (option b) : barre latérale et deux colonnes sur ordinateur, barre du bas sur mobile. On garde notre palette et nos thèmes ; on reprend de WhatsApp les formes et la structure (disposition, liste, bulles, en-têtes, navigation). Les maquettes sont mises à jour avant le code. Ordre : NS-031 (connexion), NS-032 (icône iPhone), NS-035 (accès au Profil), puis les maquettes. | Choix du porteur du projet (option b) |
| 2026-11-24 | Recherche de messages (NS-037) | Elle porte sur toutes les discussions (option B) : une route API de recherche, un champ depuis la liste, résultats avec extrait surligné. | Choix du porteur du projet (option B) | Route à documenter dans `docs/08-api.md` |
| 2026-11-24 | Fonds de conversation (NS-038) | Le choix est gardé sur le compte (option B) : champ `chatBackground` sur `User`, migration additive. | Choix du porteur du projet (option B) | Migration à décrire dans `docs/07-modele-de-donnees.md` |
| 2026-11-24 | Effacement de la base de staging (NS-038) | Au moment d'appliquer la migration de NS-038, on efface toutes les données de la base Neon de staging (comptes, conversations, messages, progrès, abonnements push, notifications), puis on relance le seed (contacts, jeux, noyau pédagogique). Staging seulement, jamais la production. | Choix du porteur du projet (option A) : on est encore en test, sans vrai client | Pas de sauvegarde (NS-604 en attente) ; la personne doit se réinscrire |
| 2026-11-25 | Effacement de la base de staging (NS-038), fait | Toutes les tables vidées (sauf `_prisma_migrations`), seed relancé (1 000 mots, 339 expressions, 9 thèmes, 12 contacts), puis les 5 offres et 10 prix remis en rejouant les insertions de la migration `offres_et_prix`. Staging seulement ; production intacte. | Exécuté après accord du porteur du projet | Les offres viennent d'une migration, pas du seed : tout futur effacement doit les rejouer (ou le seed devra les porter) |
| 2026-11-24 | Liste des fonds de conversation (NS-038) | Dix fonds sobres, en traits fins SVG, sans dégradé ni image : Uni (défaut), Citron doux, Points, Grille, Cahier, Diagonales, Alvéoles, Ondes, Losanges, Cercles. Valeurs `NONE`, `TINT`, `DOTS`, `GRID`, `RULED`, `DIAGONAL`, `HONEYCOMB`, `WAVES`, `DIAMONDS`, `CIRCLES`. Les fonds « artistiques » (Matisse, vagues japonaises, azulejos, Wax, Bauhaus) sont écartés pour l'instant. | Choix du porteur du projet (« on les prend tous », maquette des fonds) | Contraste 4,5:1 des bulles à vérifier sur capture |
| 2026-11-24 | Menu « ⋮ » de la conversation | Il n'est ajouté qu'avec NS-038 : le menu ouvre le choix du fond de la conversation. Pas de bouton sans contenu avant. | Choix du porteur du projet | — |
| 2026-11-25 | Écran de démarrage (NS-041) | Piste 3 « La correction » (2,7 s) à la toute première ouverture, piste 1 « La bulle s'ouvre » (1,3 s) ensuite ; fond noir, passable d'un toucher (voir `docs/17-ecran-demarrage.md`) | Choix du porteur du projet | Variante à 0,8 s quand les données sont prêtes : pas encore faite |
| 2026-11-25 | Écran de démarrage à chaque ouverture (NS-043) | Il joue à chaque chargement ou rechargement de la page, et au retour dans l'appli après 5 minutes ou plus en arrière-plan. Mêmes durées qu'avant (2,7 s la toute première fois, 1,3 s ensuite). | Choix du porteur du projet | Remplace « une fois par ouverture » de NS-041 |
| 2026-11-25 | Cloche des notifications (NS-044) | Plus d'icône flottante : mobile, la cloche est dans l'en-tête de chaque écran, à droite du titre ; ordinateur, entrée de la barre latérale. Le point de non-lu est conservé. | Choix du porteur du projet | — |
| 2026-11-25 | Profil en sous-pages (NS-045) | Le Profil montre un en-tête (avatar, nom) puis des lignes qui ouvrent chacune leur page de réglages. Les nouveaux réglages viendront en tickets séparés. | Choix du porteur du projet | — |
| 2026-11-25 | Barre d'écriture complète (NS-039, NS-046, NS-047) | Barre façon WhatsApp avec + (photos, fichiers), micro (vocaux) et envoi, et envoi réel de bout en bout. | Choix du porteur du projet | Stockage des fichiers à choisir avant NS-047 (Cloudinary proposé par le porteur du projet) et coût à valider ; l'IA pour la prononciation n'est pas décidée |

## 2026-11-25 — Actions sur un message (NS-054)

- Supprimer : le texte est effacé en base, la bulle reste et devient « Message supprimé » des deux côtés (recommandation acceptée par le porteur). Colonne `deletedAt`.
- Modifier : seulement ses propres messages, mention « modifié », la réponse du contact ne change pas, la correction est refaite sur le nouveau texte.
- Transférer : vers une autre conversation, avec la mention « transféré ».
- Copier : ajouté à la demande du porteur, avec la suppression.

## 2026-11-25 — Inscription en plusieurs étapes, choix multiples (NS-056)

- Objectifs : jusqu'à 4 à cocher, parmi 8 (bourse, travail, voyage, amis, études, examens, affaires, culture). `goal` reste l'objectif principal (le premier choisi) pour ne rien casser ; `goals` garde la liste.
- Centres d'intérêt : jusqu'à 8 parmi 16, dans `interests`. Ils serviront à proposer des contacts et des sujets (catalogue de domaines, ticket suivant).
- 2026-12-13 (NS-416), remplace les deux limites ci-dessus : objectifs et centres d'intérêt sans limite de nombre (choix du porteur du projet).
- Contrat de l'API : `goals` et `interests` sont facultatifs dans `POST /auth/otp/request` (listes vides par défaut), donc les anciens clients continuent de marcher. Migration additive ; les comptes existants reprennent leur objectif unique dans `goals`.

## Connexion Google (NS-103), 2026-11-26

- Le jeton Google est vérifié côté API avec `jose` et les clés publiques de Google : aucune nouvelle dépendance.
- Un compte Google se rattache au compte qui a le même e-mail, à condition que Google l'ait vérifié. Sans compte, la création demande le profil d'inscription (le numéro reste obligatoire).
- Sans `GOOGLE_CLIENT_ID`, la route répond 503 et le bouton reste masqué. Le client OAuth est créé par le porteur du projet.
| 2026-11-25 | Catalogue élargi (NS-058) | 8 thèmes ajoutés (Jeux vidéo, Cuisine, Mode, Art, Sciences, Spiritualité, Nature, Livres) et 11 contacts : un par nouveau thème, plus un pour Santé, Tech et IA, Cinéma et musique qui affichaient « Bientôt ». Total : 17 thèmes, 23 contacts. Le contact Spiritualité ne prêche jamais et ne cherche pas à convaincre ; le contact Santé ne pose aucun diagnostic. Les propositions « Pour toi » selon les centres d'intérêt suivent dans une PR à part. | Choix du porteur du projet (domaines élargis) ; contenu seulement, sans migration (seed rejouable) | Le seed doit être relancé sur staging pour faire apparaître les nouveaux contacts |
| 2026-11-25 | Avatars au choix (NS-049) | Générés avec DiceBear (code MIT, 0 €, SVG sans appel réseau). On ne garde que les 4 styles dont les dessins sont en CC0, donc sans mention obligatoire : Open Peeps, Notionists, Lorelei, Thumbs. Les styles CC BY 4.0 (Adventurer, Micah, Personas) et Bottts (licence propriétaire) sont écartés. Licences lues dans le fichier LICENSE de chaque paquet. | Choix du porteur du projet | Remplacée le jour même par la ligne « Avatars » ci-dessous |
| 2026-11-25 | Avatars | Le porteur du projet fournit ses propres maquettes et SVG (`design/avatars/`, `docs/18-avatars.md`) : silhouettes neutres comme sur WhatsApp, par défaut pour les personnes sans photo, et une silhouette à détail par contact IA (7 variantes, rond ou carré arrondi). Éditeur d'avatar de l'utilisateur avec DiceBear `avataaars` (licence « libre pour usage personnel et commercial », pas CC0), après les silhouettes. Style par défaut confirmé : contacts IA en `duo`, personnes sans avatar en `gris`, les deux en carré arrondi (`carre`), réglable sans redéploiement. Les silhouettes des 11 contacts ajoutés par NS-058 seront fournies par le porteur. Tickets NS-062 à NS-064 (les numéros NS-016 à NS-018 du document étaient déjà pris). | Choix du porteur du projet | — |
| 2026-11-25 | Avatars : bibliothèque et stockage | Les silhouettes du zip sont des exemples, multipliés en 360 silhouettes (`a001` à `a360`) et 16 palettes dans le même trait (planche validée). Le choix est enregistré sous forme d'un petit champ `avatar` `{ id, palette?, variante? }` sur le profil (colonne JSON facultative `User.avatar`) et, plus tard, sur chaque contact personnalisé : la personne choisit la silhouette, la palette et la variante (option A). Chaque contact IA garde sa silhouette d'origine tant que la personne n'en choisit pas une autre. | Choix du porteur du projet | — |
| 2026-11-25 | Avatars : réglages sans redéploiement | Option A : le style des contacts et la forme viennent des variables `NEXT_PUBLIC_AVATAR_CONTACT_STYLE` (défaut `duo`) et `NEXT_PUBLIC_AVATAR_SHAPE` (défaut `carre`). Un changement demande un redéploiement du web, pas de code. Pas de table de réglages en base. | Choix du porteur du projet | — |
| 2026-11-26 | Fiche contact (NS-051, parties 2 et 3) | Partie 2 : présentation, centres d'intérêt et niveau écrits à la main dans le catalogue. Partie 3 : les quatre variantes (ton, accent, difficulté, avatar) d'un coup ; l'accent demande des voix en plus, donc coût fournisseur à confirmer avant de coder | Choix du porteur du projet |
| 2026-12-09 | Autonomie jusqu'à 6 h | Même régime que les précédentes : option recommandée retenue, PR vertes poussées et fusionnées sans demander. Toujours ni compte créé, ni clé d'API ou secret posé, et prudence sur les dépenses. | Choix du porteur du projet |
| 2026-12-09 | Choix pris pendant l'autonomie, confirmés | (1) Un adaptateur IA factice avertit sans bloquer le démarrage (NS-028). (2) Même texte d'accord vocal sur les trois écrans (NS-403). (3) 100 transcriptions par jour et par personne (NS-509). | Confirmé par le porteur du projet le 09/12 |

## 2026-11-26 — Réactions sur un message (NS-054, NS-055)

- Une seule réaction par message et par personne, six émojis fixes (👍 ❤️ 😂 😮 😢 🙏), retirable. Les contacts IA ne réagissent pas.
- Stockage : colonne `reaction` sur `Message` (pas de table), `PUT /messages/:id/reaction`. Une table se justifiera le jour où plusieurs personnes partagent une conversation.

## 2026-11-26 — Stickers (NS-055, NS-063)

- Source : stickers maison, dessinés en SVG dans le style des silhouettes (0 €, aucune licence). Les 8 de départ (Thanks!, Got it!, Well done!, Hmm…, Oops!, Sorry!, No way!, See you!) passent à **63**, en 5 groupes (Politesse, Accord, Joie, Émotions, Quotidien), composés de pièces (yeux, sourcils, bouche, accessoire) : `design/stickers/stickers.js`. Le porteur veut « beaucoup » : on pourra en ajouter en combinant les pièces. Choix du porteur parmi 4 options, style validé le 2026-11-26.
- GIF (GIPHY, Tenor) : repoussés à NS-059, avec la question du contenu et du coût.
- Planche à valider avant le code : `design/stickers/maquette-stickers.html`.

## 2026-11-26 — Liste complète d’émojis (NS-059)

- Ordinateur : la liste maison de 40 émojis est remplacée par `emoji-mart` et ses données (licence MIT, 0 €), chargés à l’ouverture du panneau et servis par notre site, sans CDN. Le composant web est utilisé directement, car `@emoji-mart/react` n’accepte pas React 19.
- La recherche marche en français et en anglais (demande du porteur du projet), avec ou sans accents. Les mots français viennent d’`emojibase-data` (MIT, 0 €, environ 89 Ko compressés) et sont ajoutés aux mots-clés de la bibliothèque à l’ouverture du panneau.
- Les GIF restent en attente (choix du porteur du projet) : rien à développer pour l’instant.

## 2026-11-26 — Transfert à plusieurs contacts (NS-066)

- On coche les conversations, puis on envoie le même message à toutes (demande du porteur du projet).
- La liste reprend les conversations déjà ouvertes, comme avant.
- Chaque envoi compte dans la limite de messages du jour et déclenche une réponse du contact. Pas d'autre plafond sur le nombre de cases : la limite du jour suffit pour l'instant.
- Aucun changement d'API : le web envoie les messages un par un.


## 2026-11-26 — Stickers des contacts (NS-061, partie 1)

- Un contact n'envoie un sticker qu'en retour, quand la personne vient d'en envoyer un (choix du porteur du projet parmi 3 options). Il répond toujours par du texte, le sticker suit et reste facultatif.
- Les contacts n'envoient ni « Kiss! » ni « Miss you » : `docs/09-ia-agents.md` exclut le jeu romantique et la pression affective.
- Un émoji au plus par réponse. Aucun nouveau service, aucune migration : la colonne `sticker` existe déjà.

## 2026-11-26 — Stickers récents (NS-059)

- Les huit derniers stickers envoyés s'affichent en haut du panneau, gardés sur l'appareil comme les émojis récents. Pas de synchronisation entre appareils : elle demanderait une table et une route, à faire si le besoin apparaît.
- L'ordre ne change qu'à la réouverture du panneau, pour que les boutons ne bougent pas sous le doigt.

## 2026-11-26 — Rythme des réponses (NS-069)

Choix du porteur du projet.

- Attente selon la longueur de la réponse, parmi 3 options : environ 4 s pour « Hey! », 8 s pour deux phrases, 15 s au plus. Le temps de l'IA compte dans l'attente.
- Plusieurs messages d'affilée : une réponse par message, dans l'ordre, parmi 2 options. Les attentes s'ajoutent.
- La détresse ne fait pas la queue : réponse immédiate, et les réponses encore en attente ne gardent que leur correction.
- La file vit en mémoire de l'API : avec plusieurs instances ou un redémarrage fréquent, il faudra une file de jobs.

## 2026-11-26 — Messages non lus (NS-068)

- Un message est lu quand sa conversation est affichée et l'appli au premier plan (demande du porteur du projet). L'API ne change pas.
- En attendant le temps réel (NS-202), la liste des discussions se relit toutes les 5 secondes tant que l'appli est à l'écran.

## 2026-11-27 — Photos et vocaux (NS-047)

Choix du porteur du projet.

- Photos et vocaux seulement, pas de PDF pour l'instant.
- Stockage : Backblaze B2 et Cloudflare R2 d'abord, Cloudinary ensuite. Un seul fournisseur actif, choisi par `MEDIA_PROVIDER` ; les anciens fichiers restent lus chez leur fournisseur. Remplace « Médias : Cloudinary » du 2026-11-12.
- Le vocal peut être indisponible : quota de l'abonnement, coupure par réglage, panne ou service non configuré.
- Choix technique : les fichiers passent par l'API (taille et type vérifiés, pas de réglage CORS sur le bucket), signés avec `aws4fetch`.
- Le contact écoute les vocaux mais ne voit pas les photos : il demande de les décrire en anglais.
- La barre d'écriture ne propose plus « Fichier » (écart assumé avec les maquettes). Il ne restait qu'un choix dans le menu : le bouton « + » devient « Envoyer une photo » et ouvre directement les images.
- Limites par jour au lancement, pour tous : 30 vocaux et 10 photos. À l'activation du paiement : Gratuit 5 et 3, Plus et Pass 30 et 20, Pro 60 et 40. Le Gratuit garde donc quelques vocaux, que `docs/14` réservait à Plus.
- Messages éphémères façon WhatsApp, gratuits pour tous, après NS-047 (NS-070).
- Les vocaux et les photos ne comptent pas dans les 60 messages écrits du jour : chacun a sa limite.
- Transférer un vocal ou une photo compte dans la limite du jour de son type (suite de cette ligne et de NS-066) et le contact répond. Le fichier n'est ni rangé ni transcrit à nouveau, et un vocal expire toujours 30 jours après son premier envoi.
- Lecteur vocal (option B) : l'onde est calculée à l'enregistrement et gardée avec le message, puis dessinée par wavesurfer.js. Rien n'est téléchargé avant la lecture et le bucket ne demande aucun réglage CORS.
- L'API ajoute `media.expired` : « Vocal expiré » ne s'affiche que dans ce cas, « Vocal indisponible » pour un fichier dont le stockage n'est plus configuré.
- Texte d'un vocal (option C) : la bulle montre le lecteur, comme la maquette, et un bouton « Voir le texte » déplie ce qui a été compris.

## 2026-11-28 — Lecture des photos (NS-078)

Choix du porteur du projet.

- Le contact comprendra les photos : Groq `qwen/qwen3.8-27b` les décrit (modèle en préversion, offre gratuite). Remplace « ne voit pas les photos » du 2026-11-27 une fois NS-078 livré.
- Conditions de Groq lues le 2026-11-28 : 18 ans pour utiliser leurs services en tant que client, obligations envers les mineurs à la charge de l'appli, entraînement sur les données interdit sans permission.
- Gemini écarté pour les photos (conditions d'âge et d'usage des données). Son usage actuel est traité par NS-079.

## 2026-11-28 — Stockage de staging (NS-047)

- Backblaze B2 d'abord. La région du bucket (est des États-Unis) est gardée pour staging seulement ; à revoir avant la production (`docs/11`, transferts hors UE).

## 2026-11-28 — Outils gratuits jusqu'au lancement

Choix du porteur du projet.

- Rien de payant pour l'instant : on branche et on teste des outils gratuits. Le budget IA reste à 0 € par mois.
- Les API payantes viendront quand l'application sera vivante, pour la rendre complète et capable d'accueillir des milliers d'utilisateurs ou plus.
- L'assistant guide et recommande ; chaque dépense reste soumise à l'accord du porteur.

## 2026-11-28 — Statuts, jeux et publicité

Choix du porteur du projet.

- Jeux et Série sont regroupés dans un seul onglet. La place libérée accueille un onglet Statuts. Les maquettes sont mises à jour et validées avant le code (NS-307).
- Statuts publiés par les contacts IA et nos annonces seulement (option A). Pas de statuts d'utilisateurs. Les statuts, prévus en V2, passent avant le lancement.
- Pas de publicité au premier lancement ; à rediscuter ensuite.
- Jeux : des animations de personnages vivantes, comme celles qu'on voit sur Duolingo, sans 3D lourde. Nos propres visuels et sons : on s'inspire, on ne copie pas.
- Liste des discussions : heure aujourd'hui, puis « Hier », le jour de la semaine, et la date au-delà (NS-080).
- Animations : motion design réalisé dans le code (Motion et SVG). Rive n'est pas utilisé.

## 2026-11-29 — Lecture des photos activée sur staging (NS-078)

- Choix du porteur du projet : fusionner la fenêtre d'accord (#394) et activer la lecture à la suite. `VISION_PROVIDER=groq` ajouté à l'API de staging sur Render. Vider la variable éteint la lecture.
- Essai du porteur du projet le même jour : un dessin d'abeille envoyé à Jade, qui a répondu sur l'abeille. « Ne voit pas les photos » (2026-11-27) ne vaut plus sur staging pour les personnes qui ont accepté.
- Avant la production : les points de NS-081.

## 2026-11-29 — Menu de la conversation et heures de la liste

Choix du porteur du projet (option A, après le tri du sprint 2).

- Le menu « ⋮ » de la conversation (fin de NS-038) puis les heures de la liste des discussions (NS-080), en deux petites PR. Les maquettes de la nouvelle navigation (NS-307) viennent ensuite.
- Le menu utilise le `dropdown-menu` de Radix, la bibliothèque déjà retenue dans `docs/04-design-system.md` (gratuite). Il ne contient pour l'instant que « Fond de la conversation ».

## 2026-11-29 — Navigation avec « Jouer » et « Statuts » (NS-307)

Choix du porteur du projet sur les maquettes <https://claude.ai/artifact/ADnaFktHuH1hw4uG4vfKMh>.

- Ordre de la barre (A) : Discussions, Statuts, Jouer, Progrès, Profil. Le rail de l'ordinateur garde cet ordre, avec Notifications et Profil en bas.
- Écran « Jouer » (B) : deux onglets, « Jeux » puis « Série ». La recommandation était A (tout sur une page).
- Statuts (A) : une liste (annonces, nouveaux, déjà vus), puis le statut en plein écran avec « Répondre », comme sur WhatsApp.

## 2026-11-29 — Onglet « Jouer » (NS-308)

Choix du porteur du projet : NS-308 est le ticket suivant, avec les points ci-dessous.

- Adresse `/play`, en anglais comme les autres. `/games` et `/series` y redirigent, `/series` sur l'onglet « Série » (`/play?tab=series`).
- L'onglet « Série » affiche « Bientôt » tant que son écran n'est pas construit.
- La barre compte d'abord 4 onglets : Discussions, Jouer, Progrès, Profil. « Statuts » s'ajoutera avec son écran (NS-406).

## 2026-11-30 — Jeux en liste, un logo par jeu (NS-302)

Choix du porteur du projet, à partir de l'écran « Jeux de réflexion » de LinkedIn.

- Liste (B) : un jeu par ligne, avec son logo, son nom, une phrase et un bouton « Jouer » à contour. Elle remplace les tuiles du 2026-11-29.
- Chaque jeu a son propre logo, comme une application sur un téléphone. Tout nouveau jeu arrive avec le sien.
- Fond des logos (1) : noir, gris foncé en thème sombre, dessin vert et blanc. La recommandation était le 1.
- Deux jeux seulement sont annoncés « Bientôt » : « Quelle réplique ? » et « Dictée express ».
- La liste des épisodes suivra la même présentation avec la série (NS-402).

## 2026-12-03 — Série : première version en texte (NS-401, NS-402)

Choix du porteur du projet.

- Liste des 7 épisodes et épisode lisible en anglais et en français avec ses expressions (B2, choisi le 2026-11-30). Tous les épisodes sont ouverts : pas de verrouillage dans cette version. Coût : 0 €.
- Un dessin par épisode, fait dans le code. Pas d'images ni de voix générées pour l'instant.
- Répliques sans genre pour « Toi » (jours 4 et 5) : « You're new here, right? », « Hey, newbie. Ready to lose? », « Leave my roommate alone. »

## 2026-12-03 — Série jour par jour (NS-402)

Choix du porteur du projet.

- Un épisode est « fait » quand la personne appuie sur « J'ai terminé » en bas de la page (choix 1, aussi recommandé). Il rapporte 30 XP, une seule fois.
- Le suivant s'ouvre le lendemain, dans le fuseau de la personne. Cela remplace « tous les épisodes ouverts » de la première version.
- La variante libre (NS-403) s'ajoutera à la condition quand elle existera. Coût : 0 €.

## 2026-12-04 — Lecteur d'épisode (NS-403)

- NS-403 se fait en 4 lots : Regarder, Décortiquer, Répéter, puis Jouer la scène et variante libre.
- Voix du navigateur pour commencer (0 €), plutôt que des fichiers Gemini préparés ou pas de son.
- Lecteur de la maquette avec ses 5 étapes, plutôt qu'un bouton d'écoute sur la page actuelle.
- Décortiquer : une carte à la fois, anglais devant, sens et astuce au dos (forme C).
- Après essai sur téléphone : une voix par personnage avec la voix du téléphone (A, 0 €), les fichiers audio préparés attendront. Vitesse de 0,5× à 2×, départ à 0,75×, environ 1 s entre deux répliques.
- Second essai : les voix par personnage sonnent robot, elles sont retirées. Retour à la voix par défaut, avec une seule seconde voix (britannique) quand le téléphone en a une fiable, sans changer la hauteur. Remplace la ligne précédente sur les voix.
- Répéter : la personne voit les mots reconnus ou « pas reconnus » (pas de note chiffrée). On réutilise la transcription du test de niveau et la comparaison se fait dans le navigateur. Coût : 0 €.
- Troisième essai, sur iPhone : la voix du téléphone grince. Voix Gemini enregistrées une fois (essai jugé clair), 0 €, étalées sur plusieurs jours selon le quota gratuit ; une voix par personnage. La voix du téléphone reste pour ce qui n’est pas encore enregistré et pour les phrases avec le prénom.
- 2026-12-05, voix de la série : Jade et « toi » validées par le porteur ; les autres voix ne sont enregistrées qu'après écoute. Dans Jouer et Libre, « Écouter » n'apparaît que sur une phrase enregistrée. Les deux répliques avec le prénom seront fabriquées par le serveur, voix « toi », avec la voix du téléphone en secours : accepté pour les essais avec 5 à 10 proches prévenus que leur prénom part chez Google, à revoir avant le lancement. Pas de clonage de la voix des personnes.
- 2026-12-05, fin d'épisode : « J'ai terminé » apparaît après la variante libre, ou si la scène est indisponible (panne, limite du jour, réponse de soutien après un message de détresse). « En cours » et ce déblocage sont retenus sur l'appareil seulement, sans changement de base ni d'API.

- 2026-12-09, traduction dans Jouer/Libre (NS-512) : le porteur choisit l'option B. Bouton « Traduire » sur chaque phrase du personnage (en français, à la demande, 60 par jour), puis, dans une seconde PR, aide pour écrire sa réponse en anglais depuis le français. Rien n'est gardé côté serveur ; coût : quelques appels IA.
| 2026-12-10 | Traduction dans les jeux (NS-314) | Le français de la base s'affiche après la réponse, jamais avant. Aucun appel à une IA. |
| 2026-12-09 | Hors connexion, tranche 1 (NS-305) | Serwist compile `src/sw/sw.ts` vers `public/sw.js` (fichier généré, hors git) ; il met en cache les fichiers du build et affiche `/offline` quand une page ne charge pas. Les notifications push sont reprises dans ce même worker. Les réponses de l'API ne sont jamais mises en cache. | Les réponses de l'API sont privées (un appareil peut être partagé) ; la mise en cache de données (jeux, cartes de révision) sera décidée dans les tranches suivantes | Choisi par le porteur : 3 PR (cache + écran, jeux hors ligne, file d'attente des réponses). Le cache d'avance pèse environ 8,7 Mo non compressé : à alléger si les premiers essais sont lents |
| 2026-12-09 | Jeux hors connexion, tranche 2 (NS-305) | Le worker garde la page `/play` (NetworkFirst) ; le front garde en `localStorage` les 60 dernières questions de chaque jeu et les rejoue quand le réseau tombe. Aucune réponse d'API n'est mise en cache par le worker. | Les questions ne sont pas privées mais la requête porte le jeton : on évite de cacher l'API côté worker | Les points et expressions ratées jouées hors ligne partent avec la file d'attente (tranche 3) ; défi du jour et révisions pas encore hors ligne |
| 2026-12-09 | File d'attente des résultats (NS-305, tranche 3) | Sans réseau, les envois de fin de partie (points, défi du jour, expressions ratées) vont dans une file en `localStorage` (50 au plus) et repartent dans l'ordre à l'ouverture des jeux et au retour du réseau. Un refus 4xx jette l'envoi ; 401 et 5xx le gardent. | Ce sont quelques nombres : IndexedDB et une bibliothèque en plus n'apportent rien, et c'est le même stockage que les questions en réserve | À passer en IndexedDB si les envois deviennent gros ou nombreux. Réponses de cartes de révision pas encore hors ligne |
| 2026-12-10 | Jeu « Dis-le » (NS-311) | Phrase comprise si l'expression travaillée est entièrement reconnue ; compteur de transcriptions commun (100 par jour) ; écran construit sur le modèle des autres jeux, sans maquette | Choix du porteur du projet |

## 2026-12-10 — Statuts des contacts (NS-406)

Choix du porteur du projet : grande banque de contenus relus (CSV puis page admin avant le lancement), IA en brouillon seulement, un statut par contact, par jour et par niveau, les 23 contacts publient. Détail : `docs/superpowers/specs/2026-12-10-NS-406-statuts-design.md`.

## 2026-12-11 — Statuts : mots courants écartés (NS-406)

Les 100 mots les plus fréquents de `mots.csv` ne sont jamais publiés en statut (trop basiques). Le seed ne les ajoute pas et archive ceux déjà en base (source « seed » encore validée). Choix du porteur du projet.

## 2026-12-12 — Accès administrateur (NS-406)

Choix du porteur du projet : un rôle en base (`USER` ou `ADMIN`) sur le compte, plutôt qu'une liste d'e-mails en variable. Une commande promeut un compte. La PR « admin » se coupe en deux : le rôle et la garde d'accès d'abord, la page admin ensuite.

Pour promouvoir un compte : `pnpm --filter @newstart/api admin:role <e-mail ou numéro> [admin|user]`, avec `DATABASE_URL` pointant vers la base voulue. Les routes réservées s'écrivent `@UseGuards(AccessGuard, AdminGuard)` et répondent 403 `FORBIDDEN` aux autres comptes.

### 2026-12-12 : génération IA des statuts (NS-406, PR11)

Choix du porteur du projet : un bouton dans l'admin (thème, niveau, nombre, 20 au plus par clic), avec l'IA gratuite déjà branchée (Groq, secours Gemini). Chaque brouillon passe par un second contrôle IA (anglais, niveau) avant d'être enregistré. Tout reste en brouillon jusqu'à la validation par l'équipe ; les doublons de la banque sont écartés. Pas de tâche planifiée avant le lancement.

### 2026-12-12 : identité des contacts et professeurs (NS-407, NS-408)

Choix du porteur du projet :

- Noms : titre anglais quand le métier en a un (Coach, Chef, Dr., Guide) suivi d'un prénom court ; les amis et collègues gardent un prénom seul. Les slugs déjà en base ne changent jamais. Jade, Sam, Leo et Mrs. Carter gardent leur nom (série).
- Spécialité visible : icône Lucide par thème, rôle affiché dans l'en-tête de conversation, petit badge dans Explorer. Pas d'emojis.
- Professeurs : nouveau thème « Cours d'anglais » (grammaire, vocabulaire, conjugaison, nombres et heure, prononciation), puis, à sa demande, lecture, rédaction, orthographe, examens et exposés. D'autres matières académiques pourront s'ajouter.
- Langue des explications : en A2 et B1, la règle en français et les exemples en anglais ; à partir de B2, tout en anglais simple.

## 2026-12-12 : compte officiel et contacts populaires

- Compte officiel « New Start » : fil virtuel construit à partir des annonces, épinglé en tête des discussions, avec compteur de non-lus, en lecture seule. Chaque annonce va dans le fil et dans les statuts. Pas de badge « IA ».
- Statuts : seulement ceux des contacts ajoutés (NS-406).
- Contacts : 8 en Sport, Tech, Cinéma et musique, Jeux vidéo et Cuisine, plus quatre nouveaux thèmes (Animaux, Argent, Voitures, Famille). Les autres thèmes restent à 5.

## 2026-12-13 : limites d'usage (NS-208)

- Les limites du jour restent comptées en base. Pas de Redis, ni de `UsageCounter`, ni d'événement `quota.update` : à reprendre si le trafic le demande.

## 2026-12-13 : écran Bienvenue (NS-412)

- Exemple A retenu : la maquette du porteur sur un seul écran. Le panneau du personnage et du titre reste noir dans les deux thèmes, pour garder le vert fluo lisible.
- Pas de sélecteur de langue tant que l’application n’existe qu’en français.
- Sur ordinateur (1024 px et plus), deux colonnes sur fond noir dans les deux thèmes : texte à gauche, personnage à droite.

## 2026-12-13 : écrans d’inscription et de connexion (NS-413)

- Exemple A retenu : le personnage pose la question dans une bulle. Sur ordinateur, il est aussi affiché à gauche, sur fond noir.
- Une seule pose du personnage pour l’instant. Le test de niveau reste mené par Jade.

## 2026-12-16 — Arrivée de l'administrateur (NS-714)

Choix du porteur du projet : un compte administrateur arrive directement sur `/admin`, à la connexion comme à l'ouverture de l'appli, et garde un bouton « Voir l'application ». Deux comptes restent conseillés (un pour gérer, un pour utiliser l'appli).

## 2026-12-17 : nuit en autonomie sur la console d'administration

- Le porteur autorise, pour la console, les commits, les envois, les PR et les fusions quand la CI est verte, sans le consulter. Restent exclus : pousser sur `main` sans PR, dépenser, créer un compte, poser un secret.

## 2026-12-17 : une appli plus vivante (NS-800)

Choix du porteur du projet, sur les recommandations du plan `docs/plan-animations.md` :
- Direction B (studio 3D doux, personnages en SVG animés), avec le style C (cinéma de nuit) pour le plein écran de la série. Pas de vraie 3D (Three.js) : trop lourde, contraire à la décision du 28/11.
- Dans la série, « toi » est joué par le personnage de l'accueil. L'avatar créé par l'élève viendra plus tard.
- Les réactions des personnages dans les jeux sont en anglais.
- Série de jours : 2 jours de repos par semaine, sans culpabilité.
- Le personnage s'appelle Kiki (choix du porteur, 17/12).
- Tout est codé (SVG, CSS, Motion), sans vidéo ni image lourde. Rien de payant. Les paiements restent hors périmètre.
- Les voix de la série ne changent pas avant d'avoir écouté 3 répliques Kokoro.
- Le dossier `design/` (maquettes HTML et prototypes) est exclu de l'analyse SonarQube : ce n'est pas du code livré. `apps/` et `packages/` restent analysés (choix du porteur, 17/12).

## 2026-12-18 : bouche de Kiki (NS-805)

- Choix du porteur : la bouche suit les sons de chaque mot, répartis dans sa durée relevée par Groq. Les sons viennent du dictionnaire CMU (`cmu-pronouncing-dictionary`, gratuit, dépendance de développement de `packages/ai`, absente de l'appli). Écarté : le volume de la voix, ou les lettres seules.

## 2026-12-18 : écran « Aujourd'hui » (NS-809)

Choix du porteur du projet : l'onglet « Aujourd'hui » remplace « Progrès » dans la barre du bas et contient aussi les progrès.

## 2026-12-19 : texte du rappel (NS-809)

Choix du porteur du projet : titre « Kiki te fait signe » et trois messages qui tournent selon le jour, sans reproche ni série à sauver. Écarté : un message unique, ou un texte différent après plusieurs jours d'absence.

## 2026-12-25 : photos et mineurs (NS-081)

Choix du porteur du projet : pas de lecture des photos avant la majorité, ni si l'âge est inconnu ; la photo part quand même. Écartés : accord d'un parent, décider plus tard.
