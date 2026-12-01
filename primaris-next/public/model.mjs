export const NAV = [
  [
    "accueil",
    "Vue d'ensemble",
    "01"
  ],
  [
    "organisation",
    "Organisation",
    "02"
  ],
  [
    "carrieres",
    "Carrières",
    "03"
  ],
  [
    "flottes",
    "Flottes & équipages",
    "04"
  ],
  [
    "missions",
    "Opérations",
    "05"
  ],
  [
    "hangar",
    "Mon hangar",
    "06"
  ],
  [
    "encyclopedie",
    "Encyclopédie",
    "07"
  ],
  [
    "marche",
    "Marché interne",
    "08"
  ],
  [
    "communaute",
    "Communauté",
    "09"
  ],
  [
    "profil",
    "Mon dossier",
    "10"
  ],
  [
    "administration",
    "Administration",
    "11"
  ]
];

export const SECTORS = [
  [
    "CIV",
    "Civil",
    "Développement, exploration et économie",
    "civil"
  ],
  [
    "MIL",
    "Exercitus Primaris",
    "Protection, reconnaissance et soutien",
    "military"
  ]
];

export const CIVIL = [
  "Administration centrale",
  "Académie Primaris",
  "Exploration",
  "Tourisme",
  "Commerce & transport",
  "Industrie",
  "Sciences",
  "Médecine",
  "Culture & sports"
];

export const MILITARY = [
  "État-major",
  "Aérospatial",
  "Infanterie de marine",
  "Logistique",
  "Recherche militaire",
  "Centre de formation",
  "Médecine militaire",
  "Black Ops"
];

export const SHIPS = [
  {
    "id": "carrack",
    "name": "Carrack",
    "category": "Exploration",
    "maker": "Anvil Aerospace",
    "role": "Expédition longue portée",
    "art": "explorer"
  },
  {
    "id": "gladius",
    "name": "Gladius",
    "category": "Combat",
    "maker": "Aegis Dynamics",
    "role": "Chasse légère",
    "art": "fighter"
  },
  {
    "id": "c2",
    "name": "C2 Hercules",
    "category": "Logistique",
    "maker": "Crusader Industries",
    "role": "Transport de fret",
    "art": "cargo"
  },
  {
    "id": "cutlass",
    "name": "Cutlass Black",
    "category": "Polyvalent",
    "maker": "Drake Interplanetary",
    "role": "Transport et soutien",
    "art": "fighter"
  },
  {
    "id": "prospector",
    "name": "Prospector",
    "category": "Industrie",
    "maker": "MISC",
    "role": "Extraction minière",
    "art": "cargo"
  },
  {
    "id": "pisces",
    "name": "C8 Pisces",
    "category": "Exploration",
    "maker": "Anvil Aerospace",
    "role": "Liaison et reconnaissance",
    "art": "explorer"
  }
];

export const MISSIONS = [
  {
    "id": "m1",
    "name": "Au-delà du signal",
    "category": "Civil",
    "type": "Exploration",
    "location": "Stanton",
    "detail": "Cartographier des points d'intérêt et préparer une expédition scientifique.",
    "slots": "4 postes proposés"
  },
  {
    "id": "m2",
    "name": "Veille du corridor",
    "category": "Militaire",
    "type": "Reconnaissance",
    "location": "Pyro",
    "detail": "Organiser une patrouille d'observation et le soutien des équipages.",
    "slots": "6 postes proposés"
  },
  {
    "id": "m3",
    "name": "Convoi Horizon",
    "category": "Civil",
    "type": "Transport",
    "location": "Stanton",
    "detail": "Coordonner un convoi logistique et les postes à bord.",
    "slots": "5 postes proposés"
  },
  {
    "id": "m4",
    "name": "Qualification de flotte",
    "category": "Militaire",
    "type": "Formation",
    "location": "Stanton",
    "detail": "Entraînement collectif à la coordination de vol.",
    "slots": "8 postes proposés"
  }
];

