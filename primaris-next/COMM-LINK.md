# Primaris · Fréquence d’équipage

## Inclus dans le candidat

- **Salon Général** : fil distinct des publications de la communauté ; réponses visibles par les membres actifs, lecture des 50 dernières entrées, actualisation à 20 secondes en onglet visible, retrait par l’auteur ou l’équipe de modération. Limite de 12 envois par minute et par membre, même après retrait.
- **Messages privés** : boîte existante présentée par conversation, identifiants RP opaques, indication et marquage des non-lus ; accès applicatif aux deux interlocuteurs seulement, sans chiffrement de bout en bout. La boîte liste les 50 dernières entrées ; chaque conversation active peut afficher ses propres pages de 30 messages, même quand d’autres conversations occupent la boîte. Aucun push, email, stockage du brouillon de discussion dans le navigateur ou envoi automatique.
- **Parcours visiteur** : trois briefs interactifs à l’accueil, reprise locale dans sept rubriques et candidature sur la fiche officielle RSI EMGP. Les espaces membre et administration conservent leurs accès et formulaires ; la candidature sur invitation reste distincte.

## Qualification

`node --test communication.test.mjs lounge.test.mjs` : 17 contrôles, dont la pagination d’une conversation masquée par les messages d’un tiers et le rejet d’un curseur qui ne lui appartient pas. Chromium avec les modules de la branche et le vrai gestionnaire HTTP, JWT de test signés et SQLite compatible avec le contrat D1 : salon A/B, retrait par administrateur, aller-retour privé A/B, non-lus, refus visiteur/candidat/suspendu, administrateur tiers exclu des MP, mauvaise audience et écriture hors origine refusées. Tests de parcours à 320, 390 et 1440 px. Aucun compte de membre ni contenu réel utilisé.

## Activation séparée du rendu

La préversion privée Cloudflare ne possède pas de base D1 configurée. Elle présente l’interface sans envoyer de message réel. Aucun changement de production, de configuration Access ou de politique micro n’a été effectué. Avant activation pour des membres : appliquer `server/migrations/0090_lounge_chat.sql` et `server/migrations/0091_private_message_removal.sql` dans une base de recette isolée, qualifier le domaine et l’audience Access de cette recette, puis vérifier deux comptes d’essai, révocation, rétention et retrait. Après accord, déployer sur l’origine de production admise, en conservant l’API inactive si les contrôles ne passent pas. La migration est additive, sans modification des messages existants.

## Vocal

Aucun micro demandé, aucun audio capturé ou stocké. Le site interdit actuellement le microphone via sa politique navigateur. Pour un vocal intégré : rejoindre explicitement, micro coupé par défaut avec indication visible des participants et bouton quitter, accès membre vérifié à la signalisation, relais TURN pour les réseaux incompatibles avec les connexions directes, tests sur iOS et PC et règles de rétention avant ouverture. Pas de service ajouté.

La [recette détaillée du vocal](RECETTE-VOCAL.md) est préparée mais ne crée ni route ni service ; priorité à la validation du texte. HPSYN Freshness c3169dbb-d47a-4eff-8fe8-ec14985a66e7 : technique PASS, état global UNKNOWN. Skills failure-first, e2e-testing et semantic-web-implementation appliquées.

Historique des MP : Chromium à 390 et 1440 px, vrai gestionnaire HTTP/jetons de recette, conversation de 35 messages occultée dans la boîte par un autre fil, passage au fil suivant et marquage de l’ancien message. Aucune base ni session de production utilisée.

## Effacement volontaire des MP

Après confirmation, « Effacer pour tous » retire uniquement un MP dont le membre actif est l’expéditeur. Ni le destinataire ni un administrateur tiers ne peuvent l’effacer. Le texte en base active est remplacé par un marqueur vide ; chronologie minimale et quota restent intacts. Le message et son non-lu disparaissent des deux côtés à l’actualisation, y compris si un ancien historique était ouvert. Les copies déjà faites et les sauvegardes antérieures ne sont pas effacées par cette action. Le retrait des messages du salon Général par leur auteur ou la modération est inchangé.

18 contrôles Node, dont refus de suppression non autorisée, effacement du texte stocké et suppression du compteur. Chromium local avec deux comptes de test : annulation puis confirmation, disparition des deux côtés au rafraîchissement. HPSYN Freshness df3bc954-841c-4d4c-88b1-b733a1112281. Vocal non activé ; aucune migration Cloudflare ni suppression de vrais messages.

## Non-lus et recette sur le moteur D1

La liste affiche maintenant les non-lus par interlocuteur, même si d’autres fils occupent les 50 dernières entrées. « Marquer la conversation comme lue » ne touche qu’aux messages reçus dans ce fil, jusqu’au dernier message de la conversation connu à sa lecture. Un message reçu entre l’ouverture et le clic reste non lu, même dans la même seconde ; les autres conversations ne sont pas modifiées. Aucun changement de schéma pour cette amélioration.

La commande `node --test communication.test.mjs lounge.test.mjs` valide 19 contrôles. En complément, `tests/comm-link-d1.mjs` applique les neuf migrations dans une instance éphémère Miniflare/workerd puis exerce le service réel : salon Général, MP entre comptes fictifs, effacement, non-lus, refus d’un accès tiers et vérification de l’origine. Installer `miniflare@4.20260730.0` dans un dossier de recette séparé puis lancer `PRIMARIS_QA_TOOLS=/chemin/de/recette node tests/comm-link-d1.mjs`. Ni jeton Cloudflare ni base distante ne sont nécessaires. Ce test local ne remplace pas la qualification du déploiement Cloudflare Access avec deux comptes de recette.

HPSYN Freshness 98a0c7a0-868c-4929-9c1a-aba3f6077d56, contrôle technique PASS, état global UNKNOWN. Préversion non liée à la base de production, aucun changement de permissions ni activation du vocal.
