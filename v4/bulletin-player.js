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
function validBulletinRecording(track,language,now){
 return track.language===language&&Number.isFinite(Date.parse(track.publishedAt))&&Date.parse(track.publishedAt)<=now&&Number.isFinite(Date.parse(track.expiresAt))&&now<Date.parse(track.expiresAt)&&Array.isArray(track.items)&&track.items.length>0&&/^\.\/bulletin-[a-z0-9-]+\.mp3$/i.test(track.src);
}
function availableBulletinRecordings(editions,language,items,now){
 return editions.filter(track=>validBulletinRecording(track,language,now)&&track.items.length===items.length&&track.items.every((text,i)=>text===items[i].text));
}
function earlierBulletinRecordings(editions,language,items,now){
 const current=new Set(availableBulletinRecordings(editions,language,items,now).map(track=>track.id));
 return editions.filter(track=>validBulletinRecording(track,language,now)&&!current.has(track.id)).map(track=>({...track,archived:true}));
}
function initBulletinPlayer(root,options){
 if(!root)return null;
 const engine=options.engine===undefined?window.speechSynthesis:options.engine;
 const Utterance=options.Utterance===undefined?window.SpeechSynthesisUtterance:options.Utterance;
 const toggle=root.querySelector("[data-bulletin-toggle]"),stopButton=root.querySelector("[data-bulletin-stop]"),status=root.querySelector("[data-bulletin-status]"),progress=root.querySelector("[data-bulletin-progress]"),fill=root.querySelector("[data-bulletin-fill]");
 const selector=options.voiceSelector||null,audio=options.audio||null,canAudio=!!audio&&typeof audio.play==="function";
 let state="idle",queue=[],part=0,fraction=0,current=null,generation=0,watchdog=null,mode=null,track=null,voice=null;
 let language=options.language(),choice="",choices=[],preferences={};
 const now=()=>typeof options.now==="function"?options.now():Date.now();
 const words=()=>language==="fr"?{
  idle:"Résumé audio · lecture automatique",recorded:"Édition enregistrée",archived:"Édition précédente",loading:"Préparation…",playing:"Lecture",paused:"En pause",done:"Résumé terminé",error:"Audio indisponible · réessayez",empty:"Aucune actualité disponible",unavailable:"Lecture audio non prise en charge",
  play:"Écouter le résumé",pause:"Mettre en pause",resume:"Reprendre la lecture",cancel:"Annuler",stop:"Arrêter",story:"Actualité",voice:"Choisir la voix",device:"Voix de l’appareil",female:"féminine",male:"masculine"
 }:{
  idle:"ملخص صوتي · قراءة آلية",recorded:"نشرة مسجّلة",archived:"تسجيل سابق",loading:"جارٍ التحضير…",playing:"جارٍ الاستماع",paused:"متوقف مؤقتًا",done:"انتهى الموجز",error:"تعذّر الصوت · أعد المحاولة",empty:"لا توجد أخبار متاحة",unavailable:"الصوت غير مدعوم على هذا الجهاز",
  play:"تشغيل موجز الحِداء",pause:"إيقاف مؤقت",resume:"استئناف الموجز",cancel:"إلغاء التحضير",stop:"إيقاف الموجز",story:"خبر",voice:"اختيار الصوت",device:"صوت الجهاز",female:"نسائي",male:"رجالي"
 };
 const isActive=()=>["loading","playing","paused"].includes(state);
 function localVoices(){
  try{return engine&&typeof engine.getVoices==="function"?engine.getVoices().filter(v=>String(v.lang).toLowerCase().startsWith(language==="fr"?"fr":"ar")):[]}catch{return[]}
 }
 function localLabel(v){
  const n=String(v.name||"");const w=words();
  if(/\b(female|woman)\b|mariam|salma|hoda|amira|amelie|audrey|marie|léa|\blea\b|julie|nora/i.test(n))return n+" · "+w.female;
  if(/\b(male|man)\b|maged|majed|tarik|tariq|majid|omar|marwan|fouad|bilal|hamed|nabil|thomas|daniel|henri|antoine|tanguy/i.test(n))return n+" · "+w.male;
  return n;
 }
 function editionLabel(record){
  const w=words();if(!record.archived)return w.recorded+" · "+record.voiceName;
  const date=new Date(record.publishedAt),locale=language==="fr"?"fr-FR":"ar-MR";
  const dateLabel=new Intl.DateTimeFormat(locale,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:"Africa/Nouakchott"}).format(date);
  return w.archived+" · "+dateLabel+" · "+record.voiceName;
 }
 function refreshChoices(){
  const w=words(),items=options.items(language);
  const records=canAudio?availableBulletinRecordings(options.recordings||[],language,items,now()):[];
  const past=canAudio?earlierBulletinRecordings(options.recordings||[],language,items,now()):[];
  const recOptions=records.map(r=>({value:"recorded:"+r.id,label:r.voiceName+" · "+(r.gender==="male"?w.male:w.female),track:r}));
  const pastOptions=past.map(r=>({value:"earlier:"+r.id,label:editionLabel(r),track:r}));
  const voices=engine&&Utterance?localVoices():[];
  const deviceOptions=voices.map(v=>({value:"device:"+v.name,label:localLabel(v),voice:v}));
  if(engine&&Utterance)deviceOptions.push({value:"device:auto",label:w.device});
  // Prefer the live digest if a compatible installed voice exists; otherwise offer the clearly dated earlier edition first.
  choices=[...recOptions,...(voices.length?[...deviceOptions,...pastOptions]:[...pastOptions,...deviceOptions])];
  const desired=preferences[language];
  choice=choices.some(x=>x.value===desired)?desired:(choices[0]?.value||"");
  if(selector){
   selector.setAttribute("aria-label",w.voice);selector.title=w.voice;
   if(typeof selector.replaceChildren==="function"){
    const make=options.makeOption||(()=>document.createElement("option"));
    selector.replaceChildren(...choices.map(item=>{const el=make();el.value=item.value;el.textContent=item.label;return el}));
    if(!choices.length){const el=make();el.value="";el.textContent=w.device;selector.append(el)}
    selector.value=choice;
   }
   selector.disabled=choices.length<2;
  }
  if(!isActive()&&!choices.length)state="unavailable";
  else if(state==="unavailable"&&choices.length)state="idle";
 }
 function selectedTrack(){return choices.find(x=>x.value===choice)?.track||null}
 function paint(){
  const w=words();root.dataset.state=state;root.dataset.audioMode=mode||"idle";
  const action=state==="playing"?w.pause:state==="paused"?w.resume:state==="loading"?w.cancel:w.play;
  toggle.setAttribute("aria-label",action);toggle.title=action;toggle.disabled=state==="unavailable";
  stopButton.setAttribute("aria-label",w.stop);stopButton.title=w.stop;stopButton.disabled=!isActive();
  const record=track||selectedTrack();
  const initial=record?editionLabel(record):w.idle;
  const counter=(state==="playing"||state==="paused")?(mode==="recorded"&&record?" · "+editionLabel(record):queue.length?" · "+w.story+" "+(part+1)+"/"+queue.length:""):"";
  const message=(state==="idle"?initial:w[state]||initial)+counter;if(status.textContent!==message)status.textContent=message;
  const ratio=state==="done"?1:mode==="recorded"?fraction:queue.length?Math.max(0,Math.min(1,(part+fraction)/queue.length)):0;
  progress.setAttribute("aria-valuenow",String(Math.round(Math.max(0,Math.min(1,ratio))*100)));fill.style.setProperty("--bulletin-progress",String(ratio));
 }
 function clearWatch(){if(watchdog!==null){clearTimeout(watchdog);watchdog=null}}
 function invalidate(){
  generation++;clearWatch();if(current){current.onstart=current.onend=current.onerror=current.onboundary=null;current=null}
  if(canAudio){audio.onplaying=audio.ontimeupdate=audio.onended=audio.onerror=null}
 }
 function reset(next="idle",cancel=true){
  const busy=isActive(),oldMode=mode;invalidate();state=next;queue=[];part=0;fraction=0;mode=null;track=null;voice=null;
  if(cancel&&busy&&oldMode==="device"&&engine){try{engine.cancel()}catch{}}
  if(canAudio){try{audio.pause();if(typeof audio.removeAttribute==="function")audio.removeAttribute("src");if(typeof audio.load==="function")audio.load()}catch{}}
  refreshChoices();paint();
 }
 function fail(){reset("error")}
 function speakPart(token){
  if(token!==generation)return;
  if(part>=queue.length){clearWatch();current=null;state="done";fraction=1;paint();return}
  const item=queue[part],ar=language!=="fr";
  try{
   const utterance=new Utterance((part===0?(ar?"إليكم موجز الحِداء. ":"Voici le résumé d’Alhidaa. "):"")+item.text+(part===queue.length-1?(ar?". كان هذا موجز الحِداء.":". C’était le résumé d’Alhidaa."):""));
   current=utterance;utterance.lang=ar?"ar-SA":"fr-FR";utterance.rate=1.02;
   const available=localVoices();
   if(voice){utterance.voice=voice;utterance.lang=voice.lang}
   else if(available.length){const preferred=available.find(v=>/mariam|salma|hoda|lina|amira|amelie|audrey|marie|female|woman/i.test(v.name));utterance.voice=preferred||available[0];utterance.lang=utterance.voice.lang}
   const valid=()=>generation===token&&current===utterance;
   utterance.onstart=()=>{if(valid()){clearWatch();if(state!=="paused")state="playing";paint()}};
   utterance.onboundary=e=>{if(valid()&&Number.isFinite(e.charIndex)&&e.charIndex>=0){fraction=Math.max(fraction,Math.min(.98,e.charIndex/Math.max(1,utterance.text.length)));paint()}};
   utterance.onend=()=>{if(!valid())return;clearWatch();current=null;part++;fraction=0;speakPart(token)};
   utterance.onerror=()=>{if(valid())fail()};
   state="loading";paint();watchdog=setTimeout(()=>{if(valid()&&state==="loading")fail()},12000);engine.speak(utterance);
  }catch{fail()}
 }
 function startRecording(record){
  mode="recorded";track=record;state="loading";paint();const token=generation;
  const valid=()=>generation===token&&mode==="recorded";
  audio.onplaying=()=>{if(valid()){clearWatch();state="playing";paint()}};
  audio.ontimeupdate=()=>{if(valid()&&Number.isFinite(audio.duration)&&audio.duration>0){fraction=audio.currentTime/audio.duration;paint()}};
  audio.onended=()=>{if(valid()){clearWatch();state="done";fraction=1;paint()}};
  audio.onerror=()=>{if(valid())fail()};
  watchdog=setTimeout(()=>{if(valid()&&state==="loading")fail()},18000);
  try{if(engine)engine.cancel();audio.src=record.src;audio.preload="none";const p=audio.play();if(p&&typeof p.catch==="function")p.catch(()=>{if(valid())fail()})}catch{fail()}
 }
 function start(){
  invalidate();language=options.language();refreshChoices();queue=options.items(language);part=0;fraction=0;track=null;mode=null;
  if(!queue.length){state="empty";paint();return}
  const selected=choices.find(x=>x.value===choice);if(selected?.track){startRecording(selected.track);return}
  if(!engine||!Utterance){state="unavailable";paint();return}
  mode="device";voice=selected?.voice||null;try{engine.cancel();speakPart(generation)}catch{fail()}
 }
 toggle.addEventListener("click",()=>{
  if(state==="loading"){reset();return}
  if(state==="playing"){try{mode==="recorded"?audio.pause():engine.pause();state="paused";clearWatch();paint()}catch{fail()}return}
  if(state==="paused"){try{if(mode==="recorded"){state="loading";paint();const token=generation;const p=audio.play();if(p&&typeof p.catch==="function")p.catch(()=>{if(token===generation)fail()})}else{engine.resume();state="playing";paint()}}catch{fail()}return}
  start();
 });
 stopButton.addEventListener("click",()=>reset());
 if(selector)selector.addEventListener("change",()=>{const selected=selector.value;if(!choices.some(x=>x.value===selected))return;preferences[language]=selected;choice=selected;if(isActive()||state==="done")reset();else{state="idle";paint()}});
 if(engine&&typeof engine.addEventListener==="function")engine.addEventListener("voiceschanged",()=>{if(!isActive()){refreshChoices();paint()}});
 root.addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;const rect=root.getBoundingClientRect();if(rect.width)root.style.setProperty("--bulletin-light-x",Math.round((e.clientX-rect.left)/rect.width*100)+"%")},{passive:true});
 root.addEventListener("pointerleave",()=>root.style.setProperty("--bulletin-light-x","50%"));
 refreshChoices();paint();
 return {stop:()=>{if(isActive())reset()},refreshAvailable:()=>{if(!isActive()){refreshChoices();paint()}},refreshLanguage:()=>{if(language!==options.language()){language=options.language();choice="";reset()}else{refreshChoices();paint()}}};
}
