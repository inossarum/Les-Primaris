const branches=Object.freeze({
 civil:Object.freeze({key:"civil",sector:"Civil",label:"Opérations civiles"}),
 exercitus:Object.freeze({key:"exercitus",sector:"Militaire",label:"Opérations de l’Exercitus"})
});
export function operationBranch(hash){
 const v=new URLSearchParams(String(hash).split("?")[1]||"").getAll("branche");
 return v.length===1&&Object.hasOwn(branches,v[0])?branches[v[0]]:null;
}
