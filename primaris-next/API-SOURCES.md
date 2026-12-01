# Sources de données Star Citizen — Les Primaris
Date : 2026-12-01. FREE_ONLY ; aucune clé créée, aucune API intégrée au runtime public.

| Source | Périmètre | Contrat observé | Décision |
|---|---|---|---|
| Star Citizen Wiki API | Véhicules, items, lieux, missions, commodities, Comm-Links, Galactapedia | GET https://api.star-citizen.wiki/api/vehicles/carrack → HTTP 200 JSON, data.name=Carrack ; OpenAPI, recherche limitée à 60/min/IP | P1, référentiel technique ; crédit requis, usage non commercial |
| FleetYards | Catalogue de vaisseaux, comparaison, hangars et flottes | GET https://api.fleetyards.net/v1/models/?perPage=1 → HTTP 200 JSON ; enveloppe items/meta, ne pas supposer ancien tableau | P1, adapter intégration historique ; conditions/quota à vérifier |
| UEX 2.0 | Prix en jeu, marchandises, minage, terminaux, équipements | https://uexcorp.space/api/documentation/ : https://api.uexcorp.uk/2.0/ ; Bearer token, quota documenté 120/min ; données communautaires | P1, adaptateur serveur lecture seule ; accès gratuit et token à confirmer ; aucun POST/DELETE |
| Unofficial Star Citizen API v2 | Profils RSI publics, organisations, roadmap, starmap | https://starcitizen-api.com/docs/introduction ; clé x-api-key, cache et quota refresh, service communautaire gratuit | P2, vérifier consentement/conditions et SID Primaris ; jamais d'auth RSI via ce service |
| RSI Status | État du jeu | https://status.robertsspaceindustries.com/ → HTTP 200 HTML ; API machine non confirmée | P2, lien officiel d'abord |
| Galactapedia / Comm-Link | Lore et actualités officielles | https://robertsspaceindustries.com/galactapedia/ ; https://robertsspaceindustries.com/en/comm-link | P2, liens officiels / données normalisées Wiki, attribution |
| Erkul | Configurations vaisseaux | https://erkul.games/ ; API publique stable non qualifiée | P3, lien externe seulement |

## Architecture
- Catalogue public via adaptateurs bornés et cache partagé ; aucune clé en navigateur, pas de proxy URL arbitraire. Normaliser identifiants, provenance, date, version du jeu et unités ; séparer prix aUEC et prix réels. Distinguer données de jeu, déclarations communautaires et données internes Primaris.
- Comptes/hangars/équipages/annonces internes uniquement dans un backend autorisé. Ne jamais collecter mot de passe, cookies de session ou jetons RSI. Les services tiers ne constituent pas une preuve d'identité ni un système de permissions.
- Tests : format JSON/pagination, champs absents, timeout/429/5xx, cache périmé, quotas, attribution/licences ; aucun appel API live en boucle au chargement de l'accueil.
- Pas de service payant ni d'upgrade sans accord.

## Evidence
Bridge Officiel : requête 820f3322-5491-4f9b-8c80-a860b49f6d6b, PID 8120, exit 0 ; vérification HTTP réelle Wiki et FleetYards. Requête 0689ff3d-0921-45c6-b5a0-93d185e16bea, PID 23900, exit 0, RSI Status HTTP 200.
Références : https://api.star-citizen.wiki/developers ; https://github.com/fleetyards/fleetyards ; https://uexcorp.space/api/documentation/ ; https://www.starcitizen-api.com/docs/concepts/rate-limits ; FAQ RSI (absence d'API publique de jeu) https://support.robertsspaceindustries.com/hc/en-us/articles/115013196127-Fandom-FAQ-Videos-writing-and-more .

## Qualification catalogue R6
Instantané FleetYards : 2026-12-01T22:07:43.9523631Z, 3 pages, 251/251 slugs uniques, GET public non authentifié via Bridge (PID 4056, exit 0, lecture 9f5df6ee-e341-4e7f-9689-1a5ed8149a50). Champs factuels minimaux : nom, fabricant, classification, rôle, équipage, fret, longueur, disponibilité. Pas de reproduction des descriptions ou images FleetYards ; attribution et lien. Wiki Carrack 4.10.3-LIVE.13165946 : 456 SCU, équipage 6–12, version et source explicites. Documentation : https://api.star-citizen.wiki/developers (crédit, non commercial). Aucun appel fournisseur depuis le navigateur, aucun compte lié, pas de clés. Quotas/licences des données FleetYards à confirmer avant synchronisation automatique. Les autres API restent conservées.

### R7 — visuels FleetYards
Affichage des URLs de vignette du catalogue par slug (aucun fichier image FleetYards copié). Attribution et mention fansite non officiel. Domaine de redirection storage.fltyrd.net vérifié sur Carrack ; chargement différé, pas de referrer et fallback explicite. Conditions fournisseur à confirmer avant réutilisation commerciale ou redistribution. Preuves : SHIP-MEDIA-PROVENANCE.json.

### R8 — atlas
L'ancien endpoint FleetYards starsystems ne répond plus en JSON. Star Citizen Wiki API `/api/starsystems?page%5Bsize%5D=100` et `/api/starsystems/{code}?include=celestialObjects` vérifiés par Bridge. 90 systèmes, 66 objets sur trois systèmes ; 877 objets annoncés par `/api/celestial-objects`. Aucun appel API à la visite. Attribution Wiki ; pas de garantie de jouabilité. Preuves ATLAS-PROVENANCE.json.

### R9 — données complètes Wiki et UEX
Wiki : 9 pages via page[size]=100 et page[number], 877 objets uniques associés aux systèmes par ID. UEX : GET https://api.uexcorp.uk/2.0/commodities (public, 205 visibles au 01/12/2026), documentation https://uexcorp.space/api/documentation/id/get_commodities/. Prix moyens par SCU, zéro non renseigné, disponibilité selon fournisseur. Aucun token ni synchronisation live. Visuels historiques commerces restaurés par SHA; aucune correspondance inventée avec des terminaux actifs.

### R10 — UEX terminaux et prix
GET /terminals et /commodities_prices?id_commodity=1,3,5,33,47,51 (requêtes séparées). Références : https://uexcorp.space/api/documentation/id/get_commodities_prices/ et https://uexcorp.space/api/documentation/id/get_terminals/. Comparaisons d'instantanés, versions identiques, aucune transaction, ni prix/stock/route garantis. Voir TRADE-PROVENANCE.json.
