# HPSYN-PRIMARIS-PREFLIGHT-20261205

Base immuable : 443b34f908eef24fe12384fd14da5a7ba7fb0f41 (hangar couleur). Préversion existante seulement. Production, .R27.47 locale, trafic, galons, authentification, catalogue et moteur 3D préservés.

| Étape | Résultat et preuve |
| --- | --- |
| A0 · Source | Base Primaris épinglée ; Core Hub main dc91563b7d7a2a5811e9e8e1c95948bb7a17658b. Memory V1 via manifeste GitHub limité ; Freshness bf1871aa-e2ac-488a-8b5b-ba8be79ce33f, technique PASS, global UNKNOWN. |
| A1 · Reprise | FAST source f0af9202c6ba62b372765e709aed43fec7fc7ba5, PLAN_ONLY, empreinte 25d830b092c69605d507622c3b4de97801e41bbdedbd39a65259b819484223e4. Pas de Supervisor exécuté. |
| A2 · Choix visuel | Creative Director V2 et Visual Accelerator V2 exécutés : brief et plan seulement. Trois croquis rendus à 1130 × 410. Table de navigation retenue : les fiches autonomes séparaient les actions, le radar dense rendait la suite moins évidente sur petit écran. |
| A3 · Intégration | Trois scénarios civils, sélection depuis le hangar, liste indépendante par scénario, brouillon local, liens vers les trois départements et les fiches existantes. |
| A4 · Essais | Chromium local sur les vrais modules à 1440 × 1000, 390 × 844 et 320 × 760. Clavier/activation, focus non masqué, 3 filières réelles, fiche vaisseau, état préservé après navigation/rechargement, état JSON corrompu, remise à zéro isolée, blocage localStorage sans faux succès. Images FleetYards testées avec copies des réponses vérifiées. Rendus avant/après et actuels inspectés. |
| A5 · Publication | Préversion protégée uniquement. La publication publique nécessite une décision distincte. |

Skills appliquées : visual-regression-testing, responsive-layout-engineering, e2e-testing, failure-first, semantic-web-implementation et ui-ux, v1.0.0. Aucune certification de niveau AAA ; pas de benchmark réseau de production, pas de test d’espace membre.

## A6 · Transmission facultative du scénario

Reprise sur 5156732ef6ca36793187ce3b2ef21e541071d5e9. Creative Director V2 et Visual Accelerator V2 exécutés : conserver une seule action principale et afficher la confidentialité près du geste de copie. Freshness b6448603-e5f8-483a-995b-5e0c3ea322c3, lecture PASS, global UNKNOWN ; FAST PLAN_ONLY 14e9460159644174cca5154f1fe76dd88e82e2943fc2709ae36615b5a5de8659. Skills appliquées : failure-first, responsive-layout-engineering et e2e-testing.

Deux actions : copie d’un brief texte ou du lien de scénario. Aucun envoi, aucune donnée de checklist sérialisée. Retour à la copie manuelle sélectionnée en cas de refus. Le lien ouvre le scénario au bon endroit, sans recopier l’état de l’expéditeur.

Node 3/3 : liste d’identifiants, maintien de l’origine et exclusion des paramètres privés, texte sans données d’état. Chromium local à 320, 390 et 1440 px : presse-papiers autorisé, nouveau navigateur sans cases d’origine, repli manuel après refus, focus, largeur et lien ambigu. Aucun changement de production ni accès modifié.

## A7 · Recrutement de bout en bout et communications

Reprise sur a98d35637ce0726e003870e354fb6b35ea38694f. Freshness 8d3fd87e-43da-4b78-bafd-2d8060895e1a : technique PASS, état global UNKNOWN. Creative Director V2 et Visual Accelerator V2 exécutés : brief et plan, sans rendu par ces moteurs. Skills ui-ux, responsive-layout-engineering et visual-regression-testing appliquées.

La candidature RSI, les trois briefs et leur reprise sur sept rubriques sont intégrés aux vraies routes du site. Le salon Général et les MP s’appuient sur le contrôle d’accès existant, sans données simulées présentées comme réelles. Voir [COMM-LINK.md](COMM-LINK.md) pour les tests, les limites de la préversion et les conditions du vocal.

## A8 · Préparation à la candidature RSI

Nouvelle rubrique `#/recrutement` depuis l’accueil et les rubriques d’embarquement. Quatre options : exploration, transport, industrie et découverte. Les trois parcours métiers pointent vers leurs vraies fiches et les briefs existants, sans dupliquer les outils. Les champs du premier message sont facultatifs, conservés en mémoire uniquement jusqu’à la fermeture/au changement de page, et jamais envoyés ni ajoutés au lien RSI. La copie est volontaire, avec sélection manuelle de secours. La page conserve un lien direct vers la fiche EMGP, et ne modifie pas le système d’invitation ni l’accès membre.

HPSYN Freshness 0c507d68-1b93-413e-8985-4aba671e590b : technique PASS, état global UNKNOWN. Creative Director V2 exécuté en brief uniquement ; scripts, rendus et preuves proviennent de l’intégration réelle et des tests Chromium. Skills ui-ux, responsive-layout-engineering et e2e-testing appliquées. Node 3/3 et Chromium 320/390/1440 px : navigation réelle, rôle préchoisi, liens, vrai presse-papiers, repli après refus, visite suivante sans brouillon, aucun POST ni donnée saisie dans une requête. Vocal, messagerie et production inchangés.

## Mission longue · parcours et préparation d’équipage

La voie est conservée entre recrutement, Carrières, Flottes, Opérations et Communauté, sans transporter le texte du brouillon. Les trois rôles ouvrent les vraies fiches de métier et de vaisseau, puis le brief correspondant. Un brouillon distinct par scénario répartit les postes, le matériel, le rendez-vous et le fuseau. Exemple fictif explicite, remplissage des seuls champs vides, copie volontaire et repli sélectionnable. La copie n’inscrit personne ni ne publie d’opération. L’assistant est déplacé dans le flux sur toutes les largeurs.

Tests Node ciblés : 8/8. Chromium à 320, 390 et 1440 px, sources réelles, clavier, scénario conservé, fiche Cutlass ouverte, persistance du brouillon local, copie et refus du presse-papiers, mouvement réduit, absence d’images et guide hors du parcours des boutons. Le flux organisateur → membre a été vérifié séparément dans D1 local avec des comptes fictifs, sans rattacher le brouillon public à une vraie opération. HPSYN Freshness et skills Synestra appliqués ; moteur visuel exécuté en mode plan, pas en génération d’assets. Pas de modification de la version locale R27.47, des galons, des comptes réels ou du vocal.

### Trafic de la branche Web

Les six modèles utilisent leurs deux vrais profils colorés issus de FleetYards/CIG. Les douze rendus ont été téléchargés et la proue vérifiée visuellement ; le bon profil est choisi selon le déplacement horizontal, sans inversion des marquages. Si le profil manque, le vaisseau n’apparaît pas plutôt que d’utiliser un côté erroné ou un rendu gris de remplacement. Chromium sur cinq rubriques, deux largeurs et 104 variations de déplacement : côté d’image, direction CSS et signe du déplacement concordent. Les maillages optionnels du mode 3D ne sont pas modifiés ou annoncés comme texturés ; R27.47 locale inchangée.
