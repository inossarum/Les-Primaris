const validShips=new Set(['carrack','cutlass','prospector']);

export function sharedScenario(hash){
 const m=/^#\/(?:accueil|briefing)\?([^#]*)$/.exec(String(hash));
 if(!m)return '';
 const values=new URLSearchParams(m[1]).getAll('sortie');
 return values.length===1&&validShips.has(values[0])?values[0]:'';
}
export function scenarioLink(address,ship){
 if(!validShips.has(ship))return '';
 let source;
 try{source=new URL(address);}catch{return '';}
 if(source.protocol!=='https:'&&source.protocol!=='http:')return '';
 const clean=new URL(source.origin);
 clean.pathname=source.pathname;
 clean.hash='/briefing?sortie='+ship;
 return clean.href;
}
export function formatCrewBrief(scenario,link){
 if(!scenario||!link)return '';
 const {title,kind,name,description,steps}=scenario;
 return [
  'PRIMARIS | Brief d’équipage : '+title,
  kind+' · '+name, '', description, '',
  'À préparer ensemble :',
  ...steps.map((step,i)=>(i+1)+'. '+step), '',
  'Ouvrir le scénario : '+link,
  'Exemple de sortie Star Citizen ; ce brief ne constitue pas une inscription.'
 ].join('\n');
}
