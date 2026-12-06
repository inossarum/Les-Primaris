const motion = matchMedia("(prefers-reduced-motion: reduce)");
const accept = [
 ["./brand/origin-400i-en-vol.webm",'video/webm; codecs="vp9"'],
 ["./brand/origin-400i-en-vol.mp4","video/mp4"]
];
let current, detach = () => {};

function refresh() {
 const video = document.querySelector("#view [data-home-video]");
 if (video === current) return;
 detach();
 current = video;
 detach = () => {};
 if (!video) return;
 const hero = video.closest(".home-landing");
 const toggle = hero.querySelector("[data-home-video-toggle]");
 const photoCredit = hero.querySelector(".home-capture-credit");
 const filmCredit = hero.querySelector(".home-video-credit");
 let playWanted = !motion.matches && !navigator.connection?.saveData;
 let errored = false;
 let alive = true;
 let revision = 0;
 const display = (on) => {
  hero.toggleAttribute("data-video-visible",on);
  photoCredit.hidden = on;
  filmCredit.hidden = !on;
  toggle.textContent = errored ? "Vidéo indisponible" : on ? "Mettre la vidéo en pause" : "Lire la vidéo";
 };
 function onError() {errored=true;playWanted=false;toggle.disabled=true;display(false);}
 function sync() {
  const turn = ++revision;
  if (!playWanted || document.hidden || document.getElementById("branch-film-dialog")?.open || errored) {
   video.pause();
   if (!playWanted || !hero.hasAttribute("data-video-visible")) display(false);
   return;
  }
  if (!video.getAttribute("src")) {
   const source = accept.find(([,type])=>video.canPlayType(type))?.[0];
   if (!source) return onError();
   video.src = source;
  }
  video.muted = true;
  video.play().then(()=>{
   if (alive && turn === revision && playWanted && !document.hidden) display(true);
  }).catch(()=>{
   if (alive && turn === revision && !errored) {playWanted=false;display(false);}
  });
 }
 function click() {playWanted=!playWanted;sync();}
 function changed() {if (motion.matches) playWanted=false;sync();}
 toggle.hidden=false;
 toggle.addEventListener("click",click);
 video.addEventListener("error",onError);
 motion.addEventListener("change",changed);
 document.addEventListener("visibilitychange",sync);
 document.addEventListener("branch-film-change",sync);
 detach=()=>{
  alive=false;playWanted=false;revision++;
  motion.removeEventListener("change",changed);
  document.removeEventListener("visibilitychange",sync);
  document.removeEventListener("branch-film-change",sync);
  toggle.removeEventListener("click",click);
  video.removeEventListener("error",onError);
  video.pause();
  video.removeAttribute("src");video.load();
 };
 sync();
}
const view = document.getElementById("view");
if (view) {
 new MutationObserver(refresh).observe(view,{childList:true});
 refresh();
}
