import {legacyBranch} from "./legacy-navigation.mjs";

const economicAtlas=new Set(["trade","shops","resources"]);
export function activitySector(route,hash){
 return legacyBranch(route,hash)==="exercitus"?"Militaire":"Civil";
}
export function activityExamples(items,route,hash){
 const sector=activitySector(route,hash);
 return items.filter(item=>item.category===sector);
}
export function civilActivityAllowed(route,hash){
 return activitySector(route,hash)==="Civil";
}
export function safeAtlasMode(asked,route,hash){
 return economicAtlas.has(asked.mode)&&!civilActivityAllowed(route,hash)?{mode:"map",code:"",obj:""}:asked;
}
export function militaryBriefing(division=""){
 const tail="branche=exercitus"+(["infanterie","aerospatiale"].includes(division)?"&division="+division:"");
 return `<section class="info" aria-labelledby="exercise-brief"><h2 id="exercise-brief">Briefing Exercitus</h2>
  <p>Retrouvez les exemples de patrouille et d’entraînement avant de préparer une opération d’équipage.</p>
  <div class="actions"><a class="primary" href="#/missions?${tail}">Voir les exemples Exercitus</a>
   <a class="outline" href="#/operations-membres?${tail}">Ouvrir les opérations membres</a></div>
 </section>`;
}
export function militaryRecruitment(division=""){
 const suffix=["infanterie","aerospatiale"].includes(division)?"&division="+division:"";
 return `<section class="recruit-guide-grid" aria-label="Rejoindre l’Exercitus">
  <article class="recruit-guide-panel"><p class="public-kicker">DU CÔTÉ DU SOL</p><h2>Infanterie</h2><p>Découvrez les postes de l’infanterie de marine et la préparation d’une sortie en escouade.</p><a class="outline" href="#/exercitus?division=infanterie">Découvrir l’Infanterie</a></article>
  <article class="recruit-guide-panel"><p class="public-kicker">DU CÔTÉ DU VOL</p><h2>Aérospatiale</h2><p>Découvrez les postes de pilotage et de coordination de l’équipage.</p><a class="outline" href="#/exercitus?division=aerospatiale">Découvrir l’Aérospatiale</a></article>
  <article class="recruit-guide-panel recruit-guide-rsi"><div><h2>Candidatez sur RSI</h2><p>Présentez votre envie de rejoindre l’Exercitus sur la fiche officielle des Primaris. Le site n’envoie rien à votre place.</p></div><a class="primary" href="https://robertsspaceindustries.com/en/orgs/EMGP" target="_blank" rel="noopener noreferrer">Ouvrir la fiche officielle RSI ↗</a></article>
  <div class="actions"><a class="outline" href="#/missions?branche=exercitus${suffix}">Voir les exemples Exercitus</a></div>
 </section>`;
}
