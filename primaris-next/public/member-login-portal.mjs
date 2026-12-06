/*
 * Native Primaris sign-in has not been configured. The preview's Cloudflare
 * Access boundary is not a Primaris account. Do not fetch /api/me here, redirect
 * to Access, or render credential inputs until a site-owned endpoint exists.
 */
const portal = `
<section class="prim-login" aria-labelledby="prim-login-title">
  <div class="prim-login__intro">
    <p class="prim-login__eyebrow">LES PRIMARIS · ACCÈS ÉQUIPAGE</p>
    <h1 id="prim-login-title" tabindex="-1">Connexion</h1>
    <p>Un portail de compte pour retrouver votre équipage, vos sorties et vos messages.</p>
  </div>
  <div class="prim-login__panel" aria-labelledby="prim-login-status">
    <p class="prim-login__badge">Préversion</p>
    <h2 id="prim-login-status">Connexion au site inactive</h2>
    <p>Vous ne pouvez pas encore vous connecter à un compte Primaris ici. Cette page ne demande ni identifiant ni mot de passe.</p>
    <p>L’accès à la préversion ne crée pas de compte et n’ouvre pas la messagerie.</p>
    <nav class="prim-login__actions" aria-label="Quitter le portail de connexion">
      <a href="#/accueil">Revenir à l’accueil</a>
    </nav>
  </div>
</section>`;

export function mountMemberLoginPortal(root) {
  if (root) root.innerHTML = portal;
}
