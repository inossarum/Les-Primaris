const films = Object.freeze({
  civil: {
    title: "Les Primaris · Les métiers du ’verse",
    path: "prima-civil",
    summary: "Embarquement, préparation du fret, extraction et récupération : quatre moments de la vie d’un équipage civil. Montage muet d’extraits officiels de Star Citizen. Ce ne sont pas des sorties enregistrées par la corporation.",
    chapters: [["Embarquer",8],["Préparer le fret",14.75],["Extraire",35.4],["Récupérer",44.7]],
    sources: [
      ["Embarquement et fret · Cargo Empires","https://api.star-citizen.wiki/comm-links/19985"],
      ["Origin 400i", "https://star-citizen.wiki/Datei:Comm-Link_18338_400i_Video.mp4"],
      ["Conteneurs · Wrecks to Riches", "https://robertsspaceindustries.com/en/comm-link/transmission/19565-Star-Citizen-Alpha-322-Wrecks-To-Riches"],
      ["Minage · Alpha 3.19", "https://star-citizen.wiki/Datei:Comm-Link_19250_3.19_Mining.mp4"],
      ["Récupération · Mission Spotlight", "https://api.star-citizen.wiki/comm-links/19386"],
    ],
  },
  military: {
    title: "Exercitus · De l’orbite au sol",
    path: "film-exercitus",
    summary: "Du départ des chasseurs à l’interception en orbite, puis à l’engagement de l’Infanterie au sol. Montage muet d’extraits officiels de Star Citizen. Ce ne sont pas des opérations enregistrées par la corporation.",
    chapters: [["Départ",5],["Interception",21.9],["Infanterie",49]],
    sources: [
      ["Action au sol · Wrecks to Riches","https://robertsspaceindustries.com/en/comm-link/transmission/19565-Star-Citizen-Alpha-322-Wrecks-To-Riches"],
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
  const chapterPanel=dialog.querySelector(".branch-film-chapters");
  let opener, activeHash, pendingSeek=null;
  function flushSeek(){
    if(!dialog.open || pendingSeek===null || !Number.isFinite(video.duration))return;
    video.currentTime=Math.max(0,Math.min(pendingSeek,video.duration-.25));
    pendingSeek=null;
  }
  video.addEventListener("loadedmetadata",flushSeek);
  document.addEventListener("click",event=>{
    const button=event.target.closest?.("[data-branch-film]");
    if (!button || dialog.open || !Object.hasOwn(films,button.dataset.branchFilm)) return;
    const film=films[button.dataset.branchFilm];
    opener=button;
    activeHash=location.hash;
    dialog.querySelector("#branch-film-title").textContent=film.title;
    summary.textContent=film.summary;
    pendingSeek=null;
    chapterPanel.replaceChildren(...film.chapters.map(([name,second])=>{
      const button=document.createElement("button");
      button.type="button";button.className="outline";button.textContent=name;
      button.addEventListener("click",()=>{pendingSeek=second;flushSeek();});
      return button;
    }));
    chapterPanel.hidden=false;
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
    if (dialog.open) {error.hidden=false;video.hidden=true;chapterPanel.hidden=true;pendingSeek=null;}
  });
  window.addEventListener("hashchange",()=>{if (dialog.open && location.hash!==activeHash) dialog.close();});
  dialog.addEventListener("close",()=>{
    pendingSeek=null;chapterPanel.replaceChildren();video.pause();
    video.removeAttribute("src");
    video.removeAttribute("poster");
    video.load();
    if (opener?.isConnected && location.hash===activeHash) opener.focus({preventScroll:true});
    document.dispatchEvent(new Event("branch-film-change"));
  });
}
