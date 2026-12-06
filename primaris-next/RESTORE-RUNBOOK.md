# Primaris : restaurer la messagerie sans faire revenir un MP effacé

Cette recette est synthétique et locale. Aucun Cloudflare Time Travel exécuté ; aucun registre indépendant déployé. L’effacement ne peut pas être garanti au-delà de la base active tant que ce registre manque.

Conserver hors de la base restaurable un reçu par retrait vérifié : séquence monotone, ID du message et identifiant opaque de l’auteur, sans contenu, destinataire ou adresse. Dédupliquer les répétitions. Le reçu doit être durable avant d’annoncer un retrait durable ; cette propriété doit être testée avec les pannes partielles du stockage. Restreindre l’accès et conserver les reçus au moins aussi longtemps que les images restaurables. Un SHA livré avec le fichier seul ne prouve pas sa provenance.

1. Fermer lectures, écritures et actualisation ; figer la dernière séquence.
2. Restaurer sur une copie isolée sans liaison au site. Identifier la dernière séquence certaine de l’image.
3. Vérifier depuis la source indépendante les reçus entre cette séquence et celle du gel : couverture complète, aucune réutilisation, aucun trou. En cas de doute, rester fermé.
4. Réappliquer avec comparaison de l’auteur et contrôle de l’effacement effectif ; ne jamais recréer un message absent. Vérifier l’absence dans le fil et les non-lus ; un fil témoin doit rester intact, et un tiers sans droit doit être refusé.
5. Conserver un résultat agrégé sans identifiant ni texte. Ne rouvrir qu’après vérification et décision explicite. Laisser le vocal coupé.

`node --test tests/comm-link-restore-replay.test.mjs` fonctionne avec des lignes fictives dans SQLite en mémoire. Ce test n’est ni un outil de restauration Cloudflare, ni une configuration d’accès, ni une preuve que le registre existe déjà.
