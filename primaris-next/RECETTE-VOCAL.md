# Primaris · Recette du vocal, non activé

**État : préparé sur papier, hors service.** Aucun projet RealtimeKit, jeton, route audio, droit micro ni service facturable n’est créé à ce stade. Ne pas assouplir la politique micro du site.

## Ordre

1. **Texte d’abord.** Qualifier le salon Général, les MP et leur historique sur une préversion séparée et une base D1 isolée. Avec deux comptes de test autorisés et un compte tiers, vérifier émission/réception, actualisation, historique et retrait. Tiers, candidat et membre suspendu : pas d’accès aux MP d’autrui. Vérifier la déconnexion et le refus après révocation. Pas de messages réels dans cette recette.
2. **Attendre une décision d’ouverture du pilote vocal.** Ne provisionner qu’après cette décision, pour un salon de recette privé, pas pour l’ensemble de la corporation.
3. **Après décision seulement.** Cloudflare Pages garde le site ; l’API Primaris valide le compte et son statut actif avant chaque autorisation de rejoindre. Elle obtient un jeton RealtimeKit dédié au salon, côté serveur, sans exposer de clé d’API. Le navigateur reçoit et envoie l’audio via le service géré Cloudflare RealtimeKit.
4. **Pilote.** Un seul salon, profil RealtimeKit audio seul, micro coupé à l’entrée, entrée volontaire, liste des membres, bouton Quitter. Ni caméra, ni capture d’écran, ni enregistrement, ni export, ni transcription. L’autorisation micro reste limitée à l’origine du pilote ; l’utilisateur garde le choix de la donner. Vérifier Safari iPhone et navigateur PC, casque, reconnexion, fermeture, refus micro, retrait d’un membre en session et arrêt de tous les appels.
5. **Arrêt sûr.** Interdire toute nouvelle entrée et terminer la session en cours via le fournisseur ; retirer la permission micro de la préversion si le pilote est fermé. Ne pas déclarer la limite de durée garantie tant que la terminaison forcée et la révocation d’un jeton n’ont pas été vérifiées sur les vrais clients.

## Budget indicatif, à revérifier avant décision

Le tarif audio seul publié est de 10 000 minutes-participants incluses par mois sur le compte, puis 0,0005 USD par minute-participant. Un membre silencieux connecté consomme aussi des minutes. Avant activation, vérifier l’usage déjà engagé sur le compte. Pour une première recette : maximum 8 personnes, séances de 90 minutes, 8 séances au plus par mois, soit 5 760 minutes-participants si chaque séance est pleine. Bloquer les nouvelles séances dès que le solde ne permet plus une séance entière ; arrêter les sessions au temps prévu. La valeur de 5 760 est un plafond de conception, pas un garde-fou actuellement déployé.

- [Architecture RealtimeKit](https://developers.cloudflare.com/realtime/realtimekit/)
- [Tarifs](https://developers.cloudflare.com/realtime/realtimekit/platform/pricing/)
- [Règles de facturation](https://developers.cloudflare.com/realtime/realtimekit/faq/)