export const WIKI = [
  {
    "id": "w1",
    "name": "Stanton",
    "category": "Systèmes",
    "detail": "Système stellaire et repères de navigation."
  },
  {
    "id": "w2",
    "name": "Pyro",
    "category": "Systèmes",
    "detail": "Système stellaire, préparation des voyages."
  },
  {
    "id": "w3",
    "name": "Planètes & lunes",
    "category": "Objets célestes",
    "detail": "Index des mondes et satellites."
  },
  {
    "id": "w4",
    "name": "Stations & avant-postes",
    "category": "Installations",
    "detail": "Points de ravitaillement et d'intérêt."
  },
  {
    "id": "w5",
    "name": "Catalogue des vaisseaux",
    "category": "Vaisseaux",
    "detail": "Accéder aux fiches de la flotte."
  },
  {
    "id": "w6",
    "name": "Chroniques Primaris",
    "category": "Lore",
    "detail": "Histoire, valeurs et organisation de la faction."
  }
];

export const MARKET = [
  {
    "id": "p1",
    "name": "Équipement de protection",
    "category": "Individuel",
    "detail": "Exemple d'annonce d'équipement en jeu."
  },
  {
    "id": "p2",
    "name": "Composants de propulsion",
    "category": "Vaisseaux",
    "detail": "Exemple de lot de composants."
  },
  {
    "id": "p3",
    "name": "Fret & livraison",
    "category": "Services",
    "detail": "Exemple de prestation logistique."
  }
];

export function route(hash){const key=String(hash||"").replace(/^#\/?/,"").split(/[?\/]/)[0];return NAV.some(x=>x[0]===key)?key:"accueil";}

export function normalize(s){return String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();}

export function filterItems(items,q="",category="Tous"){const term=normalize(q);return items.filter(item=>(category==="Tous"||item.category===category)&&normalize([item.name,item.category,item.detail,item.role,item.maker,item.location,item.type].filter(Boolean).join(" ")).includes(term));}

export function toggleId(ids,id,allowed){const clean=Array.isArray(ids)?ids.filter(x=>allowed.includes(x)):[];if(!allowed.includes(id))return [...new Set(clean)];return clean.includes(id)?clean.filter(x=>x!==id):[...new Set([...clean,id])];}

export function parseState(raw){try{const obj=JSON.parse(raw||"{}");return {saved: [...new Set((Array.isArray(obj?.saved)?obj.saved:[]).filter(id=>MISSIONS.some(m=>m.id===id)))],hangar:[...new Set((Array.isArray(obj?.hangar)?obj.hangar:[]).filter(id=>SHIPS.some(s=>s.id===id)))]};}catch{return {saved:[],hangar:[]};}}

export function esc(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}

export function routeCategory(hash){if(route(hash)!=="carrieres")return "Tous";const query=String(hash||"").split("?")[1]||"";const match=query.match(/(?:^|&)secteur=(Civil|Militaire)(?:&|$)/);return match?match[1]:"Tous";}

export const DEPARTMENT_LOGOS = Object.freeze({
  "Administration centrale": "./brand/centralAdministration.webp",
  "Académie Primaris": "./brand/primarisAcademy.webp",
  "Exploration": "./brand/exploration.webp",
  "Tourisme": "./brand/touring.webp",
  "Commerce & transport": "./brand/trade.webp",
  "Industrie": "./brand/industry.webp",
  "Sciences": "./brand/sciences.webp",
  "Médecine": "./brand/medicine.webp",
  "Culture & sports": "./brand/culture.webp",
  "État-major": "./brand/staff.webp",
  "Aérospatial": "./brand/aerospatialDepartment.webp",
  "Infanterie de marine": "./brand/infantryDepartment.webp",
  "Logistique": "./brand/logisticsDepartment.webp",
  "Recherche militaire": "./brand/militaryResearchDepartment.webp",
  "Centre de formation": "./brand/militaryTrainingCenter.webp",
  "Médecine militaire": "./brand/militaryMedicineDepartment.webp",
  "Black Ops": "./brand/blackOpsDivision.webp"
});
