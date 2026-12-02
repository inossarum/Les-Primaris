# Les Primaris (V1)

Prototype interactif indépendant du React/Firebase historique, dans une branche isolée. Nouvelle direction graphique originale : interface de commandement spatial, palette nuit/acier/cyan/or. Aucun asset ancien, aucun logo RSI repris. Inspiration fonctionnelle : hub d'organisation RSI et encyclopédie Galactapedia, pas de copie d'interface.

## Exécution

- Depuis primaris-next : `node --test model.test.mjs` (Node 20+).
- Aperçu local : `python -m http.server 8080 --directory public`, puis http://localhost:8080.
- Cloudflare Workers Static Assets : `npx wrangler deploy --config wrangler.jsonc` **seulement après vérification de l'autorisation de publication**. Aucun Worker JS, D1, R2 ou service facturable. Le dossier public est l'unique sortie à publier. Cloudflare Pages peut aussi servir ce dossier sans build.

## Modules

Onze routes, filtres, fiches, sélection de vaisseaux et suivi de missions en local. Les données sont fictives. Pas d'authentification, de paiement, de modification serveur ni de droits administratifs réels. Pas de dépendance externe à l'exécution, pas de télémétrie. Les règles de sécurité Firebase ne sont pas présumées valides. L'API FleetYards et les données de l'ancien site ne sont pas interrogées.

## Roadmap stable PRIMARIS-NEXT-20261201

1. S1 inventaire Git et conservation historique — PASS, base ff33df53b44324dcbf3d20453fda7078c00e0151.
2. S2 design original et navigation — candidat source.
3. S3 catalogue/missions/hangar de démonstration — candidat source ; 16 contrôles de logique exécutés dans l'hôte avant création de l'arbre.
4. S4 tests navigateur desktop/mobile, accessibilité et sécurité — PENDING.
5. S5 publication Cloudflare statique isolée et vérification HTTP — PENDING.
6. S6 authentification réelle, rôles, règles de données et audit de l'existant — PENDING.
7. S7 migration progressive des données, fonctions civiles/militaires, équipages, grades, promotions, marketplace et réseau social — PENDING.
8. S8 E2E complet, sauvegarde/rollback et validation propriétaire — PENDING.

Décisions : V1 sans dépendances de runtime et sans migration destructive ; stockage local de démonstration ; modules métier détaillés ultérieurement avec backend sécurisé. Aucun changement de branche historique ou d'infrastructure Synestra. FREE_ONLY. Aucune GitHub Actions.

Sources : https://robertsspaceindustries.com/en/community/orgs ; https://developers.cloudflare.com/workers/static-assets/binding/ ; https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/.

## S2 — accueil public R2 (2026-12-01)
Accueil éditorial indépendant du tableau de bord, identité Les Primaris, récit historique adapté de src/pages/Home.js au commit ff33df53b44324dcbf3d20453fda7078c00e0151, illustrations SVG originales (frontier/colony/fleet), CSS isolée, liens vers les modules existants. Aucun asset externe ni donnée réelle. Pages de carrières partagées ; liens de secteur préfiltrés. 9 assertions de contenu exécutées avant/après, 16 régressions modèle exécutées, liens internes vérifiés. Test reproductible : node --test model.test.mjs home.test.mjs. Déploiement Cloudflare Pages du commit b4479f4729ead306b07915b8ce70f77c1b259091 réussi : b4e37829-d98d-4eef-925e-43a74361760c. Domaine https://les-primaris-preview.pages.dev/ ; Cloudflare Access actif (redirection login vérifiée par Bridge). Validation visuelle réelle et lecture authentifiée à poursuivre.

## S5 — publication et sources API
Le projet Pages les-primaris-preview est lié à la branche de refonte et publie exclusivement primaris-next/public, sans Functions. Documentation des API : [API-SOURCES.md](API-SOURCES.md). 31 contrôles source/logiciels exécutés dans l'hôte (15 accueil et 16 modèle), dont 5 nouveaux tests de préfiltrage. Aucun raccordement réel aux API ni changement d'authentification.

