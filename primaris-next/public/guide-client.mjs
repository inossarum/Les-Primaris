import {legacyContextHref} from "./legacy-navigation.mjs";
const examples=["Comment rejoindre les Primaris ?","Carrières civiles","Carrières militaires","Comment obtenir un diplôme ?","Mon hangar","Calculateur commercial"];
const labels={"documentary":"Recherche documentaire","local-ai":"IA locale — sélection de fiches vérifiées","unknown":"Réponse non documentée","restricted":"Accès limité"};
export function mountGuide(root){
 if(!root)return;
 const panel=root.querySelector("[data-guide-panel]"),form=root.querySelector("form"),input=root.querySelector("textarea"),status=root.querySelector("[data-guide-status]"),output=root.querySelector("[data-guide-output]"),ai=root.querySelector("[data-guide-ai]");
 let controller=null,busy=false;
 const supported=typeof globalThis.LanguageModel?.availability==="function"&&typeof globalThis.LanguageModel?.create==="function";
 ai.disabled=!supported;
 if(!supported)root.querySelector("[data-guide-ai-note]").textContent="IA locale non disponible dans ce navigateur. Recherche documentaire active.";
 function render(result){
  output.replaceChildren();
  const heading=document.createElement("h3");heading.textContent=labels[result.mode]||"Guide documentaire";output.append(heading);
  if(result.detail){const p=document.createElement("p");p.textContent=result.detail;output.append(p);}
  for(const item of result.entries){const article=document.createElement("article"),h=document.createElement("h4"),p=document.createElement("p"),link=document.createElement("a"),source=document.createElement("small");
   h.textContent=item.title;p.textContent=item.text;source.textContent="Source : "+item.source;link.href=legacyContextHref(item.href,document.body.dataset.branch,document.body.dataset.division);link.textContent="Ouvrir cette rubrique →";link.addEventListener("click",()=>{root.open=false;});
   article.append(h,p,source,link);output.append(article);}
 }
 const buttons=root.querySelector("[data-guide-examples]");
 function paintExamples(){buttons.replaceChildren();
 const military=document.body.dataset.branch==="exercitus";
 for(const q of examples.filter(text=>military?!["Carrières civiles","Calculateur commercial"].includes(text):text!=="Carrières militaires")){const b=document.createElement("button");b.type="button";b.className="outline";b.textContent=q;b.addEventListener("click",()=>{input.value=q;input.focus();});buttons.append(b);}}
 paintExamples();
 function cancel(){controller?.abort();}
 window.addEventListener("hashchange",()=>{cancel();output.replaceChildren();input.value="";status.textContent="";paintExamples();});
 root.addEventListener("toggle",()=>{if(!root.open){cancel();output.replaceChildren();input.value="";status.textContent="";}else input.focus({preventScroll:true});});
 root.addEventListener("keydown",ev=>{if(ev.key==="Escape"){ev.preventDefault();root.open=false;root.querySelector("summary").focus();}});
 form.addEventListener("submit",async ev=>{
  ev.preventDefault();if(busy)return;const question=input.value.trim();if(!question)return;
  busy=true;controller=new AbortController();const current=controller,signal=AbortSignal.any([current.signal,AbortSignal.timeout(12000)]);
  const submit=form.querySelector("button[type=submit]");submit.disabled=true;status.textContent="Recherche dans les fiches Primaris…";output.replaceChildren();
  try{const {answerGuide}=await import("./guide.mjs");if(signal.aborted)return;const r=await answerGuide(question,{useAI:supported&&ai.checked,languageModel:supported?globalThis.LanguageModel:undefined,signal,branch:document.body.dataset.branch});if(!current.signal.aborted&&root.open){render(r);status.textContent=r.mode==="documentary"&&ai.checked?"IA locale indisponible ou réponse non validée ; recherche documentaire utilisée.":"Recherche terminée.";}}
  catch{if(root.open)status.textContent="Recherche indisponible. Réessayez sans IA locale.";}
  finally{busy=false;controller=null;submit.disabled=false;input.focus({preventScroll:true});}
 });
}
