/* ALHIDAA Analytics: anonymous daily-session measurement; no cookies or raw URLs. */
(()=>{
 "use strict";
 const endpoint="https://alhidaa-analytics.salehmedlemin125.workers.dev/collect";
 const origin="https://alhidaa-v4.pages.dev";
 const optKey="alhidaa_analytics_optout";
 const path=location.pathname.replace(/\/+$/,"").replace(/\.html$/,"");
 const page=path===""||path==="/index"?"home":path==="/article"?"article":path==="/space"?"space":path==="/research"?"research":path==="/essay-1956"?"essay":null;
 const lang=()=>document.documentElement.lang==="fr"?"fr":"ar";
 function addPrivacy(){
  const foot=document.querySelector("footer");if(!foot||foot.querySelector("[data-alhidaa-privacy]"))return;
  const a=document.createElement("a");a.href="./privacy.html";a.dataset.alhidaaPrivacy="";a.dataset.ar="الخصوصية والإحصاءات";a.dataset.fr="Confidentialité et statistiques";a.textContent=a.dataset[lang()];a.style.cssText="display:inline-block;font-size:11px;text-decoration:underline;text-underline-offset:3px;margin-inline:6px;color:inherit";
  foot.append(a);new MutationObserver(()=>{a.textContent=a.dataset[lang()]}).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
 }
 addPrivacy();
 const off=()=>{try{return localStorage.getItem(optKey)==="1"||navigator.globalPrivacyControl===true||navigator.doNotTrack==="1"||window.doNotTrack==="1"}catch{return true}};
 if(location.origin!==origin||!page||off()||!crypto.randomUUID)return;
 function getSource(){
  try{
   if(!document.referrer)return "direct";
   let h=new URL(document.referrer).hostname.toLowerCase();
   if(h==="alhidaa-v4.pages.dev")return "internal";
   if(/(^|\.)google\.[a-z.]+$|(^|\.)bing\.com$|(^|\.)duckduckgo\.com$|(^|\.)search\.yahoo\.com$/.test(h))return "search";
   if(/(^|\.)facebook\.com$|(^|\.)fb\.com$/.test(h))return "facebook";
   if(/(^|\.)instagram\.com$/.test(h))return "instagram";
   if(/(^|\.)(x\.com|twitter\.com|t\.co)$/.test(h))return "x";
   if(/(^|\.)(whatsapp\.com|wa\.me)$/.test(h))return "whatsapp";
   if(/(^|\.)tiktok\.com$/.test(h))return "tiktok";
   return "other";
  }catch{return "direct"}
 }
 const safeId=/^[a-zA-Z0-9_-]{1,120}$/;
 function fromUrl(value=location.href){try{const u=new URL(value,location.href);if(u.origin!==origin)return "";const id=u.searchParams.get("id")||"";return safeId.test(id)?id:""}catch{return ""}}
 let session=null;
 function getSession(){
  const now=Date.now();try{if(!session)session=JSON.parse(sessionStorage.getItem("alhidaa_analytics_session")||"null")}catch{}
  if(!session||typeof session.sid!=="string"||!Number.isFinite(session.last)||now-session.last>30*60000){session={sid:crypto.randomUUID(),last:now,source:getSource()}}
  session.last=now;try{sessionStorage.setItem("alhidaa_analytics_session",JSON.stringify(session))}catch{}
  return session;
 }
 function send(kind,extra={}){
  if(off())return;
  try{
   const session=getSession();
   const payload={eid:crypto.randomUUID(),sid:session.sid,kind,page,lang:lang(),source:session.source,article:fromUrl(),...extra};
   fetch(endpoint,{method:"POST",body:JSON.stringify(payload),headers:{"Content-Type":"text/plain;charset=UTF-8"},credentials:"omit",cache:"no-store",keepalive:true,referrerPolicy:"no-referrer"}).catch(()=>{});
  }catch{}
 }
 let started=false,last=0,elapsed=0;
 function start(){
  if(started||off()||document.visibilityState!=="visible")return;
  if(document.querySelector("#alhidaaLanguageGate[open]"))return;
  started=true;last=performance.now();send("view");
 }
 function tally(){
  const now=performance.now();
  if(last>0)elapsed+=Math.max(0,Math.min(125000,now-last));
  last=0;
  const seconds=Math.floor(elapsed/1000);if(seconds>=5){send("engaged",{seconds:Math.min(125,seconds)});elapsed=0;}
 }
 function resume(){start();if(started&&document.visibilityState==="visible"&&!last)last=performance.now()}
 const gate=document.getElementById("alhidaaLanguageGate");
 if(gate)gate.addEventListener("close",resume,{once:true});
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")tally();else resume()});
 window.addEventListener("pagehide",tally);
 window.addEventListener("pageshow",resume);
 setInterval(()=>{if(started&&document.visibilityState==="visible"){tally();last=performance.now()}},90000);
 // Record affirmative actions only. An undo is not a new like or save.
 document.addEventListener("click",e=>{
  if(!started||off()||!(e.target instanceof Element))return;
  const reaction=e.target.closest("#reactLike,#reactDislike,#reactSave:not([data-reader-choice])");
  if(reaction){const types={reactLike:"like",reactDislike:"dislike",reactSave:"save"};setTimeout(()=>{if(reaction.getAttribute("aria-pressed")==="true")send(types[reaction.id])},0);return}
  const star=e.target.closest("[data-star]");if(star&&star.closest("#stars,#storyRating")){const selected=star.closest("#storyRating")?document.querySelector("#stage .card.is-active"):null;send("rating",{rating:Number(star.dataset.star),article:selected?fromUrl(selected.href||""):fromUrl()});return}
  const share=e.target.closest(".ah-sharing [data-ah=copy],.ah-sharing [data-ah=share],.ah-sharing [data-ah=shareImage],.ah-sharing [data-ah=download],.ah-sharing .ah-platform");
  if(share){const field=share.closest(".ah-sharing")?.querySelector("[data-ah=linkField]");send("share",{article:fromUrl(field?.value||location.href)});}
 },true);
 document.addEventListener("alhidaa-reader-choice",e=>{
  if(!started||off()||page!=="article")return;
  const k=e.detail?.kind;if(!["helpful","clarification","save","new_information","deeper_understanding","more_details"].includes(k))return;
  const id=typeof e.detail?.article==="string"&&safeId.test(e.detail.article)?e.detail.article:fromUrl();
  send(k,{article:id});
 });
 document.addEventListener("alhidaa-native-share",()=>{if(started&&!off()&&page==="article")send("share")});
 resume();
})();