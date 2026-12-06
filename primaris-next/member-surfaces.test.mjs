import test from "node:test";
import assert from "node:assert/strict";
import {memberSurface} from "./public/member-surfaces.mjs";
import {legacyContextHref,primaryNavigation} from "./public/legacy-navigation.mjs";

const routes=["operations-membres","canaux-membres","profil","hangar"];
const hrefs=html=>[...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);

// Failure-first: no accidental feature mount, role, or markup injection.
test("unknown/public/profile/hangar routes are not intercepted by the member surface",()=>{
 for(const id of ["accueil","administration","profil","hangar","__proto__","constructor","toString","<script>",undefined])assert.equal(memberSurface(id),null);
});
test("invalid and duplicate branch query does not create an operational sector or inject HTML",()=>{
 for(const query of ["branche=admin","branche=civil&branche=exercitus","branche=%3Cscript%3E","branche=__proto__"]){
  const hash="#/operations-membres?"+query;
  const surface=memberSurface("operations-membres",hash);
  assert.equal(surface.title,"Opérations de l’équipage");
  assert.doesNotMatch(surface.html,/<script|branche=admin|__proto__/);
  let received="not called";
  surface.launch((id,_loader,mount)=>{if(id==="operations-live")mount({mountOperations(_root,branch){received=branch;}},{});},hash);
  assert.equal(received,null);
 }
});
test("hub stays usable without a session or feature loader",()=>{
 const hub=memberSurface("equipage");
 hub.launch(()=>assert.fail("hub must not mount remote clients"));
 assert.deepEqual(hrefs(hub.html),routes.map(id=>"#/"+id));
 assert.match(hub.html,/Compte serveur/);
 assert.match(hub.html,/Brouillon local/);
 assert.match(hub.html,/aucun transfert automatique/i);
});
test("the four task links have distinguishable action-oriented names",()=>{
 const html=memberSurface("equipage").html;
 for(const [id,label] of [["operations-membres","Ouvrir les opérations"],["canaux-membres","Ouvrir les messages"],["profil","Ouvrir mon dossier"],["hangar","Ouvrir mon hangar"]]){
  assert.ok(html.includes('href="#/'+id+'">'+label+'</a>'),id);
 }
});
test("remote screens provide a return and a dossier recovery link before mount",()=>{
 for(const id of routes.slice(0,2)){
  const surface=memberSurface(id);
  assert.deepEqual(hrefs(surface.html),["#/equipage","#/profil"]);
  assert.ok(surface.html.indexOf('href="#/equipage"')<surface.html.indexOf('class="trade-panel remote-member"'));
  assert.match(surface.html,/compte/i);
  assert.match(surface.html,/brouillon local/i);
 }
});
test("civil and military links round-trip using existing contextual navigation",()=>{
 for(const branch of ["civil","exercitus"]){
  for(const division of ["","infanterie","aerospatiale"]){
   const suffix=branch==="exercitus"?"?branche=exercitus"+(division?"&division="+division:""):"";
   for(const route of routes){
    const outbound=legacyContextHref("#/"+route,branch,division);
    assert.equal(outbound,"#/"+route+suffix);
    const nav=primaryNavigation(route,outbound,{zone:"crew"});
    assert.equal(nav.account.href,"#/equipage"+suffix);
    assert.equal(nav.account.current,"location");
    if(routes.slice(0,2).includes(route))assert.equal(legacyContextHref(hrefs(memberSurface(route,outbound).html)[0],branch,division),nav.account.href);
   }
  }
 }
});
test("remote mount contracts unchanged, with the selected operational branch passed through",()=>{
 for(const branch of ["civil","exercitus"]){
  const hash="#/operations-membres?branche="+branch;
  const operations=memberSurface("operations-membres",hash);
  const calls=[];
  operations.launch((id,loader,callback)=>{
   assert.equal(typeof loader,"function");
   calls.push(id);
   if(id==="operations-live")callback({mountOperations(_root,selected){assert.equal(selected.key,branch);}},{});
   else callback({mountAcademy(){}},{});
  },hash);
  assert.deepEqual(calls,["operations-live","academy-live"]);
  assert.equal(operations.title,branch==="civil"?"Opérations civiles":"Opérations de l’Exercitus");
 }
 const calls=[];
 memberSurface("canaux-membres").launch((id,loader,callback)=>{
  assert.equal(typeof loader,"function");calls.push(id);
  callback(id==="communication-live"?{mountCrewChat(){}}:{mountCommunity(){}},{});
 });
 assert.deepEqual(calls,["communication-live","community-live"]);
});
