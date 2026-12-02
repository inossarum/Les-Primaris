# R11 — dossier RP et frontière serveur

Base R10 : 79d0e74ebf852c8f1cbae616c132a66ce8ae0774. L'application reste un aperçu statique protégé. R11 ajoute un brouillon RP, une sauvegarde JSON versionnée et un contrat de permissions serveur non raccordé. Aucun compte réel n'est créé. Les anciens stockages sont lus en fallback et ne sont pas supprimés. Les nouvelles écritures utilisent un instantané unique, primaris-member-preview-v1. Le rétablissement R10 relit seulement les anciens stockages : exporter le JSON avant rollback.

## Décision de sécurité
Cloudflare Pages existant, Access conservé, aucun D1 Primaris listé. Inventaire Access : 19 applications, aucun domaine Primaris correspondant ; issuer d'organisation connu mais audience exacte non attestée. Billing Read HTTP 403. Les Pages Functions consomment des quotas Workers ; pas d'activation sans plan et limite qualifiés. Ne jamais déduire une identité d'un simple header email ou d'un JWT non vérifié. Réutiliser Access avec validation cryptographique de signature, issuer, audience, expiration et identité humaine. Utiliser subject stable issu du JWT et membership côté serveur. Voir https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/ et https://developers.cloudflare.com/workers/platform/pricing/.

## Étapes restantes
1. Vérifier audience Access de Primaris et plan gratuit / absence d'overage. Ne modifier aucune règle d'accès sans qualification.
2. Qualifier D1 isolée Primaris, migrations transactionnelles, aucun import historique implicite. Code serveur hors public.
3. Configurer un validateur JWT éprouvé, sessions et révocation, refus par défaut ; utiliser le rôle depuis D1, non depuis le client. Initialiser le premier administrateur par une opération owner-only attestée, jamais par premier visiteur.
4. Activer API /me et /hangar à portée du sujet, protéger les mutations CSRF/origin, requêtes paramétrées, concurrence et journaux sans secrets. Annuaire à champs minimaux. Ne pas importer les emails ou les données Firebase tant que les règles et le consentement ne sont pas vérifiés.
5. Tester authentification réelle, altération JWT, absence et mauvaise audience, séparation deux comptes, candidat/membre/modérateur/admin, suspension, restauration D1, rollback R10. Aucune promotion de l'API avant E2E.

## Contrats candidats
server/authorization.mjs (jamais importé par public) attend un acteur construit uniquement par un adaptateur JWT vérifié + lecture D1. Ce module n'est pas une authentification. server/migrations/0001_members.sql reste un brouillon non appliqué. Un administrateur ne change pas sa propre appartenance ; changement d'un tiers journalisé atomiquement lors de l'implémentation. Le grade militaire reste distinct du rôle web. Les affectations souhaitées sont distinctes des affectations officielles.

## R12 — service candidat
Migration 0001 corrigée avant tout déploiement (contrainte de table déplacée après les colonnes), révision optimiste profil. server/member-service.mjs implémente /api/me et /api/hangar à portée du sujet vérifié, requêtes paramétrées, refus des champs d'autorité, origine exacte et refus par défaut. Le fournisseur d'identité reste obligatoire, non raccordé ; le service ne s'auto-inscrit pas et n'est pas une Pages Function. Aucun D1 provisionné. Tests avec SQLite natif et adaptateur D1 simulant uniquement la couche transport (server.test.mjs). Le wrapper HTTP futur doit borner le corps avant décodage, imposer JSON et utiliser un validateur JWT éprouvé. Aucun compte réel importé.

## R13 — provisionnement D1 (02/12/2026)
Feu vert utilisateur sur quotas, FREE_ONLY maintenu. Base isolée `primaris-members-preview` créée, migration 0001 appliquée (PRAGMA foreign_keys ON omis dans la requête distante, contrainte D1 vérifiée). 3 tables, 0 données, 2 refus natifs vérifiés. Binding production `PRIMARIS_DB` configuré, pas de binding preview, fail_open=false dans les deux environnements. La configuration n'active pas les Functions. R11 reste le déploiement canonique. Aucun rôle ni compte créé. L'audience Access exacte demeure non identifiée ; aucune politique d'accès modifiée. Reprise et preuves : D1-QUALIFICATION.json.

## R14 — authentification pilote
Application Access distincte /api/* et politique propriétaire seul (OTP et Google), audience attestée. Initialisation propriétaire D1 via correspondance unique UID Access et sujet humain Bridge, hors Git. Adaptateur HTTP /api/me et /api/hangar, JOSE verrouillé, RS256, issuer/audience/expiration et type humain, origine canonique et corps JSON borné à 8 Kio. _routes.json limite Functions à /api/*. Activation conditionnée à PRIMARIS_API_ENABLED=true et configuration serveur ; prévisualisations sans binding. Aucun rôle issu du client, pas d'inscription automatique. Tester login réel avant synchronisation navigateur. Retour arrière : désactiver PRIMARIS_API_ENABLED puis redeployer R11 si nécessaire ; conserver D1.
