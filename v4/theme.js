/* ALHIDAA V4 — one appearance preference shared by the landing and article pages. */
(()=>{
 "use strict";
 const KEY="alhidaa_theme",PREFS="alhidaa_preferences_v1",allowed=new Set(["day","night","auto"]);
 const media=window.matchMedia?.("(prefers-color-scheme: dark)");
 let memory="day";
 function preferences(){
  try{const p=JSON.parse(localStorage.getItem(PREFS)||"{}");return p&&typeof p==="object"&&!Array.isArray(p)?p:{}}catch{return {}}
 }
 function getMode(){
  try{const saved=localStorage.getItem(KEY);if(allowed.has(saved))return saved;
   const legacy=preferences().themeMode;if(allowed.has(legacy))return legacy;
  }catch{return memory}
  return "day";
 }
 function isDay(mode){return mode==="day"||(mode==="auto"&&!media?.matches)}
 function refresh(){
  const mode=getMode(),day=isDay(mode),root=document.documentElement;
  memory=mode;root.dataset.alhidaaTheme=day?"day":"night";root.dataset.alhidaaThemeMode=mode;root.style.colorScheme=day?"only light":"only dark";
  document.body?.classList.toggle("day",day);
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=day?"#e9ebf0":"#11141d";
  const button=document.getElementById("theme"),fr=root.lang==="fr";
  if(button){
   button.textContent=day?(fr?"◑ Clair":"◑ نهاري"):(fr?"◐ Sombre":"◐ ليلي");
   button.setAttribute("aria-pressed",String(!day));
   button.setAttribute("aria-label",day?(fr?"Activer le mode sombre":"تفعيل الوضع الليلي"):(fr?"Activer le mode clair":"تفعيل الوضع النهاري"));
  }
  const setting=document.querySelector('[data-pref="themeMode"]');if(setting)setting.value=mode;
  return mode;
 }
 function setMode(mode){
  if(!allowed.has(mode))return getMode();
  memory=mode;
  try{localStorage.setItem(KEY,mode);const p=preferences();p.themeMode=mode;localStorage.setItem(PREFS,JSON.stringify(p))}catch{}
  return refresh();
 }
 function bind(){
  const button=document.getElementById("theme");
  if(button&&!button.dataset.themeBound){
   button.dataset.themeBound="true";
   button.addEventListener("click",()=>setMode(isDay(getMode())?"night":"day"));
  }
  refresh();
 }
 window.AlhidaaTheme=Object.freeze({getMode,setMode,refresh});
 refresh();
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bind,{once:true});else bind();
 window.addEventListener("pageshow",refresh);
 window.addEventListener("storage",event=>{if(event.key===KEY||event.key===PREFS||event.key===null)refresh()});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
 if(media?.addEventListener)media.addEventListener("change",()=>{if(getMode()==="auto")refresh()});
 else if(media?.addListener)media.addListener(()=>{if(getMode()==="auto")refresh()});
})();
