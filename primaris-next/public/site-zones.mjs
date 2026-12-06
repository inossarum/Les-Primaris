/** UX/module boundaries only. Permissions remain verified by the server, not by this map. */
export const zones=Object.freeze({
 public:Object.freeze({label:"Découvrir les Primaris",routes:Object.freeze(["accueil","organisation","carrieres","flottes","briefing","missions","communaute","encyclopedie","recrutement","exercitus","menu-militaire","contact","connexion"])}),
 crew:Object.freeze({label:"Espace équipage",routes:Object.freeze(["equipage","operations-membres","canaux-membres","hangar","profil","marche","tableau-civil","tableau-militaire"])}),
 admin:Object.freeze({label:"Administration",routes:Object.freeze(["administration"])})
});
export function routeZone(id){return Object.keys(zones).find(zone=>zones[zone].routes.includes(id))||null;}
export function navigationFor(id,links){
 const current=routeZone(id)||"public", pick=zone=>zones[zone].routes.map(k=>links.find(row=>row[0]===k)).filter(Boolean);
 const result=[{label:zones[current].label,links:pick(current)}];
 if(current==="public")result.push({label:"Accès membre",links:links.filter(r=>r[0]==="equipage")});
 if(current==="crew")result.push({label:"Autres espaces",links:links.filter(r=>r[0]==="accueil"||r[0]==="administration")});
 if(current==="admin")result.push({label:"Retour",links:links.filter(r=>r[0]==="equipage")});
 return result;
}
