import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mountMemberLoginPortal } from "./public/member-login-portal.mjs";

test("the pending site-owned portal does not impersonate a working login", () => {
  const root = { innerHTML: "" };
  mountMemberLoginPortal(root);
  assert.match(root.innerHTML, /<h1 id="prim-login-title" tabindex="-1">Connexion<\/h1>/);
  assert.match(root.innerHTML, /Connexion au site inactive/);
  assert.match(root.innerHTML, /ne crée pas de compte et n’ouvre pas la messagerie/);
  assert.doesNotMatch(root.innerHTML, /<form|<input|<button|\/api\/|\/cdn-cgi\/|cloudflareaccess|firebase/i);
  assert.deepEqual([...root.innerHTML.matchAll(/href="([^"]+)"/g)].map(([,href])=>href), ["#/accueil"]);
});
test("mount is inert when not routed and does not request the network or storage", () => {
  assert.doesNotThrow(() => mountMemberLoginPortal(null));
  const module = readFileSync(new URL("./public/member-login-portal.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(module, /fetch\(|localStorage|sessionStorage|document\.cookie|location\.assign/);
});
