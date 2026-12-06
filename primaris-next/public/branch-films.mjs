const films = Object.freeze({
  civil: {
    title: "Les Primaris · Les métiers du ’verse",
    path: "prima-civil",
    summary: "Un départ en Origin 400i, des conteneurs sur un quai, du minage au sol et de la récupération d’épaves. Extraits officiels de Star Citizen, sans son. Ce ne sont pas des sorties enregistrées par la corporation.",
    sources: [
      ["Origin 400i", "https://star-citizen.wiki/Datei:Comm-Link_18338_400i_Video.mp4"],
      ["Conteneurs · Wrecks to Riches", "https://robertsspaceindustries.com/en/comm-link/transmission/19565-Star-Citizen-Alpha-322-Wrecks-To-Riches"],
      ["Minage · Alpha 3.19", "https://star-citizen.wiki/Datei:Comm-Link_19250_3.19_Mining.mp4"],
      ["Récupération · Mission Spotlight", "https://api.star-citizen.wiki/comm-links/19386"],
    ],
  },
  military: {
    title: "Exercitus · De l’orbite au sol",
    path: "film-exercitus",
    summary: "Des chasseurs Scorpius en rase-mottes, des interceptions en orbite et un engagement au sol. Extraits officiels de Star Citizen, sans son. Ce ne sont pas des opérations enregistrées par la corporation.",
    sources: [
      ["Scorpius · bande-annonce RSI", "https://star-citizen.wiki/Datei:Comm-Link_18631_Scorpius_Trailer.mp4"],
      ["Scorpius Antares · RSI", "https://api.star-citizen.wiki/comm-links/18934"],
      ["Infanterie · Alpha 3.19", "https://api.star-citizen.wiki/comm-links/19250"],
    ],
  },
});
const dialog=document.getElementById("branch-film-dialog");
if (dialog && typeof dialog.showModal === "function") {
  const video=dialog.querySelector("video"), summary=dialog.querySelector("#branch-film-summary");
  const error=dialog.querySelector("[data-film-error]");
  let opener, activeHash;
  document.addEventListener("click",event=>{
    const button=event.target.closest?.("[data-branch-film]");
    if (!button || dialog.open || !Object.hasOwn(films,button.dataset.branchFilm)) return;
    const film=films[button.dataset.branchFilm];
    opener=button;
    activeHash=location.hash;
    dialog.querySelector("#branch-film-title").textContent=film.title;
    summary.textContent=film.summary;
    const sources=film.sources.map(([label,href])=>{
      const li=document.createElement("li"), link=document.createElement("a");
      link.textContent=label;link.href=href;link.target="_blank";link.rel="noopener noreferrer";li.append(link);return li;
    });
    dialog.querySelector("ul").replaceChildren(...sources);
    dialog.querySelector("details").open=false;
    error.hidden=true;
    video.hidden=false;
    video.poster="./brand/"+film.path+".webp";
    video.src="./brand/"+film.path+".mp4";
    video.muted=true;
    dialog.showModal();
    document.dispatchEvent(new Event("branch-film-change"));
    video.play().catch(()=>{});
  });
  video.addEventListener("error",()=>{
    if (dialog.open) {error.hidden=false;video.hidden=true;}
  });
  window.addEventListener("hashchange",()=>{if (dialog.open && location.hash!==activeHash) dialog.close();});
  dialog.addEventListener("close",()=>{
    video.pause();
    video.removeAttribute("src");
    video.removeAttribute("poster");
    video.load();
    if (opener?.isConnected && location.hash===activeHash) opener.focus({preventScroll:true});
    document.dispatchEvent(new Event("branch-film-change"));
  });
}
