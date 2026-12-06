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
export function legacyLinks(branch){
 const military=branch==="exercitus", query=military?"?branche=exercitus":"";
 return [
  military?["menu","#/menu-militaire","Menu militaire"]:["menu","#/carrieres?secteur=Civil","Départements civils"],
  ["home",military?"#/exercitus":"#/accueil","Accueil"],
  ["atlas","#/encyclopedie"+query,"Encyclopédie"],
  ["contact","#/contact"+query,"Contact"],
  ["account","#/equipage"+query,"Compte"]
 ];
}

/** Preserve navigation chrome only. These query parameters never grant a permission. */
const contextualRoutes=new Set([
 "encyclopedie","flottes","contact","recrutement","missions","communaute",
 "equipage","operations-membres","canaux-membres","hangar","profil","marche"
]);
export function legacyContextHref(href,branch){
 if(branch!=="exercitus"||typeof href!=="string")return href;
 const match=/^#\/([a-z-]+)(?:\?([^#]*))?$/.exec(href);
 if(!match||!contextualRoutes.has(match[1]))return href;
 if(new URLSearchParams(match[2]||"").has("branche"))return href;
 return "#/"+match[1]+"?"+(match[2]?match[2]+"&":"")+"branche=exercitus";
}
export function scopeLegacyLinks(root,branch){
 if(branch!=="exercitus"||!root?.querySelectorAll)return;
 for(const link of root.querySelectorAll('a[href^="#/"]')){
  const current=link.getAttribute("href"), next=legacyContextHref(current,branch);
  if(current!==next)link.setAttribute("href",next);
 }
}

