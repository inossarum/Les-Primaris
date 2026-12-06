import {test} from "node:test";
import assert from "node:assert/strict";
import {CURSOR_SHIPS,supportsShipPointer,supportsSalvo} from "./public/ship-cursor.mjs";
import {safeImage} from "./public/ship-media.mjs";
test("Origin 100i and Anvil Arrow resolve to exact fleet images, not substitutes",()=>{
 assert.deepEqual(CURSOR_SHIPS,{civil:"orig-100i",exercitus:"anvl-arrow"});
 for(const slug of Object.values(CURSOR_SHIPS)) assert(new URL(safeImage(slug)).hostname.endsWith("fleetyards.net"));
});
test("Pointer effect is opt-out on reduced motion and unavailable without mouse capabilities",()=>{
 const base={fine:true,hover:true,reduce:false,saveData:false};
 assert(supportsShipPointer(base));
 for(const k of Object.keys(base))assert(!supportsShipPointer({...base,[k]:!base[k]}));
});
test("Salvo is military-only, primary pointer click and without modifiers",()=>{
 const base={branch:"exercitus",pointer:"mouse",primary:true,control:false};
 assert(supportsSalvo(base));
 for(const [k,v] of Object.entries({branch:"civil",pointer:"touch",primary:false,control:true}))assert(!supportsSalvo({...base,[k]:v}));
});
