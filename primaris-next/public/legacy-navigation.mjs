const legacy=Object.freeze({
 "/civilianCareers":"#/carrieres?secteur=Civil",
 "/explorationDepartment":"#/carrieres?secteur=Civil&departement=explorationDepartment",
 "/militaryHome":"#/exercitus",
 "/militaryMenu":"#/menu-militaire",
 "/militaryCareers":"#/carrieres?secteur=Militaire",
 "/militaryRanks":"#/menu-militaire?section=grades",
 "/militaryFleets":"#/flottes?branche=exercitus",
 "/civilianBulletinBoard":"#/tableau-civil",
 "/militaryBulletinBoard":"#/tableau-militaire",
 "/civilianCrew":"#/equipage",
 "/militaryCrew":"#/equipage?branche=exercitus",
 "/starCitizenEncyclopedia":"#/encyclopedie",
 "/socialNetwork":"#/canaux-membres",
 "/contact":"#/contact",
 "/userPrivateRoom":"#/profil",
 "/userHangar":"#/hangar",
 "/administrationHome":"#/administration",
 "/primarisIngameShop":"#/marche"
});
export function legacyTarget(path){
 return typeof path==="string"&&Object.hasOwn(legacy,path)?legacy[path]:"";
}
const forceMilitary=["exercitus","menu-militaire","tableau-militaire"];
const forceCivil=["accueil","tableau-civil"];
export function legacyBranch(route,hash){
 if(forceMilitary.includes(route))return "exercitus";
 if(forceCivil.includes(route))return "civil";
 const q=new URLSearchParams(String(hash||"").split("?")[1]||"");
 if(route==="carrieres"&&q.get("secteur")==="Civil")return "civil";
 return q.get("branche")==="exercitus"||(route==="carrieres"&&q.get("secteur")==="Militaire")?"exercitus":"civil";
}
const divisionIds=new Set(["infanterie","aerospatiale"]);
const departmentDivisions=Object.freeze({infantryDepartment:"infanterie",aerospatialDepartment:"aerospatiale"});
const divisionRoutes=new Set([
 "exercitus","menu-militaire","tableau-militaire","carrieres","organisation","briefing",
 "encyclopedie","flottes","contact","recrutement","missions","communaute",
 "equipage","operations-membres","canaux-membres","hangar","profil","marche","connexion"
]);
export function militaryDivision(route,hash){
 if(legacyBranch(route,hash)!=="exercitus"||!divisionRoutes.has(route))return "";
 const q=new URLSearchParams(String(hash||"").split("?")[1]||"");
 const department=q.get("departement");
 if(route==="carrieres"&&department)return Object.hasOwn(departmentDivisions,department)?departmentDivisions[department]:"";
 const values=q.getAll("division");
 return values.length===1&&divisionIds.has(values[0])?values[0]:"";
}
export function legacyLinks(branch,division=""){
 const military=branch==="exercitus", query=military?"?branche=exercitus":"";
 const scoped=military&&divisionIds.has(division)?"&division="+division:"";
 const landing=scoped?"?division="+division:"";
 return [
  military?["menu","#/menu-militaire"+landing,"Menu militaire"]:["menu","#/carrieres?secteur=Civil","Départements civils"],
  ["home",military?"#/exercitus"+landing:"#/accueil","Accueil"],
  ["atlas","#/encyclopedie"+query+scoped,"Encyclopédie"],
  ["contact","#/contact"+query+scoped,"Contact"],
  ["account","#/equipage"+query+scoped,"Compte"]
 ];
}

/** Visual routing only; neither branch nor division confers privileges. */
const contextualRoutes=new Set([
 "encyclopedie","flottes","contact","recrutement","missions","communaute",
 "equipage","operations-membres","canaux-membres","hangar","profil","marche","connexion"
]);
export function legacyContextHref(href,branch,division=""){
 if(branch!=="exercitus"||typeof href!=="string")return href;
 const match=/^#\/([a-z-]+)(?:\?([^#]*))?$/.exec(href);
 if(!match)return href;
 const [,route,search]=match,q=new URLSearchParams(search||"");
 const scope=divisionIds.has(division);
 if(q.has("branche")&&q.get("branche")!=="exercitus")return href;
 if(route==="carrieres"&&q.get("secteur")==="Civil")return href;
 if(!contextualRoutes.has(route)&&!(scope&&divisionRoutes.has(route)&&route!=="exercitus"))return href;
 const more=[];
 if(!q.has("branche"))more.push("branche=exercitus");
 if(scope&&!q.has("division")&&!(route==="carrieres"&&q.has("departement")))more.push("division="+division);
 return more.length?"#/"+route+"?"+[search,...more].filter(Boolean).join("&"):href;
}
export function scopeLegacyLinks(root,branch,division=""){
 if(branch!=="exercitus"||!root?.querySelectorAll)return;
 for(const link of root.querySelectorAll('a[href^="#/"]')){
  const current=link.getAttribute("href"), next=legacyContextHref(current,branch,division);
  if(current!==next)link.setAttribute("href",next);
 }
}

const mainAreas={accueil:"home",exercitus:"home",carrieres:"careers","menu-militaire":"careers",flottes:"fleet",missions:"operations",briefing:"operations",recrutement:"recruit"};
export function primaryNavigation(route,hash,{zone="public"}={}){
 const branch=legacyBranch(route,hash),division=militaryDivision(route,hash),military=branch==="exercitus";
 const params=military?"branche=exercitus"+(division?"&division="+division:""):"";
 const entry=(id,path,label,query="")=>({id,label,href:"#/"+path+(query||params?"?"+[query,params].filter(Boolean).join("&"):"")});
 const home={id:"home",href:military?"#/exercitus"+(division?"?division="+division:""):"#/accueil",label:"Accueil"};
 const entries=[home,entry("careers","carrieres","Carrières","secteur="+(military?"Militaire":"Civil")),entry("fleet","flottes","Flotte"),entry("operations","missions","Opérations"),entry("recruit","recrutement","Rejoindre")];
 const landings=[military?"exercitus":"accueil","carrieres","flottes","missions","recrutement"];
 const links=entries.map((item,i)=>({...item,current:zone==="public"&&Object.hasOwn(mainAreas,route)&&mainAreas[route]===item.id?(route===landings[i]?"page":"location"):undefined}));
 const account={...entry("account","equipage","Espace équipage"),current:zone==="crew"?(route==="equipage"?"page":"location"):undefined};
 return {branch,division,links,account};
}
