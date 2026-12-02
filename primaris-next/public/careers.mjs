import {normalize} from "./model-core.mjs";
export const DEPARTMENTS = [
  {
    "id": "centralAdministration",
    "name": "Administration centrale",
    "category": "Civil",
    "detail": "L'Administration Centrale Primaris regroupe toutes les hautes autorités Primaris. Vous trouverez en son sein le Banque Centrale et la Trésorerie Primaris, le bureau du Primarque et le bureau de l'Executeur Civil",
    "logo": "./brand/centralAdministration.webp",
    "jobs": [
      {
        "id": "primarque",
        "name": "primarque",
        "detail": "Le Primarque est le dirigeant de la faction Primaris. Ils dirigent les Exécuteurs Civil et Militaire. Cette fonction se transmet soit à la déscendance, soit le successeur est désigné par le titulaire actuel.",
        "specialty": "dirigeant",
        "advancement": "neant",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "civilian-executioner",
        "name": "executeur civil",
        "detail": "L'Exécuteur Civil est le bras droit du Primarque. Il supervise toute la partie civile de la faction Primaris. C'est lui qui rédige, propose et publie les nouvelles directives. Les directeurs de départements et les Polémarques sont directement placés sous sa responsabilité.",
        "specialty": "dirigeant adjoint",
        "advancement": "neant",
        "icon": "./brand/jobs/civilianExecutioner.webp"
      },
      {
        "id": "treasurer",
        "name": "tresorier",
        "detail": "Le trésorier civil est en charge de comptabiliser toutes les richesses pécunières de la partie civile de la faction Primaris. Pour l'aider dans cette tâche, la banque centrale Primaris qu'il dirige lui apporte son concours.",
        "specialty": "banquier / comptable",
        "advancement": "neant",
        "icon": "./brand/jobs/treasurer.webp"
      },
      {
        "id": "polemarch",
        "name": "polémarque",
        "detail": "Les Polémarques sont directements rattachés à l'Executeur Civil. Leurs rôles peuvent être variés. En règle générale, ce sont eux qui se déplacent pour diverses supervisions lorsque l'Executeur n'est pas en mesure de le faire lui-même. Nous pourrions les considérer comme les yeux, les oreilles et la bouche de l'Exécuteur Civil. Ils représentent son autorité, et indirectement, l'autorité du Primarque. Certains peuvent se spécialiser dans certains domaines afin d'être capables de gérer diverses situation comme par exemple prendre en main une mission d'exploration particulière.",
        "specialty": "representant officiel",
        "advancement": "neant",
        "icon": "./brand/jobs/polemarque.webp"
      }
    ]
  },
  {
    "id": "primarisAcademy",
    "name": "Académie Primaris",
    "category": "Civil",
    "detail": "L'Académie Primaris est le principal centre de formation de la faction Primaris. C'est ici que les membres viennent améliorer leurs compétences. L'Académie propose également des postes pour les personnels Primaris qui souhaiteraient enseigner et transmettre leurs connaissances.",
    "logo": "./brand/primarisAcademy.webp",
    "jobs": [
      {
        "id": "academy-director",
        "name": "directeur d'Académie",
        "detail": "Le directeur de l'Académie Primaris est seul à ce poste. Il supervise l'académie d'une manière générale. Conseiller de l'Executeur Civil en matière de formation et de pédagogie, il propose de nouvelles solutions pour améliorer la qualité de l'accueil et la qualité des formations dispensées aux nouveaux arrivant, ainsi qu'aux Primaris confirmés.",
        "specialty": "responsable",
        "advancement": "polémarque",
        "icon": "./brand/jobs/academyDirector.webp"
      },
      {
        "id": "chief-former",
        "name": "chef d'équipe",
        "detail": "Les chefs d'équipe de formation gèrent les projets pour lesquels ils ont été désignés ou qu'ils ont choisi d'élaborer. Responsables de plusieurs formateurs, ils centralisent et font remonter au directeur les informations et les réalisations de l'équipe.",
        "specialty": "formation",
        "advancement": "directeur d'Académie",
        "icon": "./brand/jobs/academyTeamChief.webp"
      },
      {
        "id": "former",
        "name": "formateur",
        "detail": "Les formateurs font parties et sont membres de l'Académie Primaris. Ils réalisent et dispensent les diverses formations aux Primaris. Pédagogues, compréhensifs et disponibles, ils n'hésiteront pas à répondre à toutes vos intérrogations. Ils se chargeront également de vous accueillir comme il se doit à votre arrivée parmi nous.",
        "specialty": "formation",
        "advancement": "chef d'équipe",
        "icon": "./brand/jobs/academyTeacher.webp"
      },
      {
        "id": "intern",
        "name": "stagiaire",
        "detail": "Les stagiaires sont des Primaris qui sont soit en phase d'intégration, soit déjà confirmés. Ces personnels sont ainsi dans l'Académie afin de recevoir un enseignement quelconque. Que ce soit dans le but d'apprendre un nouveau métier. Que ce soit dans le but de se perfectionner dans une profession déjà éxercée ou bien pour augmenter une compétence particulière, tous les Primaris peuvent effectuer une demande auprès de leur département de rattachement afin d'entrer à l'académie Primaris en tant que stagiaire.",
        "specialty": "formation",
        "advancement": "diverses",
        "icon": "./brand/jobs/academyIntern.webp"
      }
    ]
  },
  {
    "id": "explorationDepartment",
    "name": "Exploration",
    "category": "Civil",
    "detail": "Le département de l'Exploration Primaris est dédié à la découverte de nouveaux espaces et à leur reconnaissance. Les informations récupérées par les explorateurs Primaris sont transmises et partagées avec tous les autres départements de la corporation.",
    "logo": "./brand/exploration.webp",
    "jobs": [
      {
        "id": "exploration-director",
        "name": "directeur exploration",
        "detail": "Le directeur du département de l'exploration dirige le département dans son intégralité. Il oriente et définit les objectifs d'une manière générale pour tous les explorateurs via les chefs de secteurs.",
        "specialty": "responsable",
        "advancement": "polémarque",
        "icon": "./brand/jobs/explorationDirector.webp"
      },
      {
        "id": "exploration-sector-chief",
        "name": "chef de secteur",
        "detail": "Les chefs de secteurs ont la lourde responsabilité de coordonner toutes les flottes d'exploration affectées à leur secteur. Cela en prenant en compte chaque découverte geographique et scientifique faite lors des expéditions.",
        "specialty": "responsable",
        "advancement": "directeur exploration",
        "icon": "./brand/jobs/explorationSectorChief.webp"
      },
      {
        "id": "chief-explorer",
        "name": "pionnier",
        "detail": "Les pionniers sont placés directement sous la responsabilité du Directeur du département de l'exploration. La plupart du temps, un pionnier est chargé d'explorer un secteur en particulier. Il est chef d'expédition et il a sous ses ordres une flotte d'exploration composée de plusieurs vaisseaux multicrew. Ces expéditions sont souvent très couteuses et sont organisées lorsque le jeu en vaut la chandelle.",
        "specialty": "explorateur / gestionnaire",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/explorationExplorerChief.webp"
      },
      {
        "id": "explorer",
        "name": "explorateur confirmé",
        "detail": "Les explorateurs confirmés sont des personnels qui ont déjà effectués plusieurs expéditions sans encombre. Ils sont experts dans l'organisation de leur voyage vers l'inconnu.",
        "specialty": "explorateur",
        "advancement": "pionnier",
        "icon": "./brand/jobs/explorationExplorer.webp"
      },
      {
        "id": "explorer-apprentice",
        "name": "apprentit explorateur",
        "detail": "Les apprentits explorateurs sont pour la plupart du temps les nouvelles recrues fraichement sorties de l'académie Primaris. Ils n'ont peu voire pas d'expérience dans l'exploration et nécessitent d'effectuer des voyages sous les ordres d'explorateurs chevronnés.",
        "specialty": "explorateur",
        "advancement": "explorateur confirmé",
        "icon": "./brand/jobs/explorationExplorerApprentice.webp"
      },
      {
        "id": "exploration-navigator-chief",
        "name": "chef navigateur",
        "detail": "Les pionniers et les explorateurs chevronnés ont pour la plupart du temps au moins un navigateur dans leur vaisseau. On retrouvera un chef navigateur sur un vaisseau d'exploration nécessitant un certain nombre de personnels à bord, mais surtout nécessitant plusieurs navigateurs.",
        "specialty": "navigateur",
        "advancement": "néant",
        "icon": "./brand/jobs/explorationNavigatorChief.webp"
      },
      {
        "id": "exploration-navigator",
        "name": "navigateur",
        "detail": "Les navigateurs sont les responsables de l'établissement des routes d'exploration à travers les divers dangers de l'espace. La plupart du temps, ils sont employés à bord des vaisseaux dirigés par un explorateur chevronné ou par un pionnier.",
        "specialty": "navigateur",
        "advancement": "chef navigateur",
        "icon": "./brand/jobs/explorationNavigator.webp"
      },
      {
        "id": "exploration-navigator-apprentice",
        "name": "apprentit navigateur",
        "detail": "Les apprentits navigateurs viennent de sortir de l'Académie Primaris. Ils doivent faire leurs armes sous la tutelle d'un navigateur expérimenté avant d'espérer devenir responsable d'un tracé de route à travers l'espace à leur tour.",
        "specialty": "navigateur",
        "advancement": "navigateur",
        "icon": "./brand/jobs/explorationNavigatorApprentice.webp"
      },
      {
        "id": "exploration-ground-vehicule-driver-chief",
        "name": "chef de convoi au sol",
        "detail": "Les chefs de convoi dirigent et coordonnent les conducteurs de véhicules terrestres. Ils sont placés directement sous les ordres du chef d'expédition.",
        "specialty": "conducteur",
        "advancement": "néant",
        "icon": "./brand/jobs/explorationGroundVehiculeDriverChief.webp"
      },
      {
        "id": "exploration-ground-vehicule-driver",
        "name": "conducteur expérimenté",
        "detail": "Les pilotes de véhicules terrestres sont responsables de leur véhicule. Ils ont pour mission d'emmener les explorateurs et autres intervenants d'un point A à un point B, celà en toute sécurité à la surface des planètes et des lunes explorées.",
        "specialty": "conducteur",
        "advancement": "chef d'équipe",
        "icon": "./brand/jobs/explorationGroundVehiculeDriver.webp"
      },
      {
        "id": "exploration-ground-vehicule-driver-apprentice",
        "name": "apprentit conducteur",
        "detail": "Les apprentits conducteurs de véhicules sont fraichement sortis de l'Académie Primaris. Ils devront apprendre la réalité de la conduite sous la tutelle d'autres conducteurs plus expérimentés lors de leurs futures expéditions.",
        "specialty": "conducteur",
        "advancement": "conducteur de véhicule expérimenté",
        "icon": "./brand/jobs/explorationGroundVehiculeDriverApprentice.webp"
      }
    ]
  },
  {
    "id": "touringDepartment",
    "name": "Tourisme",
    "category": "Civil",
    "detail": "Le département du Tourisme Primaris est consacré au luxe, aux croisières et à la découverte des plus beaux lieux que l'espace peut offrir. Que les clients soient Primaris ou bien de l'extérieur, il y aura de la place pour tout le monde.",
    "logo": "./brand/touring.webp",
    "jobs": [
      {
        "id": "touring-director",
        "name": "directeur tourisme",
        "detail": "Le directeur du département du tourisme est le référent et le conseiller de l'Exécuteur Civil en matière de tourisme. il transmet les derniers chiffres et les dernières informations concernant la situation du département. C'est également lui qui valide les nouvelles destinations et les nouveaux parcours découverts par les membres du département.",
        "specialty": "responsable",
        "advancement": "polémarque",
        "icon": "./brand/jobs/touringDirector.webp"
      },
      {
        "id": "touring-sector-chief",
        "name": "chef de secteur",
        "detail": "Le chef du secteur touristiques est directement rattaché au directeur du département. Il organise et gère les services touristiques Primaris dans des secteurs nien définis.",
        "specialty": "responsable",
        "advancement": "directeur tourisme",
        "icon": "./brand/jobs/touringSectorChief.webp"
      },
      {
        "id": "touring-fleet-chief",
        "name": "commandant de flotte",
        "detail": "Le commandant d'une flotte touristique a à sa charge la gestion complète des navires de luxe qui la compose. Il doit savoir ou sont les vaisseaux en temps et en heure et il doit également veiller au confort et à la sécurité de tous les clients de la flotte.",
        "specialty": "tourisme / gestionnaire",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/touringFleetChief.webp"
      },
      {
        "id": "touring-captain",
        "name": "commandant de bord",
        "detail": "Le commandant de bord d'un vaisseau touristique à les mêmes missions que le commandant de flotte, mais au niveau de son vaisseau uniquement.",
        "specialty": "tourisme",
        "advancement": "commandant de flotte",
        "icon": "./brand/jobs/touringCaptain.webp"
      },
      {
        "id": "touring-cook-chief",
        "name": "chef de cuisine",
        "detail": "Les chefs de cuisine sont responsables de la cuisine et du restaurant à bord des vaisseaux de croisière et des établissement de restauration Primaris. ils gèrent le réapprovisionnement de la nourriture et des équipements du restaurant.",
        "specialty": "restauration",
        "advancement": "néant",
        "icon": "./brand/jobs/touringCookChief.webp"
      },
      {
        "id": "touring-cook",
        "name": "cuisinier confirmé",
        "detail": "Le cuisinier est un membre de la cuisine d'un restaurant Primaris. Il est directement sous les ordres de son chef cuisinier.",
        "specialty": "restauration",
        "advancement": "explorateur",
        "icon": "./brand/jobs/exploration.webp"
      },
      {
        "id": "touring-cook-apprentice",
        "name": "apprentit cuisinier",
        "detail": "L'apprentit cuisinier est un jeune cuisinier tout juste affecté sur un vaisseau de croisière à la sortie de l'académie.",
        "specialty": "restauration",
        "advancement": "cuisinier confirmé",
        "icon": "./brand/jobs/exploration.webp"
      },
      {
        "id": "touring-waiter-chief",
        "name": "chef de salle",
        "detail": "Les serveurs sont responsables des salles dans les restaurants Primaris. Le chef cuisinier est leur responsable.",
        "specialty": "restauration",
        "advancement": "explorateur",
        "icon": "./brand/jobs/exploration.webp"
      },
      {
        "id": "touring-waiter",
        "name": "serveur",
        "detail": "Les serveurs sont responsables des salles dans les restaurants Primaris. Le chef cuisinier est leur responsable.",
        "specialty": "restauration",
        "advancement": "explorateur",
        "icon": "./brand/jobs/exploration.webp"
      },
      {
        "id": "touring-waiter-apprentice",
        "name": "apprentit serveur",
        "detail": "Les apprentits serveurs sont de jeune recrues affectées à un restaurant à la sortie de l'académie Primaris.",
        "specialty": "restauration",
        "advancement": "explorateur",
        "icon": "./brand/jobs/exploration.webp"
      },
      {
        "id": "touring-bartender",
        "name": "barman",
        "detail": "Les barmans gèrent un bar soit à bord des vaisseaux de croisière soit dans des établissements particuliers. Lorsqu'ils servent dans un établissement qui comprends un chef cuisinier, ils demeurent sous sa responsabilité.",
        "specialty": "restauration",
        "advancement": "explorateur",
        "icon": "./brand/jobs/exploration.webp"
      },
      {
        "id": "touring-bartender-apprentice",
        "name": "apprentit barman",
        "detail": "L'apprentit barman est une jeune recrue tout juste sortie de l'académie Primaris et qui a été affecté dans un établissement comme barman.",
        "specialty": "restauration",
        "advancement": "explorateur",
        "icon": "./brand/jobs/exploration.webp"
      }
    ]
  },
  {
    "id": "tradingDepartment",
    "name": "Commerce & transport",
    "category": "Civil",
    "detail": "Le département du Commerce et du Transport rassemble tous les commerçants (sédentaires ou nomades) et tous les transporteurs de la faction. Découvrir les routes les plus rentables, effectuer des livraisons diverses, gagner de l'argent grace à des transactions commerciales... c'est ici que ça se passe.",
    "logo": "./brand/trade.webp",
    "jobs": [
      {
        "id": "trading-director",
        "name": "directeur",
        "detail": "Le directeur du Département du Commerce et du Transport est seul à occuper ce poste. Il supervise toutes les activités commerciales du département. Il informe l'Exécuteur Civil des résultats, des opportunités ainsi que des avancées en matière économique du département.",
        "specialty": "responsable",
        "advancement": "polémarque",
        "icon": "./brand/jobs/tradingDirector.webp"
      },
      {
        "id": "trading-sector-chief",
        "name": "chef de secteur commercial",
        "detail": "Les chefs de secteurs sont sous placés sous la responsabilité du directeur de département. Chacun d'entres-eux se voient affecter un secteur commercial géographique (En règle général, il s'agira d'un système solaire) dont ils sont les superviseurs. En fonction de l'importance de l'activité commerciale Primaris, ils peuvent être spécialisés à une ou plusieurs catégories commerciales. Charge à eux de récupérer les informations transmises par les commerçants Primaris afin que tout soit centralisé et exploitable par les membres de la faction.",
        "specialty": "responsable",
        "advancement": "directeur",
        "icon": "./brand/jobs/tradingSectorChief.webp"
      },
      {
        "id": "fleet-travelling-merchant-chief",
        "name": "commandant de flotte marchande",
        "detail": "Le commandant d'une flotte marchande dirige une flotte complète de vaisseaux dédiés au commerce. Les batiments qui la composent peuvent être de différentes tailles. il gère également les escortes qui lui sont confiées. Connaissant l'emplacement des ressources sensibles, il sera le plus à même de définir quels vaisseaux devront être protégés en priorité.",
        "specialty": "commerce itinérant / gestion",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/tradingFleetTravelingMerchantChief.webp"
      },
      {
        "id": "capital-travelling-merchant",
        "name": "marchand en vaisseau capital",
        "detail": "Le marchand en vaisseau capital est le commandant de bord d'un vaisseau marchand de la classe capital ship tel que le Drake Kraken ou le Misc Hull E. Il est à la fois responsable de l'équipage, des escorteurs et des marchandises que le batiment transportera.",
        "specialty": "commerce itinérant / gestion",
        "advancement": "commandant de flotte marchande",
        "icon": "./brand/jobs/tradingCapitalTravellingMerchant.webp"
      },
      {
        "id": "large-travelling-merchant",
        "name": "marchand en transporteur lourd",
        "detail": "Le marchand en vaisseau lourd est le commandant de bord d'un vaisseau marchand de la classe large ship tel que le Misc Hull D. Il est à la fois responsable de l'équipage, des escorteurs et des marchandises que le batiment transportera.",
        "specialty": "commerce itinérant",
        "advancement": "marchand vaisseau capital",
        "icon": "./brand/jobs/tradingLargeTravellingMerchant.webp"
      },
      {
        "id": "medium-travelling-merchant",
        "name": "marchand en transporteur moyen",
        "detail": "Le marchand en vaisseau moyen est le commandant de bord d'un vaisseau marchand de la classe medium ship tel que le Misc Hull C ou le Crusader M2. Il est à la fois responsable de l'équipage, des escorteurs et des marchandises que le batiment transportera.",
        "specialty": "commerce itinérant",
        "advancement": "marchand en vaisseau lourd",
        "icon": "./brand/jobs/tradingMediumTravellingMerchant.webp"
      },
      {
        "id": "light-travelling-merchant",
        "name": "marchand en transporteur léger",
        "detail": "Le marchand en vaisseau léger est le commandant de bord d'un vaisseau marchand de la classe small ship tel que les Misc Hull A et B, les freelancer, etc. Il est à la fois responsable de l'équipage, des escorteurs et des marchandises que le batiment transportera.",
        "specialty": "commerce itinérant",
        "advancement": "marchand en transporteur moyen",
        "icon": "./brand/jobs/tradingLightTravellingMerchant.webp"
      },
      {
        "id": "merchant-multiple-shops",
        "name": "responsable de plusieurs boutiques",
        "detail": "Le responsable de plusieurs établissements commerciaux gère l'ensemble du patrimoine qui lui est alloué. il entretient des liens étroits avec les chefs de secteurs.",
        "specialty": "commerce sédentaire / gestion",
        "advancement": "responsable de secteur",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "merchant-chief",
        "name": "responsable de boutique",
        "detail": "Les marchands Primaris contrairement aux marchands itinérants aspirent à une certaine stabilité. Ils tiennent et gèrent leurs fonds de commerce, que ce soit à bord d'une station, d'un Banu Merchantman ou dans une ville. Ils n'ont pas dans l'idée d'abandonner les murs pour partir à l'aventure. C'est un avantage non négligeable qui permettra à chaque Primaris de trouver des boutiques à emplacement fixe tenus par d'autres Primaris dans la galaxie.",
        "specialty": "commerce sédentaire",
        "advancement": "responsable de plusieurs boutiques",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "seller",
        "name": "vendeur",
        "detail": "Les vendeurs Primaris contrairement aux marchands itinérants aspirent à une certaine stabilité. La pluparts du temps, vous les retrouverez à l'intérieur des magasins tenus par d'autres Primaris.",
        "specialty": "commerce sédentaire",
        "advancement": "responsable de boutique",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "seller-apprentice",
        "name": "apprentit vender",
        "detail": "Les apprentis vendeurs viennent tout droit de l'académie Primaris. Ils sont affecté à un magasin de leur choix pour y effectuer des transactions commerciales.",
        "specialty": "commerce sédentaire",
        "advancement": "apprentit vendeur",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "trader-chief",
        "name": "chef d'équipe de trading",
        "detail": "Les chefs d'équipe de trading gèrent une équipe de plusieurs traders.",
        "specialty": "trader",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/trading.webp"
      },
      {
        "id": "trader",
        "name": "trader confirmé",
        "detail": "Les traders Primaris sont les maîtres des méandres de l'économie et des marchés financiers. Ils étudient, élaborent des stratégies et domptent les cours des produits achetés et vendus dans a galaxie entière.",
        "specialty": "trader",
        "advancement": "chef d'équipe de trading",
        "icon": "./brand/jobs/trading.webp"
      },
      {
        "id": "trader-apprentice",
        "name": "apprentit trader",
        "detail": "Les traders Primaris sont les maîtres des méandres de l'économie et des marchés financiers. ils étudient, élaborent des stratégies et domptent les cours des produits achetés et vendus dans a galaxie entière.",
        "specialty": "trader",
        "advancement": "trader confirmé",
        "icon": "./brand/jobs/trading.webp"
      },
      {
        "id": "delivery-man-chief",
        "name": "chef equipe de coursiers",
        "detail": "Le chef d'équipe gère tous les coursiers qui lui sont alloués ainsi que leurs missions.",
        "specialty": "transporteur de biens",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/tradingDeliveryManChief.webp"
      },
      {
        "id": "delivery-man",
        "name": "coursier",
        "detail": "Les coursiers Primaris sont les experts du transport et des livraisons. Chaque Primaris peut faire appel à un livreur afin que ce dernier effectue une mission pour lui. Transport de biens particuliers, ou de marchandises, c'est dans leurs cordes. Ils se feront un plaisir d'accéder à vos requêtes même si celà les force à traverser la galaxie entière... moyennant une bonne compensation financière bien entendu.",
        "specialty": "transporteur de biens",
        "advancement": "chef d'équipe de coursiers",
        "icon": "./brand/jobs/tradingDeliveryMan.webp"
      },
      {
        "id": "delivery-man-apprentice",
        "name": "apprentit coursier",
        "detail": "Les apprentits coursiers sortent de l'Académie Primaris. Ils sont affectés dans une équipe de livreurs confirmés pour apprendre les difficultés du métier.",
        "specialty": "transporteur de biens",
        "advancement": "coursier confirmé",
        "icon": "./brand/jobs/tradingDeliveryManApprentice.webp"
      },
      {
        "id": "taxi-team-chief",
        "name": "chef d'équipe de taxis",
        "detail": "Les chefs d'équipe de taxis sont responsables de plusieurs conducteurs. Ils centralisent le résultat et les chiffres liés à toutes les courses effectuées par leur équipe.",
        "specialty": "transporteur de personnes",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/tradingTaxiTeamChief.webp"
      },
      {
        "id": "taxi",
        "name": "taxi",
        "detail": "Les taxis sont des chauffeurs qui effectuent des courses rémunérées afin de transporter des personnes. Ces courses peuvent les amener à voyager dans toutes la galaxie. Ils sont indépendants dans leur façon de travailler et peuvent choisir leurs clients.",
        "specialty": "transporteur de personnes",
        "advancement": "chef d'équipe de taxis",
        "icon": "./brand/jobs/tradingTaxi.webp"
      },
      {
        "id": "driver",
        "name": "chauffeur privé",
        "detail": "Les chauffeurs privés sont affectés au transport d'une personne en particulier. La plupart du temps, les chauffeurs conduisent les autorités Primaris d'un point A à un point B. Certains d'entre eux peuvent également entrer au service d'un Primaris un peu plus aisé que les autres. Cette profession nécessite un certain degré de disponibilité et une grande discrétion. Les chauffeurs sont directement rattachés à leur VIP.",
        "specialty": "transporteur de personnes",
        "advancement": "neant",
        "icon": "./brand/jobs/tradingPrivateDriver.webp"
      },
      {
        "id": "spaceline-fleet-commander",
        "name": "commandant de flotte de vaisseau ligne",
        "detail": "Le commandant d'une flotte de vaisseau de ligne supervise sa flotte sur tous ses aspects. il doit rester informé de la position, et du contenu de chaque batiment qui compose sa flotte.",
        "specialty": "transporteur de personnes",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "spaceline-captain",
        "name": "commandant de bord de vaisseau ligne",
        "detail": "Le pilote de ligne comme son nom l'indique est chargé d'effectuer un transport de plusieurs dizaines de personnes via son vaisseau de ligne entre plusieurs planètes. A l'heure actuelle, le seul vaisseau qui y soit destiné est le Crusader Starliner.",
        "specialty": "transporteur de personnes",
        "advancement": "commandant de flotte de vaisseau ligne",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "spaceline-stewart",
        "name": "stewart / hotesse",
        "detail": "Les stewarts / hotesses veillent au conford des passagers du vaisseau de ligne pendant toute la durée du voyage. Ils sont sous la responsabilité du commandant de bord.",
        "specialty": "transporteur de personnes",
        "advancement": "commandant de flotte de vaisseau ligne",
        "icon": "./brand/jobs/primarque.webp"
      }
    ]
  },
  {
    "id": "industryDepartment",
    "name": "Industrie",
    "category": "Civil",
    "detail": "Le département de l'Industrie est le moteur de l'industrie Primaris. C'est ici que vous trouverez nos mineurs, nos raffineurs, nos batisseurs ainsi que tous les autres métiers liés à l'industrie.",
    "logo": "./brand/industry.webp",
    "jobs": [
      {
        "id": "industry-director",
        "name": "directeur industrie",
        "detail": "Le chef directeur du département de l'industrie est le responsable de toute l'activité industrielle de la faction Primaris. Il traite directement avec l'Executeur Civil.",
        "specialty": "responsable",
        "advancement": "polémarque",
        "icon": "./brand/jobs/industryDirector.webp"
      },
      {
        "id": "industry-sector-chief",
        "name": "chef de secteur",
        "detail": "Le chef de secteur est responsable d'un secteur particulier géographique et/ou industriel. Il centralise les résultats de son secteur et il les transmet pour information et gestion au directeur du département.",
        "specialty": "responsable",
        "advancement": "directeur industrie",
        "icon": "./brand/jobs/industrySectorChief.webp"
      },
      {
        "id": "fleet-minor-chief",
        "name": "commandant de flotte de minage",
        "detail": "Le commandant d'une flotte de minage est responsable de sa flotte et des personnels qui la composent. Il traite directement avec le chef de secteur quant à ses résultats.",
        "specialty": "minage / gestion",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/industryFleetMinorChief.webp"
      },
      {
        "id": "minor-capital-ship-chief",
        "name": "commandant de vaisseau capital mineur",
        "detail": "Le commandant de vaisseau capital mineur est souvent placé à la tête d'un vaisseau de type RSI Orion. Il connait le minage sur le bout des doigts et il sait mener son équipage d'une main de maître.",
        "specialty": "minage",
        "advancement": "commandant de flotte de minage",
        "icon": "./brand/jobs/industryMinorCapitalShipChief.webp"
      },
      {
        "id": "minor-chief",
        "name": "chef mineur",
        "detail": "Le chef mineur est responsable d'un vaisseau de minage multicrew tel que le Argo Mole. Avec l'aide de son équipage, il exécute les mêmes missions qu'un simple mineur en plus d'avoir son équipe à gérer.",
        "specialty": "minage",
        "advancement": "commandant d'un vaisseau capital mineur",
        "icon": "./brand/jobs/industryMinorChief.webp"
      },
      {
        "id": "minor",
        "name": "mineur confirmé",
        "detail": "En collaboration avec les explorateurs et les scientifiques, les mineurs fissurent les roches et les cristaux afin dans récupérer les minerais exploitables. ils savent placer au mieux les charges explosives, régler les amorces et détoner les explosifs pour augmenter leur rendement. Les mineurs doivent êtres minutieux, attentifs et rigoureux car cette profession est difficile, voire dangereuse. Chaque Primaris en est conscient.",
        "specialty": "minage",
        "advancement": "chef mineur",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "minor-apprentice",
        "name": "apprentit mineur",
        "detail": "Les apprentits mineurs sortent tout juste de l'Académie Primaris. Néofytes en matière de minage, ils doivent continuer leur apprentissage auprès d'un mineur confirmé.",
        "specialty": "minage",
        "advancement": "mineur confirmé",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "refiner-chief",
        "name": "chef equipe de raffineurs",
        "detail": "Le chef d'équipe de raffineur gère une équipe composée de plusieurs raffineurs.",
        "specialty": "raffinage",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "refiner",
        "name": "raffineur confirmé",
        "detail": "Le raffineur comme son titre l'indique raffine tous les matériaux que les mineurs vont lui apporter. Spécialiste de cette branche, il saura parfaitement extraire les minerais avec le minimum de perte.",
        "specialty": "raffinage",
        "advancement": "chef d'équipe de raffineurs",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "refiner-apprentice",
        "name": "apprentit raffineur",
        "detail": "L'apprentit raffineur sort juste de l'Académie Primaris. Il est affecté à bord d'un vaisseau ou d'une station de raffinage. Sous la tutelle d'un raffineur confirmé, il continue d'apprendre la rigueur et la précision du raffinage.",
        "specialty": "raffinage",
        "advancement": "raffineur confirmé",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "fleet-recycler-chief",
        "name": "commandant de flotte de recyclage",
        "detail": "Le commandant d'une flotte de recyclage gère tous les vaisseaux de recyclages qui sont présents dans sa flotte. Il traite directement avec le chef de son secteur.",
        "specialty": "recyclage",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "recycler-chief",
        "name": "chef d'équipe de recycleurs",
        "detail": "Le chef d'équipe de recycleurs gère quelques personnels pour les missions de recyclage. Ces derniers peuvent se trouver sans dans le même vaisseau que lui, soit dans d'autres vaisseaux.",
        "specialty": "recyclage",
        "advancement": "commandant de flotte de recyclage",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "recycler",
        "name": "recycleur confirmé",
        "detail": "Le recycleur est le maître dans l'art de chercher, de trouver et d'exploiter les épaes jusqu'à leur dernière pièce de métal. il savent tirer profit de la moindre parcelle d'un vaisseau abandonné. Ils peuvent s'appuyer sur les explorateurs pour leur fournir diverses coordonnées intéressantes.",
        "specialty": "recyclage",
        "advancement": "chef d'équipe de recycleurs",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "recycler-apprentice",
        "name": "apprentit recycleur",
        "detail": "L'apprentit recycleur sort juste de l'Academie Primaris. Il est affecté sous la responsabilité d'un recycleur confirmé.'",
        "specialty": "recyclage",
        "advancement": "recycleur confirmé",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "industrial-engineer-chief",
        "name": "chef ingénieur",
        "detail": "Le chef ingénieur gère tous les ingénieurs industriels présents sur le vaisseau ou dans une flotte. Il traite directement avec le commandant du vaisseau ou le commandant de la flotte.",
        "specialty": "ingénierie industrielle",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "industrial-engineer",
        "name": "ingénieur confirmé",
        "detail": "L'ingénieur spécialisé dans les équipements industriels doit être capable de gérer, modifier, adapter et réparer tous les équipements présents dans les véhicules industriels de la faction. C'est un spécialiste et conseiller en matière de composents éléctroniques et mécaniques.",
        "specialty": "ingénierie industrielle",
        "advancement": "chef ingénieur",
        "icon": "./brand/jobs/primarque.webp"
      },
      {
        "id": "industrial-engineer-apprentice",
        "name": "apprentit ingénieur",
        "detail": "L'apprentit ingénieur sort tout juste de l'Académie Primaris. Il est affecté dans un vaisseau industriel sous la tutelle d'un ingénieur confirmé. Grace à lui, il continue à découvrir le métier d'ingénieur et la difficulté que représente la maintenance des équipements.",
        "specialty": "ingénierie industrielle",
        "advancement": "ingénieur confirmé",
        "icon": "./brand/jobs/primarque.webp"
      }
    ]
  },
  {
    "id": "sciencesDepartment",
    "name": "Sciences",
    "category": "Civil",
    "detail": "Le département des Sciences est voué aux découvertes. Ces dernières peuvent être axées sur la vie, l'espace, la chimie ou tout autre domaine accessible dans l'univers de Star Citizen. Les recherches et les découvertes de ce département seront cruciales pour la nation Primaris. Elles pourront contribuer à l'évolution significative de la faction.",
    "logo": "./brand/sciences.webp",
    "jobs": [
      {
        "id": "sciences-director",
        "name": "directeur scientifique",
        "detail": "Le directeur du département scientifique gère tout le département. Il transmet les découvertes les plus importantes directement à l'Exécuteur Civil.",
        "specialty": "responsable",
        "advancement": "polémarque",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "sciences-section-chief",
        "name": "chef de section",
        "detail": "Le chef d'une section scientifique est responsable de toutes les recherches qui seront liées à cette section.",
        "specialty": "responsable",
        "advancement": "directeur",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "sciences-project-chief",
        "name": "chef de projet",
        "detail": "Les chefs de projet ont sous leur supervision la recherche complète sur un projet particulier. Ils sont responsables des recherches, de la sécurité des scientifiques et des résultats obtenus quant à ce projet.",
        "specialty": "sciences",
        "advancement": "chef de section",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "archaeologist",
        "name": "archeologue",
        "detail": "Les archeologues Primaris sont envoyés dans les quatre coins de la galaxie afin d'effectuer des recherches sur le passé de l'Humanité. Savoir d'où l'on vient est essentiel.",
        "specialty": "histoire",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "astrochemist",
        "name": "astrochimiste",
        "detail": "Les astrochimistes Primaris sont chargés d'étudier les différents éléments chimiques détectés dans l'espace lointain, habituellement, dans les nuages de gaz moléculaire. Ils étudient aussi leur formation, leurs interactions et leur destruction.",
        "specialty": "chimie spatiale",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "astronomer",
        "name": "astronome",
        "detail": "Les astronomes sont chargés de l'observation des astres, cherchant à expliquer leur origine, leur évolution, ainsi que leurs propriétés physiques et chimiques",
        "specialty": "constellations",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "astrophysicist",
        "name": "astrophysicien",
        "detail": "Les astrophysiciens Primaris étudient des propriétés des objets de l'Univers, comme leur luminosité, leur densité, leur température et leur composition chimique.",
        "specialty": "constellations",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "biologist",
        "name": "biologiste",
        "detail": "Les biologistes Primaris sont chargés d'étudier toute les formes de vie dans leur ensemble.",
        "specialty": "vie",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "chemist",
        "name": "chimiste",
        "detail": "Les chimistes Primaris étudient la matière et ses transformations, et plus précisément : les éléments chimiques à l'état libre, atomes ou ions atomiques.",
        "specialty": "chimie",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "climatologist",
        "name": "climatologue",
        "detail": "Les climatologues Primaris étudient les climats et l'état moyen de l'atmosphère, c'est-à-dire la succession des conditions météorologiques sur de longues périodes dans le temps au sein des différentes planètes de la galaxie.",
        "specialty": "climat",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "echologist",
        "name": "echologiste",
        "detail": "Les échologistes Primaris étudient les interactions des êtres vivants entre eux et avec leur milieu. L'ensemble des êtres vivants, de leur milieu de vie et des relations qu'ils entretiennent forme un écosystème que ces derniers doivent établir et comprendre.",
        "specialty": "vie",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "geologist",
        "name": "géologue",
        "detail": "Les géologues Primaris étudient les différentes roches qui composent les planètes de la galaxie. Ils tentent par ces études de déterminer si certaines d'entres elles peuvent avoir une utilité pour l'Humanité.",
        "specialty": "roche",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "ichtyologist",
        "name": "ichtyologue",
        "detail": "Les ichtyologues Primaris étudient les poissons des points de vue phylogénétique, morphologique, anatomique, physiologique, écologique, éthologique et systématique. Les animaux étudiés par les ichtyologistes sont les poissons osseux, les poissons cartilagineux et les agnathes. Que ces derniers se trouvent en mer ou dans l'espace.",
        "specialty": "vie",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "medicine",
        "name": "médecine",
        "detail": "Les scientifiques dans le domaine de la médecine Primaris étudient l'organisation du corps, son fonctionnement normal, et cherchant à préserver la santé par la prévention et le traitement des maladies. La médecine humaine est complémentaire et en synergie avec la médecine vétérinaire. Ces études concernent toutes les espèces intelligentes et humanoïdes qui peuplent la galaxie.",
        "specialty": "vie",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "ornithologist",
        "name": "ornithologue",
        "detail": "Les ornithologues Primaris étudient les différentes espèces de créatures volantes présentes dans la galaxie.",
        "specialty": "vie",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "toxycologist",
        "name": "toxycologue",
        "detail": "Les toxycologues Primaris étudient les effets néfastes d'une source — molécule, radiation, nanomatériaux, etc. — sur des organismes ou des systèmes biologiques, que ces derniers soient humains ou non.",
        "specialty": "vie",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      },
      {
        "id": "zoologist",
        "name": "zoologue",
        "detail": "Les zoologues Primaris étudient les différentes espèces animales présentes dans la galaxie (autres que les poissons ou les oiseaux).",
        "specialty": "vie",
        "advancement": "chef de projet",
        "icon": "./brand/jobs/sciences.webp"
      }
    ]
  },
  {
    "id": "medicineDepartment",
    "name": "Médecine",
    "category": "Civil",
    "detail": "Le département de la Médecine regroupe tous les hôpitaux et tous les spécialistes des soins Primaris. Vous trouverez diverses carrières médicales dans ce département.",
    "logo": "./brand/medicine.webp",
    "jobs": [
      {
        "id": "medicine-director",
        "name": "directeur médecine",
        "detail": "Le directeur du département de la médecine gère le département dans on ensemble. Il traite directement avec l'Executeur Civil. Conseiller et spécialiste, c'est lui qui propose de nouvelle mesures médicales à l'Executeur pour renforcer l'efficacité et l'accès aux soins pour les membres de la faction.",
        "specialty": "responsable",
        "advancement": "polémarque",
        "icon": "./brand/jobs/medicine.webp"
      },
      {
        "id": "medicine-sector-chief",
        "name": "chef de secteur",
        "detail": "Les chefs de secteurs sont responsables de tous les établissements médicaux et de tous les soins effectués dans un secteur géographique donné. ils traitent directement avec le directeur du département.",
        "specialty": "responsable",
        "advancement": "directeur",
        "icon": "./brand/jobs/medicine.webp"
      },
      {
        "id": "hospital-director",
        "name": "directeur d'hôpital",
        "detail": "Les directeurs d'hôpitaux ont la gestion complète d'un établissement hospitalier. Que celui-ci soit sédentaire ou dans un vaisseau, leur role reste le même. Veiller au bon fonctionnement de l'hôpital.",
        "specialty": "médecine / gestionnaire",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/medicine.webp"
      },
      {
        "id": "medicine-section-chief",
        "name": "chef section médicale",
        "detail": "Les chefs de sections médicales gèrent une section particulière et spécialisée dans un hôpital. Ils ont sous leur responsabilité le bon fonctionnement de cette section, mais aussi les personnels qui en font partie.",
        "specialty": "médecine / gestionnaire",
        "advancement": "directeur d'hôpital",
        "icon": "./brand/jobs/medicine.webp"
      },
      {
        "id": "emergency-doctor",
        "name": "médecin urgentiste",
        "detail": "Les médecins urgentistes sont les médecins qui receptionnent les cas graves au sein des différents hôpitaux. Ils peuvent être amenés à intervenir directement sur le terrain lorsque les conditions le nécessitent.",
        "specialty": "médecine / urgence",
        "advancement": "chef de section",
        "icon": "./brand/jobs/medicine.webp"
      },
      {
        "id": "general-practicioner",
        "name": "médecin généraliste",
        "detail": "Les médecins généralistes sont les référents en matière de santé auprès des membres de la faction. ils sont la pour répondre aux questions générales sur les traitements médicaux et peuvent vous conseiller en cas de problème.",
        "specialty": "médecine / urgence",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/medicine.webp"
      },
      {
        "id": "general-practicioner-apprentice",
        "name": "apprentit médecin",
        "detail": "Les apprentits médecins sont les dernières recrues sorties de l'Académie Primaris ou des chefs infirmiers ayant fait preuvent d'une grande compétence dans leur domaine et ayant été promus. Lors de leur affectation, ils doivent choisir dans quelle spécialité ils veulent s'orienter parmis toutes celles proposées par la faction.",
        "specialty": "médecine / urgence",
        "advancement": "médecin généraliste / médecin urgentiste",
        "icon": "./brand/jobs/medicine.webp"
      },
      {
        "id": "nurse-chief",
        "name": "chef infirmier",
        "detail": "Les chefs infirmiers sont responsables d'une équipe d'infirmiers. Ils ont un médecin pour gérer leurs missions et leur activités journalières.",
        "specialty": "médecine / urgence",
        "advancement": "apprentit médecin",
        "icon": "./brand/jobs/medicine.webp"
      },
      {
        "id": "nurse",
        "name": "infirmier confirmé",
        "detail": "Les infirmiers confirmés sont présents sur tous les secteurs médicaux. Ce sont les assistants de tous les médecins Primaris. Tout comme eux, ils sont amenés à agir soit dans un hôpital, soit en intervention directement à l'extérieur.",
        "specialty": "médecine / urgence",
        "advancement": "chef infirmier",
        "icon": "./brand/jobs/medicine.webp"
      },
      {
        "id": "nurse-apprentice",
        "name": "apprentit infirmier",
        "detail": "Les apprentits infirmiers sont des personnels tout juste sorties de l'Académie Primaris. ils sont affecté dans un établissement de soin où ils devront continuer d'apprendre ce métier.",
        "specialty": "médecine / urgence",
        "advancement": "infirmier confirmé",
        "icon": "./brand/jobs/medicine.webp"
      }
    ]
  },
  {
    "id": "cultureDepartment",
    "name": "Culture & sports",
    "category": "Civil",
    "detail": "Le département de la Culture et des Sport est dédié à la création artistique, à l'histoire et aux divers sports accessibles dans le verse. Rédacteur, journaliste, ingénieur du son, graphiste, ce département offre beaucoup de possibilités en terme de carrières.",
    "logo": "./brand/culture.webp",
    "jobs": [
      {
        "id": "culture-director",
        "name": "directeur de la culture et des sports",
        "detail": "Le directeur du département de la culture & des sports gère l'intégralité des événements qui ont lieux dans la galaxie. Il traite directement avec l'Executeur Civil.",
        "specialty": "responsable",
        "advancement": "polémarque",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-section-chief",
        "name": "chef de section culturelle ou sportive",
        "detail": "Les chefs de sections culturelles ou sportives doivent gérer une section particulière d'un point de vue géographique. Cette dernière peut encadrer des événements journalistiques, rédactionnels ou encore d'autres domaines.",
        "specialty": "responsable",
        "advancement": "directeur",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-editor",
        "name": "éditeur",
        "detail": "Les éditeurs Primaris se chargent de mettre en ligne toutes les publications Primaris sur les différentes plateformes de communication de la faction. Que ce soit sur le site web, sur les réseaux sociaux ou encore sur les forums, ils sont responsables de tout ce qui est publié et de la manière dont c'est fait.",
        "specialty": "faits divers",
        "advancement": "chef de section culturelle ou sportive",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-journalist",
        "name": "journaliste (streamer)",
        "detail": "Les journalistes ont pour mission de rechercher et de retransmettre en direct tous les événements notables qui se produisent DANS de l'espace Primaris. Ils promeuvent notre culture ainsi que les événements organisés par les membres de la faction. Ceci sous la supervision de leur éditeur et en live.",
        "specialty": "faits divers",
        "advancement": "éditeur",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-reporter",
        "name": "reporter (streamer)",
        "detail": "les reporters ont pour mission de rechercher et de retransmettre en direct tous les événements notables qui se produisent en DEHORS de l'espace Primaris. Ils recherchent les faits divers intéressnts qui se produisent au sein de la galaxie et qui peuvent avoir un impact conséquent sur la faction. Ceci sous la supervision de leur éditeur et en live.",
        "specialty": "faits divers",
        "advancement": "éditeur",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-cameraman",
        "name": "cameraman",
        "detail": "Les caméramans sont chargés d'effectuer toutes les prises de vues dynamiques qui seront utiles pour la promulgation des futures vidéos de la faction. ils seront pour la plupart du temps accompagnés par d'autres personnels pour les mises en scènes.",
        "specialty": "édition",
        "advancement": "éditeur",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-photographer",
        "name": "photographe",
        "detail": "Les photographes ont à leur charge toutes les prises de photographies qui seront utiles pour la faction. Ces dernières serviront à la publication des divers articles, flyers et autres produits qui nécessiteront une image bien faite.",
        "specialty": "édition",
        "advancement": "éditeur",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-video-editor",
        "name": "monteur video",
        "detail": "Les monteurs vidéos se chargent de récupérer toutes les prises de vues et photos faites par les autres membres afin de créer de magnifiques vidéos. Ces montages serviront à la promotion de la faction Primaris ou à d'autres fins.",
        "specialty": "édition",
        "advancement": "éditeur",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-writer",
        "name": "rédacteur",
        "detail": "Les rédacteurs devront rédiger tous les contenus qui seront publiés d'une manière ou d'une autre. Le soin de l'écriture et la qualité rédactionnelle sont de rigueur pour accéder à ce poste.",
        "specialty": "édition",
        "advancement": "éditeur",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-graphist",
        "name": "graphiste",
        "detail": "Les graphistes Primaris devront créer et formater toutes les documents Primaris qui nécessiteront leur intervention. Logos, flyers, mises en page des articles et autres accessoires seront mis en place par leurs soins.",
        "specialty": "édition",
        "advancement": "éditeur",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-sound-engineer",
        "name": "ingénieur du son",
        "detail": "Les ingénieurs du son seront la pour assister les monteurs vidéos afin de coupler un son réfléchis et adapté au videos qui seront publiées dans le futur par nos éditeurs.",
        "specialty": "édition",
        "advancement": "éditeur",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-racing-team-leader",
        "name": "chef d'écurie sportive",
        "detail": "Les chefs d'écurie sportive sont gèrent et resprésentent les différentes écuries de sport Primaris. Ils sont chargés de l'entrainement et de la réussite des sportifs Primaris.",
        "specialty": "sport",
        "advancement": "chef de secteur",
        "icon": "./brand/jobs/culture.webp"
      },
      {
        "id": "culture-jock",
        "name": "sportif",
        "detail": "Les sportifs Primaris représenteront la faction Primaris dans divers sports physiques ou mécaniques à travers la galaxie.",
        "specialty": "sport",
        "advancement": "chef d'écurie sportive",
        "icon": "./brand/jobs/culture.webp"
      }
    ]
  },
  {
    "id": "multiDepartment",
    "name": "Carrières multidépartements",
    "category": "Civil",
    "detail": "Cette catégorie regroupe tous les métiers qui se retrouvent dans les divers départements de la faction. Si un membre choisit l'un d'entre eux, il pourra se spécialiser dans un département de son choix.",
    "logo": "./brand/phoenix-department.webp",
    "jobs": [
      {
        "id": "pilot",
        "name": "pilote",
        "detail": "Les pilotes Primaris devront choisir un département en cours de formation. Ce choix déterminera les manoeuvres qu'ils auront à apprendre pour être les plus efficaces une fois affectés. Ce métier est extrêment rigoureux car le pilote détient la vie de tout l'équipage entre ses joysticks.",
        "specialty": "multiple",
        "advancement": "dépend du département et de la spécialité choisie",
        "icon": "./brand/jobs/phoenix.webp"
      },
      {
        "id": "gunner",
        "name": "artilleur",
        "detail": "Les artilleurs tout comme les pilotes devront choisir un département en cours de formation. Ce choix déterminera le type de vaisseau, et donc le type de tourelles à contrôler. Les artilleurs seront d'une importance capitale pour la défense des personnes et des propriétés Primaris.",
        "specialty": "multiple",
        "advancement": "dépend du département et de la spécialité choisie",
        "icon": "./brand/jobs/phoenix.webp"
      },
      {
        "id": "crew-member",
        "name": "membre d'équipage",
        "detail": "Les membres d'équipages sont des personnels Primaris encore indécis sur la carrière qu'ils comptent adopter. Ils peuvent entrer au service des divers départements en tant que stagiaires afin de rechercher la meilleure orientation pour eux au sein de l'académie Primaris. Cette fonction ne peut pas être assumée plus de quelques mois.",
        "specialty": "aucune",
        "advancement": "dépend du département et de la spécialité choisie",
        "icon": "./brand/jobs/phoenix.webp"
      },
      {
        "id": "independant-worker",
        "name": "travailleur indépendant",
        "detail": "Les travailleurs indépendants de la faction ne sont rattachés à aucun département d'un point de vue statutaire. Ils travaillent et gèrent leurs bien indépendemment des départements. Cependant, une taxe sera toujours prélevée par le département qui gère les activités du dit travailleur. Ce statut offre plus d'indépendance mais ferme les portes aux avantages offerts par les divers départements. Il faut également savoir que les responsables indépendants ne pourront pas recruter de personnels appartenant à un département. Ils devront obligatoirement recruter d'autres travailleurs indépendants.",
        "specialty": "",
        "advancement": "d'initiative",
        "icon": "./brand/jobs/phoenix.webp"
      },
      {
        "id": "engineer",
        "name": "ingénieur",
        "detail": "Les ingénieurs Primaris devront également choisir un département et une spécialisation en cours de formation à l'Académie Primaris. Leur savoir faire et leurs compétences techniques seront indispensables au bon maintien des équipements Primaris, et celà, peut importe le département concerné.",
        "specialty": "",
        "advancement": "dépend du département et de la spécialité choisie",
        "icon": "./brand/jobs/phoenix.webp"
      }
    ]
  },
  {
    "id": "staff",
    "name": "État-major",
    "category": "Militaire",
    "detail": "Coordination et direction de l’Exercitus.",
    "logo": "./brand/staff.webp",
    "jobs": [],
    "status": "Métiers militaires à qualifier — anciennes fiches incohérentes."
  },
  {
    "id": "aerospatialDepartment",
    "name": "Aérospatial",
    "category": "Militaire",
    "detail": "Flottes et activités aérospatiales.",
    "logo": "./brand/aerospatialDepartment.webp",
    "jobs": [],
    "status": "Métiers militaires à qualifier — anciennes fiches incohérentes."
  },
  {
    "id": "infantryDepartment",
    "name": "Infanterie de marine",
    "category": "Militaire",
    "detail": "Infanterie et opérations de marine.",
    "logo": "./brand/infantryDepartment.webp",
    "jobs": [],
    "status": "Métiers militaires à qualifier — anciennes fiches incohérentes."
  },
  {
    "id": "logisticsDepartment",
    "name": "Logistique",
    "category": "Militaire",
    "detail": "Soutien et logistique.",
    "logo": "./brand/logisticsDepartment.webp",
    "jobs": [],
    "status": "Métiers militaires à qualifier — anciennes fiches incohérentes."
  },
  {
    "id": "militaryResearchDepartment",
    "name": "Recherche militaire",
    "category": "Militaire",
    "detail": "Recherche militaire.",
    "logo": "./brand/militaryResearchDepartment.webp",
    "jobs": [],
    "status": "Métiers militaires à qualifier — anciennes fiches incohérentes."
  },
  {
    "id": "militaryTrainingCenter",
    "name": "Centre de formation",
    "category": "Militaire",
    "detail": "Formation militaire.",
    "logo": "./brand/militaryTrainingCenter.webp",
    "jobs": [],
    "status": "Métiers militaires à qualifier — anciennes fiches incohérentes."
  },
  {
    "id": "militaryMedicineDepartment",
    "name": "Médecine militaire",
    "category": "Militaire",
    "detail": "Soutien médical militaire.",
    "logo": "./brand/militaryMedicineDepartment.webp",
    "jobs": [],
    "status": "Métiers militaires à qualifier — anciennes fiches incohérentes."
  },
  {
    "id": "blackOpsDivision",
    "name": "Black Ops",
    "category": "Militaire",
    "detail": "Division Black Ops.",
    "logo": "./brand/blackOpsDivision.webp",
    "jobs": [],
    "status": "Métiers militaires à qualifier — anciennes fiches incohérentes."
  }
];
export const RANK_GROUPS = [
  [
    "Officiers généraux",
    [
      "general de brigade",
      "general d'armee",
      "contre-amiral",
      "vice-amiral",
      "amiral"
    ]
  ],
  [
    "Officiers supérieurs",
    [
      "commandant",
      "lieutenant-colonel",
      "colonel"
    ]
  ],
  [
    "Officiers subalternes",
    [
      "eleve-officier",
      "sous-lieutenant",
      "lieutenant",
      "capitaine"
    ]
  ],
  [
    "Sous-officiers",
    [
      "sergent",
      "sergent-chef",
      "adjudant",
      "adjudant-chef",
      "major"
    ]
  ],
  [
    "Militaires du rang",
    [
      "militaire eleve",
      "seconde classe",
      "premiere classe",
      "caporal",
      "caporal-chef"
    ]
  ],
  [
    "Réservistes",
    [
      "reserviste"
    ]
  ]
];
export function findCareers(q="",sector="Tous",dept=""){const term=normalize(q);return DEPARTMENTS.filter(d=>(sector==="Tous"||d.category===sector)&&(!dept||d.id===dept)).map(d=>{const whole=normalize(d.name+" "+d.detail).includes(term);return {...d,jobs:whole?d.jobs:d.jobs.filter(j=>normalize([j.name,j.detail,j.specialty,j.advancement].join(" ")).includes(term)),match:whole}}).filter(d=>d.match||d.jobs.length);}
export function departmentFromHash(hash){const match=String(hash||"").split("?")[1]?.match(/(?:^|&)departement=([a-zA-Z]+)(?:&|$)/);return match?match[1]:"";}
