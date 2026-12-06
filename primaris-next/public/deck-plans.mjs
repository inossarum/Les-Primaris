import {esc} from "./model-core.mjs";

const decks = [
  ["5", "Passerelle"], ["4", "Tourelles supérieures"], ["3", "Pont principal"],
  ["2", "Hangar supérieur"], ["1", "Hangar"], ["0", "Pont MPUV"],
];
const variants = new Map([["P", "Idris-P"], ["M", "Idris-M"]]);
const deckNames = new Map(decks);
const ship = "idris";

export function deckPlanState(hash) {
  const params = new URLSearchParams(String(hash || "").split("?")[1] || "");
  if (!params.has("plan")) return null;
  if (params.getAll("plan").length !== 1 || params.get("plan") !== ship) return {available:false};
  const deck = params.get("deck") ?? "3";
  const variant = params.get("variant") ?? "P";
  if (params.getAll("deck").length > 1 || params.getAll("variant").length > 1 ||
      !deckNames.has(deck) || !variants.has(variant)) return {available:false};
  return {available:true, deck, variant};
}
export function deckPlanHref(deck="3", variant="P") {
  return deckNames.has(deck) && variants.has(variant) ?
    "#/flottes?plan=idris&deck="+deck+"&variant="+variant : null;
}
export function deckPlanSource(deck, variant) {
  return deckPlanHref(deck, variant) ? "https://maps.adi.sc/?ship=idris&deck="+deck+"&variant="+variant : null;
}
export function deckPlanShipLink(shipId) {
  const variant=shipId==="fy-aegs-idris-p"?"P":shipId==="fy-aegs-idris-m"?"M":null;
  return variant ? deckPlanHref("3",variant) : null;
}
export function renderDeckPlans(state) {
  if (!state?.available) return `<section class="info" aria-labelledby="deck-plan-status">
    <h2 id="deck-plan-status">Plan indisponible</h2><p>Ce vaisseau, cette variante ou ce pont n’est pas référencé dans cette préversion.</p>
    <a class="outline" href="${esc(deckPlanHref())}">Ouvrir l’Idris-P, pont 03</a> <a class="outline" href="#/flottes">Retour aux flottes</a>
  </section>`;
  const {deck,variant}=state, number=deck.padStart(2,"0");
  const button=(href,label,current)=>`<a class="${current?"primary":"outline"}" href="${esc(href)}"${current?' aria-current="true"':""}>${esc(label)}</a>`;
  return `<section class="trade-panel" aria-labelledby="deck-plan-heading">
    <div class="eyebrow">AEGIS DYNAMICS · INDEX DE BORD</div>
    <h2 id="deck-plan-heading">${variants.get(variant)} · Pont ${number}</h2><p>${deckNames.get(deck)}</p>
    <nav aria-label="Variante du vaisseau"><h3>Variante</h3><div class="actions">${[...variants].map(([id,label])=>button(deckPlanHref(deck,id),label,id===variant)).join("")}</div></nav>
    <nav aria-label="Pont du vaisseau"><h3>Pont</h3><div class="actions">${decks.map(([id,label])=>button(deckPlanHref(id,variant),id.padStart(2,"0")+" · "+label,id===deck)).join("")}</div></nav>
    <div class="info"><p>Le plan interactif est hébergé par Atlas Defense Industries (ADI). Primaris référence les ponts et leurs liens, sans reproduire la carte.</p>
    <div class="actions"><a class="primary" data-external-deck-plan href="${esc(deckPlanSource(deck,variant))}" target="_blank" rel="noopener noreferrer">Ouvrir le plan 3D chez ADI ↗</a><a class="outline" href="#/flottes">Retour aux flottes</a></div>
    <p>Pour partager le pont et la variante sélectionnés, copiez l’adresse de cette page.</p></div>
  </section>`;
}
