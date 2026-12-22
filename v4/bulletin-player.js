/* ALHIDAA: a compact, user-initiated spoken digest of published stories. */
function makeBulletinItems(source,lead,language,now,publishedAt,isReport){
 const ar=language!=="fr",seen=new Set(),selected=[];
 const add=story=>{if(!story)return;const key=story.id||story.title;if(!key||seen.has(key))return;
  const title=String(ar?story.title||"":story.titleFr||"").trim();
  // Never read an Arabic-only story using a French voice, or invent a translation.
  if(!title)return;
  const primarilyArabic=text=>(text.match(/[\u0600-\u06ff]/g)||[]).length>(text.match(/[A-Za-zÀ-ÿ]/g)||[]).length;
  if(!ar&&primarilyArabic(title))return;
  const excerpt=String(ar?story.desc||"":story.descFr||"").trim(),desc=!ar&&primarilyArabic(excerpt)?"":excerpt;
  seen.add(key);selected.push({title,text:[title,desc].filter(Boolean).join(". ")});
 };
 add(lead);
 const recent=source.filter(s=>s!==lead&&publishedAt(s)>now-20*3600000&&publishedAt(s)<=now).sort((a,b)=>Number(isReport(a))-Number(isReport(b))||publishedAt(b)-publishedAt(a));
 for(const story of recent){if(selected.length>=4)break;add(story)}
 return selected;
}
function initBulletinPlayer(root,options){
 if(!root)return null;
 const engine=options.engine===undefined?window.speechSynthesis:options.engine;
 const Utterance=options.Utterance===undefined?window.SpeechSynthesisUtterance:options.Utterance;
 const toggle=root.querySelector("[data-bulletin-toggle]"),stopButton=root.querySelector("[data-bulletin-stop]"),status=root.querySelector("[data-bulletin-status]"),progress=root.querySelector("[data-bulletin-progress]"),fill=root.querySelector("[data-bulletin-fill]");
 let state=engine&&Utterance?"idle":"unavailable",queue=[],part=0,fraction=0,current=null,generation=0,watchdog=null;
 let language=options.language();
 const words=()=>language==="fr"?{
  idle:"Résumé audio · lecture automatique",loading:"Préparation…",playing:"Lecture",paused:"En pause",done:"Résumé terminé",error:"Audio indisponible · réessayez",empty:"Aucune actualité disponible",unavailable:"Lecture audio non prise en charge",
  play:"Écouter le résumé",pause:"Mettre en pause",resume:"Reprendre la lecture",cancel:"Annuler",stop:"Arrêter",story:"Actualité"
 }:{
  idle:"ملخص صوتي · قراءة آلية",loading:"جارٍ التحضير…",playing:"جارٍ الاستماع",paused:"متوقف مؤقتًا",done:"انتهى الموجز",error:"تعذّر الصوت · أعد المحاولة",empty:"لا توجد أخبار متاحة",unavailable:"الصوت غير مدعوم على هذا الجهاز",
  play:"تشغيل موجز الحِداء",pause:"إيقاف مؤقت",resume:"استئناف الموجز",cancel:"إلغاء التحضير",stop:"إيقاف الموجز",story:"خبر"
 };
 const isActive=()=>["loading","playing","paused"].includes(state);
 function paint(){
  const w=words();root.dataset.state=state;
  const action=state==="playing"?w.pause:state==="paused"?w.resume:state==="loading"?w.cancel:w.play;
  toggle.setAttribute("aria-label",action);toggle.title=action;toggle.disabled=state==="unavailable";
  stopButton.setAttribute("aria-label",w.stop);stopButton.title=w.stop;stopButton.disabled=!isActive();
  // The waveform is a playback-state indicator, not a fake audio level meter.
  const counter=(state==="playing"||state==="paused")&&queue.length?" · "+w.story+" "+(part+1)+"/"+queue.length:"";
  const message=(w[state]||w.idle)+counter;if(status.textContent!==message)status.textContent=message;
  const ratio=state==="done"?1:queue.length?Math.max(0,Math.min(1,(part+fraction)/queue.length)):0;
  progress.setAttribute("aria-valuenow",String(Math.round(ratio*100)));fill.style.setProperty("--bulletin-progress",String(ratio));
 }
 function clearWatch(){if(watchdog!==null){clearTimeout(watchdog);watchdog=null}}
 function invalidate(){generation++;clearWatch();if(current){current.onstart=current.onend=current.onerror=current.onboundary=null;current=null}}
 function reset(next="idle",cancel=true){
  const busy=isActive();invalidate();state=next;queue=[];part=0;fraction=0;
  if(cancel&&busy&&engine){try{engine.cancel()}catch{}}
  paint();
 }
 function fail(){reset("error")}
 function speakPart(token){
  if(token!==generation)return;
  if(part>=queue.length){clearWatch();current=null;state="done";fraction=1;paint();return}
  const item=queue[part],ar=language!=="fr";
  try{
   const utterance=new Utterance((part===0?(ar?"إليكم موجز الحِداء. ":"Voici le résumé d’Alhidaa. "):"")+item.text+(part===queue.length-1?(ar?". كان هذا موجز الحِداء.":". C’était le résumé d’Alhidaa."):""));
   current=utterance;utterance.lang=ar?"ar-SA":"fr-FR";utterance.rate=1.02;
   const available=typeof engine.getVoices==="function"?engine.getVoices().filter(v=>String(v.lang).toLowerCase().startsWith(ar?"ar":"fr")):[];
   if(available.length){const preferred=available.find(v=>/mariam|salma|hoda|lina|amira|amelie|audrey|marie|female|woman/i.test(v.name));utterance.voice=preferred||available[0];utterance.lang=utterance.voice.lang;}
   const valid=()=>generation===token&&current===utterance;
   utterance.onstart=()=>{if(valid()){clearWatch();if(state!=="paused")state="playing";paint()}};
   utterance.onboundary=e=>{if(valid()&&Number.isFinite(e.charIndex)&&e.charIndex>=0){fraction=Math.max(fraction,Math.min(.98,e.charIndex/Math.max(1,utterance.text.length)));paint()}};
   utterance.onend=()=>{if(!valid())return;clearWatch();current=null;part++;fraction=0;speakPart(token)};
   utterance.onerror=()=>{if(valid())fail()};
   // No speech is started on page load. Each utterance is initiated by a play
   // gesture (the remaining short segments are chained by the speech engine).
   state="loading";paint();
   watchdog=setTimeout(()=>{if(valid()&&state==="loading")fail()},12000);
   engine.speak(utterance);
  }catch{fail()}
 }
 function start(){
  if(!engine||!Utterance){state="unavailable";paint();return}
  invalidate();language=options.language();queue=options.items(language);part=0;fraction=0;
  if(!queue.length){state="empty";paint();return}
  try{engine.cancel();speakPart(generation)}catch{fail()}
 }
 toggle.addEventListener("click",()=>{
  if(state==="loading"){reset();return}
  if(state==="playing"){try{engine.pause();state="paused";paint()}catch{fail()}return}
  if(state==="paused"){try{engine.resume();state="playing";paint()}catch{fail()}return}
  start();
 });
 stopButton.addEventListener("click",()=>reset());
 root.addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;const rect=root.getBoundingClientRect();if(rect.width)root.style.setProperty("--bulletin-light-x",Math.round((e.clientX-rect.left)/rect.width*100)+"%")},{passive:true});
 root.addEventListener("pointerleave",()=>root.style.setProperty("--bulletin-light-x","50%"));
 paint();
 return {stop:()=>{if(isActive())reset()},refreshLanguage:()=>{if(language!==options.language()){language=options.language();reset(engine&&Utterance?"idle":"unavailable")}else paint()}};
}
