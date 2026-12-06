const motion = matchMedia("(prefers-reduced-motion: reduce)");
const sources = Object.freeze({
  civil:"./brand/prima-civil.mp4",
  military:"./brand/film-exercitus.mp4"
});
let current, detach = () => {};

function refresh() {
 const video = document.querySelector("#view [data-home-video]");
 if (video === current) return;
 detach();
 current = video;
 detach = () => {};
 if (!video || !Object.hasOwn(sources,video.dataset.homeVideo)) return;
 const hero = video.closest(".home-landing");
 const toggle = hero.querySelector("[data-home-video-toggle]");
 const photoCredit = hero.querySelector(".home-capture-credit");
 const filmCredit = hero.querySelector(".home-video-credit");
 let playWanted = !motion.matches && !navigator.connection?.saveData;
 let errored = false;
 let alive = true;
 let inView = !("IntersectionObserver" in window);
 let revision = 0;
 const startAt = video.dataset.homeVideo==="military" ? 10.83 : 0;
 // Seek only on opening the branch; native loop still plays the complete film.
 let opening = startAt>0;
 function onMetadata() {
  if (opening && Number.isFinite(video.duration) && startAt < video.duration) video.currentTime=startAt;
  else opening=false;
 }
 function onSeeked() {
  if (!opening) return;
  opening=false;
  if (alive && playWanted && inView && !document.hidden && !video.paused) display(true);
 }
 const display = (on) => {
  hero.toggleAttribute("data-video-visible",on);
  photoCredit.hidden = on;
  filmCredit.hidden = !on;
  toggle.textContent = errored ? "Vidéo indisponible" : on ? "Mettre la vidéo en pause" : "Lire la vidéo";
 };
 function onError() {errored=true;playWanted=false;toggle.disabled=true;display(false);}
 function sync() {
  const turn = ++revision;
  if (!playWanted || document.hidden || !inView || errored) {
   video.pause();
   if (!playWanted || !hero.hasAttribute("data-video-visible")) display(false);
   return;
  }
  if (!video.getAttribute("src")) {
   if (!video.canPlayType("video/mp4")) return onError();
   video.src = sources[video.dataset.homeVideo];
  }
  video.muted = true;
  video.play().then(()=>{
   if (!opening && alive && turn === revision && playWanted && inView && !document.hidden) display(true);
  }).catch(()=>{
   if (alive && turn === revision && !errored) {playWanted=false;display(false);}
  });
 }
 function click() {playWanted=!playWanted;inView=true;sync();}
 function changed() {if (motion.matches) playWanted=false;sync();}
 const visibility = "IntersectionObserver" in window ? new IntersectionObserver(([entry])=>{
   inView=entry.isIntersecting;sync();
 },{threshold:0}) : null;
 toggle.hidden=false;
 toggle.addEventListener("click",click);
 video.addEventListener("error",onError);
 video.addEventListener("loadedmetadata",onMetadata,{once:true});
 video.addEventListener("seeked",onSeeked);
 motion.addEventListener("change",changed);
 document.addEventListener("visibilitychange",sync);
 visibility?.observe(hero);
 detach=()=>{
  alive=false;playWanted=false;revision++;
  visibility?.disconnect();
  motion.removeEventListener("change",changed);
  document.removeEventListener("visibilitychange",sync);
  toggle.removeEventListener("click",click);
  video.removeEventListener("error",onError);
  video.removeEventListener("loadedmetadata",onMetadata);
  video.removeEventListener("seeked",onSeeked);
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
