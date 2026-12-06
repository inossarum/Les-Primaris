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

## Référence restaurée : navigation du site d’origine

La référence est le code React importé d’Inos (`src/components/Navbar/NavBar.js`, `HomeBtn.js`, `CareerBtn.js`, `BulletinBoardBtn.js`, `src/pages/MilitaryMenu.js`, analyse au commit `ff33df53b44324dcbf3d20453fda7078c00e0151`). Le menu à neuf onglets décrit ci-dessus est remplacé par sa logique : **choix Civil ou Exercitus**, puis navigation propre à la branche. L’accueil civil et l’accueil de l’Exercitus sont distincts. Le Civil ouvre les Départements civils, l’Exercitus ouvre le Menu militaire ; Accueil, Encyclopédie, Contact et Compte restent accessibles. Les deux tableaux d’affichage retrouvent des entrées séparées dans l’espace membre. Le menu militaire réintroduit sa structure : départements, grades, brevets, tenues et suivi, avec distinction explicite entre rubriques disponibles et rubriques historiques non raccordées.

Les liens compatibles sont mappés selon une liste explicite ; l’ancien backend Firebase n’est pas chargé, les droits et données Cloudflare restent tels quels. Les pages historiques Battlefield et Diablo IV ne sont pas présentées comme rétablies. Les brevets et tenues historiques ne sont pas réactivés ; aucun galon n’a été redessiné. Les fonctionnalités nouvelles, dont Briefing et le brouillon de candidature, restent des pages accessibles sans encombrer le menu principal. Production, messagerie et vocal inchangés.

HPSYN Freshness 63a418f5-1432-4ed3-ad80-2914f35b6b36, technique PASS ; skills Synestra UX, responsive et E2E consultées. Tests Node 5/5 et Chromium à 320, 390 et 1440 px : navigation Civil/Exercitus, sous-pages, séparation des accès et interprétation locale de l’ancienne URL.

### Tableaux distincts Civil / Exercitus

Chaque tableau présente les exemples explicitement fictifs de sa branche et mène au registre membre correspondant. Les lectures serveur filtrent le secteur **avant** la limite des 100 résultats : une branche très active ne masque plus les opérations de l’autre. Les inscriptions, l’historique personnel et les permissions du serveur sont inchangés. Le filtre est un choix de navigation, pas une barrière d’autorisation par faction. L’administrateur qui crée une opération depuis une vue de branche utilise son secteur ; la vue générale conserve le choix des deux. Aucun exemple n’est publié dans le registre.

Tests D1 locaux : plus de 100 opérations Exercitus fictives, opération civile encore visible dans sa branche, accès visiteur/candidat/suspendu refusé et inscription dans la bonne vue. Chromium à 320/390/1440 px, clavier et affichage des bonnes données. HPSYN Freshness 9a7bcfeb-05c1-4054-bf4b-bd8368845491 ; skills Synestra UX, HTML sémantique et E2E consultées. Aucune modification du site d’origine, de la production ou du vocal.

### Reprise parallèle : continuité de la branche et qualité du briefing

Les liens internes partagés de l’Encyclopédie, de la flotte, du contact et de l’espace membre conservent le contexte de navigation Exercitus. Aucun lien explicitement civil, externe ou administratif n’est réécrit. Ce contexte ne décide jamais de l’accès. Le brouillon d’équipage indique combien de champs sont renseignés et lesquels manquent, sans répéter les indicatifs dans le statut vocal du navigateur. Les exemples et brouillons restent séparés des opérations réelles. 9 tests Node ; Chromium 320/390/1440 px : Exercitus → Stanton → Compte, mise à jour et discrétion du briefing.

Les tests combinés `PRIMARIS_QA_TOOLS=/chemin/de/recette node tests/comm-link-http-d1.mjs` utilisent une base éphémère, trois identités synthétiques et le vrai gestionnaire HTTP. Aller-retour privé, isolation d’un tiers, effacement, salon, mauvaise audience et refus après suspension validés. Ce test n’ouvre pas la recette distante : le déploiement privé n’a pas de D1 isolée ni d’audience Access de recette et l’adaptateur impose l’origine canonique. Aucune base de production consultée, aucune permission modifiée ni vocal activé. Freshness confirmée par les trois branches de travail : navigation 8e555630-56bf-4bc8-bb4b-fb909e316308, briefing a213717b-8c7b-4d26-ae05-e9cf58f24b9d, Access/D1 bec24cea-324f-4dfd-8f0a-c48623ec3fd3 ; état global non établi.
