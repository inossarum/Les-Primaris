# Primaris · Fréquence d’équipage

## Inclus dans le candidat

- **Salon Général** : fil distinct des publications de la communauté ; réponses visibles par les membres actifs, lecture des 50 dernières entrées, actualisation à 20 secondes en onglet visible, retrait par l’auteur ou l’équipe de modération. Limite de 12 envois par minute et par membre, même après retrait.
- **Messages privés** : boîte existante présentée par conversation, identifiants RP opaques, indication et marquage des non-lus ; accès applicatif aux deux interlocuteurs seulement, sans chiffrement de bout en bout. L’affichage regroupe les 50 dernières entrées de la boîte. Aucun push, email, stockage du brouillon de discussion dans le navigateur ou envoi automatique.
- **Parcours visiteur** : trois briefs interactifs à l’accueil, reprise locale dans sept rubriques et candidature sur la fiche officielle RSI EMGP. Les espaces membre et administration conservent leurs accès et formulaires ; la candidature sur invitation reste distincte.

## Qualification

`node --test communication.test.mjs lounge.test.mjs` : 15 contrôles. Chromium avec les modules de la branche et le vrai gestionnaire HTTP, JWT de test signés et SQLite compatible avec le contrat D1 : salon A/B, retrait par administrateur, aller-retour privé A/B, non-lus, refus visiteur/candidat/suspendu, administrateur tiers exclu des MP, mauvaise audience et écriture hors origine refusées. Tests de parcours à 320, 390 et 1440 px. Aucun compte de membre ni contenu réel utilisé.

## Activation séparée du rendu

La préversion privée Cloudflare ne possède pas de base D1 configurée. Elle présente l’interface sans envoyer de message réel. Aucun changement de production, de configuration Access ou de politique micro n’a été effectué. Avant activation pour des membres : appliquer `server/migrations/0090_lounge_chat.sql` dans une base de recette isolée, qualifier le domaine et l’audience Access de cette recette, puis vérifier deux comptes d’essai, révocation, rétention et retrait. Après accord, déployer sur l’origine de production admise, en conservant l’API inactive si les contrôles ne passent pas. La migration est additive, sans modification des messages existants.

## Vocal

Aucun micro demandé, aucun audio capturé ou stocké. Le site interdit actuellement le microphone via sa politique navigateur. Pour un vocal intégré : rejoindre explicitement, micro coupé par défaut avec indication visible des participants et bouton quitter, accès membre vérifié à la signalisation, relais TURN pour les réseaux incompatibles avec les connexions directes, tests sur iOS et PC et règles de rétention avant ouverture. Pas de service ajouté.
