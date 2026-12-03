import test from 'node:test';
import assert from 'node:assert/strict';
import {mountShip3d} from './public/ship-3d-client.mjs';
import {SHIP_3D_EVIDENCE,describeShip3dAvailability} from './public/ship-3d-availability.mjs';
import {SHIP_MODELS} from './public/ship-3d-index.mjs';
import {HOLOVIEWER_CANDIDATES} from './public/holoviewer-candidates.mjs';

// A deliberately small DOM double. This is a module integration regression,
// not a browser, renderer, performance, or device qualification.
function element(){return {hidden:true,textContent:'',children:[],events:{},
 addEventListener(type,fn){this.events[type]=fn},setAttribute(){},
 append(...nodes){this.children.push(...nodes)},replaceChildren(){this.children=[];this.textContent=''},
 querySelectorAll(){return []}};}
function harness(id){
 const nodes=new Map();
 const panel={...element(),isConnected:true,querySelector(selector){if(!nodes.has(selector))nodes.set(selector,element());return nodes.get(selector)}};
 const dialog={...element(),open:true};
 mountShip3d(panel,dialog,id);
 return {panel,dialog,nodes};
}
function close(h){h.dialog.events.close();assert.equal(h.nodes.get('[data-ship3d-stage]').children.length,0);}

test('metadata-only viewer integration stays fail closed and never fetches a GLB',async t=>{
 // A release-stage index is intentionally outside this source-only suite.
 assert.equal(Object.keys(SHIP_MODELS).length,0);
 const oldDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
 const oldFetch=globalThis.fetch;let fetches=0;
 Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:element}});
 globalThis.fetch=()=>{fetches++;throw Error('Unexpected metadata-only fetch');};
 try{
  await t.test('unknown and inherited IDs fail closed',()=>{
   for(const id of ['constructor','toString','__proto__','unknown',null]){
    const h=harness(id),a=h.nodes.get('[data-ship3d-availability]');assert.equal(a.hidden,false);assert.match(a.textContent,/inconnu/);close(h);
   }
  });
  await t.test('all 251 actual catalogue IDs show non-integrated labels',()=>{
   assert.equal(Object.keys(SHIP_3D_EVIDENCE).length,251);
   for(const id of Object.keys(SHIP_3D_EVIDENCE)){
    const h=harness(id),a=h.nodes.get('[data-ship3d-availability]');assert.equal(a.hidden,false,id);assert.equal(a.textContent,describeShip3dAvailability(id),id);assert.match(a.textContent,/non intégré|Aucun modèle intégré/);close(h);
   }
  });
  await t.test('reference links do not imply integrated geometry',()=>{
   const id=Object.keys(HOLOVIEWER_CANDIDATES)[0];assert.ok(id);
   const h=harness(id),source=h.nodes.get('[data-ship3d-source]');assert.match(source.textContent,/non intégré/);assert.equal(source.children.length,2);assert.equal(source.children[1].rel,'noopener noreferrer');close(h);
  });
  assert.equal(fetches,0);
 }finally{
  globalThis.fetch=oldFetch;
  if(oldDocument)Object.defineProperty(globalThis,'document',oldDocument);else delete globalThis.document;
 }
});
