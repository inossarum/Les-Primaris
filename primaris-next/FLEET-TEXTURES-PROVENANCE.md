# Vue 3D texturée du catalogue
Instantané FleetYards du 6 décembre 2026. La requête publique `/v1/models?perPage=100&q%5BwithTexturedHolo%5D=true` donne 226 identifiants de variantes distincts ; jointure exacte par `slug` avec les 251 entrées du catalogue. 198 vaisseaux et 28 véhicules au sol sont liés ; les 19 vaisseaux et 6 véhicules conceptuels ne le sont pas. Aucune approximation par famille ou décoration inventée.
 
La fiche et la carte ouvrent la visionneuse hébergée par le fournisseur sur `/ships/{slug}/viewer/?textured=1`. Cette option de route est consommée par le composant FleetYards ShipViewerPage. Aucun modèle, décodeur ni texture tierce n’est intégré ou redistribué. Aucun changement de la politique réseau ou de la visionneuse locale. La nature officielle des fichiers de textures communautaires n’est pas attestée.
 
Recette distincte : les trois destinations Cutlass Black, Origin 400i et Carrack ont répondu HTTP 200. Un essai local indépendant WebGL a chargé leurs GLB texturés et a réellement rendu, puis tourné, les trois modèles (17/15/18 cartes de couleur décodées). Le prototype WebGL et les fichiers tiers ne sont pas inclus dans le site.
