# Comm-Link : charge avant ouverture et reprise après effacement

## Mesure locale du 6 décembre 2026

Révision évaluée : `529d60e0f603c7a1472df0573cc96eb33d5c3b02`. Workerd via Miniflare 4.20260730.0, les neuf migrations Primaris, 10 000 MP fictifs (environ 1 000 reçus ou envoyés par membre des 20 profils de charge, ~1/4 non lus, 1/13 retirés). Le test exécute le service de la branche et additionne les valeurs D1 `meta.rows_read` et `meta.rows_written`, y compris la relecture du rôle. Aucune base ni donnée distante n’est utilisée.

| Requête d’actualisation, pour un membre | Instructions SQL | Lignes lues | Lignes écrites |
|---|---:|---:|---:|
| Boîte et non-lus | 3 | 6 350 | 0 |
| Contacts | 2 | 71 | 0 |
| Conversation ouverte | 5 | 3 936 | 0 |
| Total par actualisation | 10 | 10 357 | 0 |

À une actualisation toutes les 20 s lorsque l’onglet est visible, 20 membres pendant 2 h donnent **7 200 actualisations, 21 600 appels HTTP et environ 74,6 millions de lignes lues** dans ce scénario. C’est une extrapolation d’un test local, pas une mesure de trafic réel, pas une facture. Mettre les contacts en cache cinq minutes ne suffirait pas : la même extrapolation donne encore 74,1 millions. Passer simplement à une minute reste également trop coûteux pour le quota Free publié de 5 millions de lectures par jour. Ne pas ouvrir les MP en continu avant d’avoir changé le mode d’actualisation et mesuré à nouveau. Vérifier le forfait du compte et ses autres consommations avant le pilote.

Ordre recommandé : vérifier les nouveautés via une lecture légère par membre ou par fil ; charger les données détaillées uniquement après une nouveauté ou à la demande ; limiter le coût d’une boîte active par agrégats/index mesurés. Rejouer aussi les écritures sur envoi, lecture et retrait. Mesurer un scénario silencieux et un scénario de rafale active ; le tableau ci-dessus ne mesure que l’actualisation sans mutation.

## Restaurer sans faire réapparaître un MP retiré

L’effacement remplace le texte en base active. Une restauration vers un état antérieur peut réintroduire ce texte, et une copie déjà faite par quelqu’un reste hors contrôle du site. D1 Time Travel peut revenir jusqu’à 7 jours sur Free ou 30 sur Paid. Aucune commande Time Travel n’a été exécutée.

L’exercice local reconstruit un état synthétique antérieur avec un MP fictif : le destinataire le revoit, puis le service réapplique un reçu de retrait indépendant. Vérification finale : boîte vide, aucun non-lu, texte actif vide. Pour une restauration réelle : tenir l’API chat fermée, vérifier la liste des retraits arrivés après le point restauré et ne rouvrir qu’après réapplication vérifiée. Le journal de retrait durable indépendant des sauvegardes **n’existe pas encore** dans le déploiement et doit faire partie du plan de reprise ; le test utilise un reçu synthétique sans contenu du message.

```sh
PRIMARIS_QA_TOOLS=/chemin/de/recette node tests/comm-link-d1-load.mjs
PRIMARIS_QA_TOOLS=/chemin/de/recette node tests/comm-link-restore-synthetic.mjs
```

[Tarifs D1](https://developers.cloudflare.com/d1/platform/pricing/) · [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/). Ce chantier ne change ni les accès, ni la production de Primaris, ni l’état du vocal.

## Après ajout de marqueurs de mise à jour

Même instance Workerd et même historique synthétique (10 000 MP). Une relève sans changement : **1 requête HTTP, 2 instructions SQL, 6 lignes lues, 0 écrite**. Boîte, contacts, conversation et salon ne sont rechargés qu’en cas de changement, ou d’actualisation volontaire. Un retrait invalide le fil ; la suspension est vérifiée à chaque sondage. Les marqueurs ne contiennent aucun message.

Projection identique (20 membres × 2 h), chargement initial inclus : **250 340 lignes lues à vide**, contre **74 570 400** auparavant. À 5 % de relèves qui changent à la fois boîte et fil, projection **3 953 300** ; à 10 %, **7 656 260**. Ce sont des modèles de lecture, pas une consommation observée en production, et ils excluent le reste de l’usage du compte. Les écritures et lectures par action dans cette mesure sont : envoi MP 7 / 7, envoi salon 5 / 7, retrait MP 4 / 4, marquage d’un MP 3 / 4 (écritures / lectures). Ne pas ouvrir avant validation du forfait, de la marge et des profils réels de charge.

Le moteur D1 compte aussi les écritures des déclencheurs : la confirmation utilise les lignes retournées par la mutation, pas le compteur global de changements. Tests Workerd sur invitation, inscription, profil, changement de rôle et révocation, en plus de la messagerie. Recette de restauration avec [rejeu local des reçus](RESTORE-RUNBOOK.md), sans journal distant ni réouverture.

## Après optimisation des lectures actives

La page récente limite d’abord chaque sens de conversation et ne joint les profils que pour les résultats retenus. Les index séparent l’inbox visible, les messages d’un fil, les non-lus et les retraits sans changer l’identité des interlocuteurs, l’ordre ou la pagination.

Sur la même base de 10 000 MP fictifs, la boîte passe de **6 350 à 711** lignes lues et le fil de **3 936 à 614**. La relève à vide reste à **6** lignes. Projections après chargement initial, pour 20 membres × 2 h : **71 120** lignes à vide, **548 120** à 5 % de relèves actives et **1 025 120** à 10 %. Les index augmentent l’écriture mesurée par envoi de MP de 7 à 11 lignes, le retrait de 4 à 5, sans changement pour le marquage d’un message (3) ni pour un envoi au salon (5). Cette mesure ne garantit ni le quota de l’ensemble du compte ni la tenue de la charge en service. Les gates de forfait, marge d’usage, journal d’effacement et recette Access restent en vigueur.
