import test from "node:test";import assert from "node:assert/strict";
import {buildHoloviewerInventory} from "./holoviewer-inventory.mjs";
const r=buildHoloviewerInventory(),by=id=>r.rows.find(x=>x.id===id);
test("each of the 251 catalog records has one status and 232 source references",()=>{assert.equal(r.rows.length,251);assert.equal(new Set(r.rows.map(x=>x.id)).size,251);assert.equal(r.counts.FANKIT_LOCAL_QUALIFIED,14);assert.equal(r.counts.PUBLIC_CTM_REFERENCE_RIGHTS_PENDING,218);assert.equal(r.counts.NO_LINK_IN_SOURCE,6);assert.equal(r.counts.NOT_LISTED_IN_SOURCE,13);assert.equal(r.transcription.distinctGroupsMatched,215);});
test("reported shared hyperlink does not assert local qualification",()=>{assert.equal(by("fy-drak-cutlass-steel").status,"PUBLIC_CTM_REFERENCE_RIGHTS_PENDING");assert.equal(by("cutlass").referenceGroup,by("fy-drak-cutlass-steel").referenceGroup);});
test("explicit name aliases and distinct unknown variants are separated",()=>{assert.equal(by("fy-crus-mercury-star-runner").sourceLabel,"Mercury");assert.equal(by("fy-rsi-constellation-mk-iv-aquila").sourceLabel,"Constellation Aquila");assert.equal(by("fy-aegs-sabre-raven-ex").status,"NOT_LISTED_IN_SOURCE");assert.equal(by("fy-orig-85x").status,"NO_LINK_IN_SOURCE");});
test("Carrack reference is a candidate, not an authorized integrated model",()=>{assert.equal(by("carrack").status,"PUBLIC_CTM_REFERENCE_RIGHTS_PENDING");assert.equal(by("carrack").sourceURL,"https://media.robertsspaceindustries.com/5d19z1ni409r5/source.ctm");});

import {HOLOVIEWER_CANDIDATES} from "./public/holoviewer-candidates.mjs";
test("published candidate index matches the complete inventory",()=>assert.deepEqual(HOLOVIEWER_CANDIDATES,Object.fromEntries(r.rows.filter(x=>x.status==="PUBLIC_CTM_REFERENCE_RIGHTS_PENDING").map(x=>[x.id,x.sourceLabel]))));