## S2 — identité officielle R4
Phénix et Exercitus issus de HomeBtn.js historique ; 17 emblèmes départementaux + variante multidépartement conservés à l'identique. Provenance : [BRAND-ASSETS.json](BRAND-ASSETS.json). Les logos sont affichés dans l'en-tête, le favicon, les branches de l'accueil, le pied de page et les cartes organisation/carrières. Aucun changement de source API.

## S7 — catalogue historique
116 métiers civils, 10 catégories, huit divisions militaires et 23 grades repris. Les anciens placeholders de carrière militaire ne sont pas publiés. 48 icônes réutilisées par SHA. Source : CAREERS-PROVENANCE.json. Test : node --test model.test.mjs home.test.mjs careers.test.mjs. Contrôles dans hôte : 47, navigateur restant.

## S7 — catalogue et flottes R6
251 modèles FleetYards, fiche Carrack corroborée Wiki avec écarts indiqués. 18 flottes historiques, affectations locales validées, conservation des six identifiants de démo. Source : FLEET-PROVENANCE.json. Sans nouveau service ni connexion réelle. Contrôles dans hôte : 58. Tests Node : node --test model.test.mjs home.test.mjs careers.test.mjs fleet.test.mjs. Synchronisation automatique et équipages partagés à qualifier.

## R7 — catalogue illustré
251/251 modèles reliés à une vignette FleetYards. Images externes, CSP limitée aux trois hôtes, attribution, lazy loading et repli explicite. Carrack HTTP 200 WebP (18344 octets). Aucun service payant ni copie d'images. Tests hôte : 66 contrôles avant commit, 8 contrôles média répétés. Navigateur authentifié non attesté. Voir SHIP-MEDIA-PROVENANCE.json.

## R8 — atlas galactique
90 systèmes Wiki, projection XY interactive, 66 objets détaillés de Stanton/Pyro/Nyx (sur 877 annoncés), 19 chapitres historiques illustrés. Schémas non officiels, lore distinct du canon et de la disponibilité en jeu. Tests : node --test atlas.test.mjs ; 12 contrôles hôte avant commit, suite complète à relire. Voir ATLAS-PROVENANCE.json.

## R9 — atlas complet et ressources UEX
877 objets sur 90 systèmes, 205 ressources UEX et 52 archives de commerces originales. Prix indicatifs, aucun achat, aucune connexion payante. Les images des astres demeurent schématiques. R9 : 11 contrôles hôte ciblés. Voir ATLAS-R9-PROVENANCE.json.

## R10 — préparation commerciale
114 terminaux visibles et disponibles selon UEX, 191/191 relevés retenus sur six marchandises. Calcul de fret/capital/frais/gain, comparaison de prix par terminal à version identique, sélection hangar, simulation manuelle raffinage. Aucun stock ni trajet garanti. 13 contrôles ciblés dans hôte, suite à relire. Tests node --test *.test.mjs. Voir TRADE-PROVENANCE.json.

## R11 — dossier personnel
Brouillon RP local, département souhaité, sauvegarde JSON versionnée et restauration validée. Les grades et permissions réels ne sont pas actifs. Le contrat serveur et la migration candidate sont hors public ; voir MEMBER-ARCHITECTURE.md. 22 contrôles ciblés dans l'hôte. Aucun D1 provisionné ni Functions activées.

## R12 — service membre candidat
API métier /me et /hangar, révision optimiste, séparation des sujets, tests SQLite natifs. Non déployé, sans nouvelle ressource Cloudflare. Tests `node --test *.test.mjs` avec Node 22+.

## R14 — API pilote authentifiée
`npm ci --ignore-scripts --no-audit --no-fund && npm test`. Application Access /api/* propriétaire seul, JOSE 6.2.19 verrouillé, serveur candidat et routes limitées. Les données locales ne sont pas automatiquement transférées. Voir AUTH-QUALIFICATION.json.
