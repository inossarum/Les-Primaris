# Les Primaris : un site, trois espaces, des modules séparés

## Ce que voit le joueur

| Espace | Ce qu’on y fait | Ce qui n’y entre pas |
|---|---|---|
| **Vitrine** | Découvrir la corporation, choisir un rôle, voir les vaisseaux et les métiers, essayer un brief fictif, préparer localement sa candidature RSI | Pas de salon réel, de boîte de MP, d’inscription à une vraie opération ni de données de membre. |
| **Équipage** | Hall d’accès, dossier RP, hangar, opérations et académie, communications | Les fonctions réelles sont derrière les règles de compte existantes ; les brouillons locaux restent identifiés. |
| **Administration** | Accorder et retirer les rôles, gérer les invitations et les fonctions de modération prévues | Aucun droit accordé par l’affichage du menu. Un rôle de modération ne donne pas accès aux MP d’autrui. |

`#/communaute` et `#/missions` restent des portes publiques de découverte. Les vrais outils sont dans `#/canaux-membres` et `#/operations-membres`, accessibles depuis `#/equipage`. Ici « public » décrit la fonction de la rubrique : la préversion Cloudflare entière reste protégée.

## Organisation du code

- **Coquille commune** : en-tête, navigation, assistant et montage d’une route. La carte des zones est dans `public/site-zones.mjs`, séparée de la logique de rendu.
- **Vitrine** : modules recrutement, fiches, atlas, flottes et brief local. Une visite de la vitrine ne charge pas les clients JS des opérations membres, de l’académie ou de la messagerie.
- **Équipage** : `public/member-surfaces.mjs` est le point d’entrée pour les modules chargés à la demande : opérations, académie, fil communautaire et MP. Le dossier et le hangar conservent leurs modules.
- **Administration** : route distincte et chargement de son client seulement sur demande. Les services existants vérifient les rôles et les permissions, indépendamment de la navigation.
- **Serveur et données** : conserver le même domaine et la même passerelle d’identité. Les API restent séparées par métier : recrutement, membres, opérations, équipage, académie, communications. D1 reste accessible seulement au serveur. Pas de changement d’accès ni de nouveau service dans cette étape. Des sous-domaines ou services séparés ne sont à envisager que s’ils résolvent un besoin démontré d’isolement ou de charge.

## Découpage suivant

1. Extraire les écrans de la vitrine encore directement rendus dans `app.mjs`, par domaine (recrutement, flotte, atlas), avec tests de contrat des routes.
2. Séparer chaque module métier en rendu, client API et validation de données. Le code de la vitrine ne doit pas importer un service membre ou admin.
3. Compléter la qualification Access/D1 sur une recette isolée. Autorisations serveur, confidentialité des MP, charge et reprise après effacement sont des critères de mise en service, pas des choix de menu. Le vocal reste coupé.

Objectif : un déploiement, une identité visuelle et une seule connexion, mais des sous-parties testables et chargeables indépendamment.

## Navigation du site

Neuf onglets de navigation au-dessus du contenu sur mobile et ordinateur : Accueil, La corpo, Carrières, Flotte, Briefing, Opérations, Communauté, Rejoindre, Équipage. L’accueil garde seulement la présentation et les actions principales. La fenêtre orbitale appartient à Flotte, les scénarios et le brouillon à Briefing, l’histoire à La corpo et les consignes de candidature à Rejoindre. Les anciennes URL `#/accueil?sortie=…` continuent d’ouvrir le bon Briefing ; les liens nouvellement copiés utilisent `#/briefing?sortie=…`. Les rubriques ont de vraies ancres avec l’état courant, sans masquer les onglets sous un menu au format mobile. Aucune permission ni donnée de membre n’est déplacée côté serveur.

HPSYN Freshness 0c2615b3-1417-44fb-b80c-211672c52ff4 ; skills Synestra UX, responsive et tests de bout en bout. Chromium 320/390/1440 px : neuf onglets visibles, clavier, absence de débordement, transfert Flotte → Briefing et ancien lien conservé.
