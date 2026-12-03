import test from "node:test";
import assert from "node:assert/strict";
import {stationScene} from "./public/space-traffic.mjs";
const expected={"accueil":"Seraphim Station","organisation":"Everus Harbor","carrieres":"Port Tressler","flottes":"Seraphim Station","missions":"Everus Harbor","hangar":"Port Tressler","marche":"Baijini Point","communaute":"Baijini Point"};
for(const [route,name] of Object.entries(expected))test(route+" displays its exact game station",()=>{const s=stationScene(route);assert.equal(s?.name,name);assert.ok(s.planet&&s.credit);assert.match(s.image,/^https:\/\/(?:media\.starcitizen\.tools|cdn\.star-citizen\.wiki)\//);assert.match(s.source,/^https:\/\/(?:starcitizen\.tools|star-citizen\.wiki)\//);assert.ok(Object.isFrozen(s));});
test("quiet and unknown routes do not fetch station photos",()=>{for(const r of ["profil","administration","encyclopedie","unknown","__proto__","constructor",null])assert.equal(stationScene(r),null);});
