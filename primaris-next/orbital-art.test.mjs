import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const art=name=>readFileSync(new URL("./public/"+name+".svg",import.meta.url),"utf8");
const legacy=/<g transform="translate\([^"]+"[^>]*><path d="M-(?:240|225)[^"]+"/;
for(const name of ["frontier","fleet","colony","horizon"]){
 test(name+" environment does not embed the old fictional hull",()=>{
  const svg=art(name);assert.ok(svg.startsWith("<svg ")&&svg.endsWith("</svg>"));assert.ok(!legacy.test(svg),name);
  assert.ok(!/<(?:script|foreignObject|animate)\b|\b(?:href|src)\s*=\s*["'](?:https?:|\/\/)/i.test(svg),"environment must remain static and local");
 });
}
test("fleet fallback never pretends to be a real station",()=>{assert.ok(!art("fleet").includes('id="orbital-station"'));});
