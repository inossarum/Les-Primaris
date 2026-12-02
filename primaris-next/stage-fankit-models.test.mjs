import test from "node:test";import assert from "node:assert/strict";
import {validateModelEntry} from "./stage-fankit-models.mjs";
const item={id:"cutlass",name:"Drake Cutlass Black",sourceFile:"Drake Cutlass Black.ctm",sha256:"a".repeat(64),sourceSha256:"b".repeat(64),bytes:1000,vertices:100,triangles:40};
test("staging accepts catalog identity and exact local filename",()=>assert.equal(validateModelEntry(item).path,"/fankit-models/cutlass.glb"));
test("staging rejects unknown IDs, path traversal and oversized assets",()=>{for(const bad of [{id:"../../api/me"},{id:"unknown-ship"},{bytes:21*1024*1024},{sha256:"bad"}])assert.throws(()=>validateModelEntry({...item,...bad}));});
