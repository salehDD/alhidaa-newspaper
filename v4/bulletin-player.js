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
/* ALHIDAA — an original organic particle island driven by live audio features. */
function bulletinAudioFeatures(time,freq,sampleRate,fftSize,previous){
 let sum=0;
 for(let i=0;i<time.length;i++){const v=(time[i]-128)/128;sum+=v*v}
 const rms=Math.sqrt(sum/Math.max(1,time.length)),clamp=x=>Math.min(1,Math.max(0,x));
 // Ignore the quantization/noise floor and retain dynamic range for quiet voices.
 const level=clamp(1-Math.exp(-Math.max(0,rms-.009)*8.2));
 let low=0,mid=0,high=0,lc=0,mc=0,hc=0,flux=0,total=0;
 for(let i=1;i<freq.length;i++){
  const hz=i*sampleRate/fftSize;if(hz>6500)break;if(hz<70)continue;
  const v=freq[i]/255;
  if(hz<400){low+=v;lc++}else if(hz<1900){mid+=v;mc++}else{high+=v;hc++}
  flux+=Math.max(0,v-(previous[i]||0));total++;previous[i]=v;
 }
 return {level,low:lc?low/lc:0,mid:mc?mid/mc:0,high:hc?high/hc:0,flux:level*clamp(total?flux/total*7:0)};
}
function createBulletinOrb(root){
 const canvas=root.querySelector("[data-bulletin-orb]");
 const noOrb={sync(){},beat(){},touch(){},prepareRecording(){}};
 if(!canvas||!canvas.getContext)return noOrb;
 let ctx;try{ctx=canvas.getContext("2d")}catch{}
 if(!ctx)return noOrb;
 const count=216,TAU=Math.PI*2,clamp=(value,lo,hi)=>Math.min(hi,Math.max(lo,value));
 const points=Array.from({length:count},(_,i)=>{
  const y=1-2*(i+.5)/count,r=Math.sqrt(1-y*y),a=i*Math.PI*(3-Math.sqrt(5));
  return {x:Math.cos(a)*r,y,z:Math.sin(a)*r,size:.43+((i*37)%17)/21,hue:220+(i*17)%65,scatter:.16+((i*43)%101)/112,phase:i*2.39996,satellite:i%7===0};
 });
 // Reuse projected points each frame: no per-particle object allocation during playback.
 const projected=points.map(p=>({p,x:0,y:0,z:0}));
 const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)");
 let frame=0,rotation=.67,energy=0,peak=0,fracture=0,spark=0,slow=0,impulse=0,lastTime=0,lastBeat=0,active=false,mode="",visible=true,context=null,source=null,analyser=null,samples=null,spectrum=null,previous=null;
 let low=0,mid=0,high=0,touchAngle=0,response="";
 const clusterMotion=[0,0,0];
 const smooth=(value,target,dt,attack,release)=>value+(target-value)*(1-Math.exp(-dt/(target>value?attack:release)));
 function setResponse(next){if(response!==next){response=next;root.dataset.orbResponse=next}}
 function draw(level,split,transient){
  const w=canvas.width,h=canvas.height,scale=Math.min(w,h)/52;
  ctx.clearRect(0,0,w,h);
  const c=Math.cos(rotation),s=Math.sin(rotation),tilt=.29+.1*low,ct=Math.cos(tilt),st=Math.sin(tilt);
  const radius=18.1+level*2.1,day=document.body?.classList.contains("day");
  for(const q of projected){const p=q.p,z=-p.x*s+p.z*c;q.x=p.x*c+p.z*s;q.y=p.y*ct-z*st;q.z=p.y*st+z*ct}
  projected.sort((a,b)=>a.z-b.z);
  for(const q of projected){
   const p=q.p,depth=(q.z+1)/2,zoom=.86+.22*depth;
   const direction=Math.atan2(q.y,q.x),offset=rotation*.42,sector=Math.round((direction-offset)/(TAU/3)),cluster=sector*(TAU/3)+offset;
   const index=((sector%3)+3)%3,part=clusterMotion[index],separation=split*(3.4+depth*1.25)+part*2.6;
   const satellite=p.satellite?1:0;
   // Connected fragments stretch outwards on accented syllables, then rejoin together.
   const flare=(split*2.1+transient*(satellite?6.1:1.9))*p.scatter*(.68+.32*Math.sin(p.phase+rotation*4));
   const ripple=(level*.9+high*.55)*Math.sin(p.phase+rotation*5);
   const touch=impulse*Math.max(0,Math.cos(direction-touchAngle))*1.65;
   const radial=(radius+flare+touch)*zoom;
   let px=(q.x*radial+ripple*q.y)*(1-.16*split)+Math.cos(cluster)*separation;
   let py=(q.y*radial-ripple*q.x)*(1-.16*split)+Math.sin(cluster)*separation;
   const distance=Math.hypot(px,py);if(distance>24.1){px*=24.1/distance;py*=24.1/distance}
   const size=(p.size*(.60+.72*depth)+level*.12+satellite*transient*.20)*scale;
   const hue=p.hue+Math.round(8*mid-6*low),light=(day?38+17*depth:59+17*depth)+transient*3;
   const alpha=clamp(.27+.64*depth+split*.07+satellite*transient*.06,0,1);
   ctx.beginPath();ctx.arc(w/2+px*scale,h/2+py*scale,size,0,TAU);
   ctx.fillStyle="hsla("+hue+", "+(day?76:80)+"%, "+light+"%, "+alpha+")";ctx.fill();
  }
 }
 function motionAllowed(){return visible&&!document.hidden&&!reduced?.matches&&!document.body?.classList.contains("reduce-motion")&&typeof window.requestAnimationFrame==="function"}
 function shouldMove(){return motionAllowed()&&(active||impulse>.015||energy>.02||fracture>.02||spark>.02)}
 function recordedFeatures(){
  if(!analyser||context?.state!=="running"||!samples||!spectrum)return null;
  try{analyser.getByteTimeDomainData(samples);analyser.getByteFrequencyData(spectrum);return bulletinAudioFeatures(samples,spectrum,context.sampleRate,analyser.fftSize,previous)}catch{return null}
 }
 function clearMotion(){energy=peak=fracture=spark=slow=impulse=low=mid=high=0;clusterMotion.fill(0);lastTime=0;draw(0,0,0)}
 function tick(t){
  frame=0;if(!shouldMove()){clearMotion();return}
  const dt=lastTime?Math.min(50,Math.max(0,t-lastTime)):16;lastTime=t;
  peak*=Math.exp(-dt/155);impulse*=Math.exp(-dt/235);
  const measured=active&&mode==="recorded"?recordedFeatures():null;
  const hasBoundaries=active&&mode==="device"&&lastBeat>0&&t-lastBeat<1100;
  // Device TTS has no PCM access. Word boundaries provide timing; ambient motion
  // is deliberately subtle where the browser exposes neither samples nor boundaries.
  const ambient=active?.13+.045*Math.sin(t*.0025):0;
  let spoken=0,onset=0;
  if(measured){spoken=measured.level;onset=clamp(Math.max(0,spoken-slow)*2.6+measured.flux*.85,0,1);setResponse("measured")}
  else if(hasBoundaries){spoken=Math.max(.09,peak*.77);onset=peak*.80;setResponse("speech-boundary")}
  else if(active){spoken=ambient;setResponse("ambient")}else setResponse("idle");
  slow=smooth(slow,spoken,dt,190,330);
  const target=Math.max(spoken,impulse*.68);
  energy=smooth(energy,target,dt,42,205);
  low=smooth(low,measured?measured.low*measured.level:energy*.36,dt,65,230);
  mid=smooth(mid,measured?measured.mid*measured.level:energy*.57,dt,65,185);
  high=smooth(high,measured?measured.high*measured.level:energy*.30,dt,38,155);
  const splitTarget=clamp(Math.max(impulse*.86,energy*.66+onset*.8),0,1);
  fracture=smooth(fracture,splitTarget,dt,57,275);
  spark=smooth(spark,Math.max(impulse*.78,onset),dt,33,230);
  for(let i=0;i<3;i++){const band=[low,mid,high][i];clusterMotion[i]=smooth(clusterMotion[i],clamp((band+onset*.36)*fracture,0,1),dt,85+i*16,280+i*25)}
  rotation+=dt*(active?.00038+energy*.00044:.00008*energy);
  draw(energy,fracture,spark);frame=window.requestAnimationFrame(tick);
 }
 function schedule(){
  if(shouldMove()){if(!frame){lastTime=0;frame=window.requestAnimationFrame(tick)}}
  else{if(frame)window.cancelAnimationFrame(frame);frame=0;clearMotion()}
 }
 function sync(playing,nextMode){
  if(active&&!playing){lastBeat=0;peak=0;if(previous)previous.fill(0)}
  active=playing;mode=nextMode;if(!active)setResponse("idle");schedule();
 }
 function touch(event){
  if(!motionAllowed())return;
  if(event?.detail>0){const r=canvas.getBoundingClientRect();touchAngle=Math.atan2(event.clientY-(r.top+r.height/2),event.clientX-(r.left+r.width/2))}
  impulse=1;draw(Math.max(energy,.28),Math.max(fracture,.24),Math.max(spark,.18));schedule();
 }
 function prepareRecording(audio){
  // Same-origin recording: route audio to destination independently of analysis.
  try{
   const AudioCtor=window.AudioContext||window.webkitAudioContext;if(!AudioCtor||!audio)return;
   if(!context)context=new AudioCtor();
   const connect=()=>{if(context.state!=="running"||source)return;
    const probe=context.createAnalyser();probe.fftSize=1024;probe.smoothingTimeConstant=.42;
    source=context.createMediaElementSource(audio);source.connect(context.destination);source.connect(probe);
    analyser=probe;samples=new Uint8Array(probe.fftSize);spectrum=new Uint8Array(probe.frequencyBinCount);previous=new Float32Array(probe.frequencyBinCount)
   };
   if(context.state==="running")connect();else context.resume().then(connect).catch(()=>{});
  }catch{}
 }
 const refresh=()=>sync(active,mode);
 document.addEventListener("visibilitychange",refresh);
 reduced?.addEventListener?.("change",refresh);
 if(typeof MutationObserver==="function"&&document.body)new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:["class"]});
 if(typeof IntersectionObserver==="function")new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);schedule()},{threshold:.01}).observe(canvas);
 setResponse("idle");draw(0,0,0);
 return {sync,touch,beat(){peak=1;lastBeat=window.performance?.now?.()||0},prepareRecording};
}
function initBulletinPlayer(root,options){
 if(!root)return null;
 const orb=createBulletinOrb(root);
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
  // With a single unlabeled visual control, never silently choose an older recording.
  choices=selector?[...recOptions,...(voices.length?[...deviceOptions,...pastOptions]:[...pastOptions,...deviceOptions])]:[...recOptions,...deviceOptions];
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
  const w=words();root.dataset.state=state;root.dataset.audioMode=mode||"idle";orb.sync(state==="playing",mode);
  const action=state==="playing"?w.pause:state==="paused"?w.resume:state==="loading"?w.cancel:w.play;
  toggle.setAttribute("aria-label",action);toggle.title=action;toggle.disabled=state==="unavailable";
  if(stopButton){stopButton.setAttribute("aria-label",w.stop);stopButton.title=w.stop;stopButton.disabled=!isActive();}
  const record=track||selectedTrack();
  const initial=record?editionLabel(record):w.idle;
  const counter=(state==="playing"||state==="paused")?(mode==="recorded"&&record?" · "+editionLabel(record):queue.length?" · "+w.story+" "+(part+1)+"/"+queue.length:""):"";
  const message=(state==="idle"?initial:w[state]||initial)+counter;if(status.textContent!==message)status.textContent=message;
  const ratio=state==="done"?1:mode==="recorded"?fraction:queue.length?Math.max(0,Math.min(1,(part+fraction)/queue.length)):0;
  if(progress)progress.setAttribute("aria-valuenow",String(Math.round(Math.max(0,Math.min(1,ratio))*100)));if(fill)fill.style.setProperty("--bulletin-progress",String(ratio));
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
   utterance.onstart=()=>{if(valid()){clearWatch();if(state!=="paused"){state="playing";orb.beat()}paint()}};
   utterance.onboundary=e=>{if(valid()&&Number.isFinite(e.charIndex)&&e.charIndex>=0){if(state==="playing")orb.beat();fraction=Math.max(fraction,Math.min(.98,e.charIndex/Math.max(1,utterance.text.length)));paint()}};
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
  try{if(engine)engine.cancel();audio.src=record.src;audio.preload="none";orb.prepareRecording(audio);const p=audio.play();if(p&&typeof p.catch==="function")p.catch(()=>{if(valid())fail()})}catch{fail()}
 }
 function start(){
  invalidate();language=options.language();refreshChoices();queue=options.items(language);part=0;fraction=0;track=null;mode=null;
  if(!queue.length){state="empty";paint();return}
  const selected=choices.find(x=>x.value===choice);if(selected?.track){startRecording(selected.track);return}
  if(!engine||!Utterance){state="unavailable";paint();return}
  mode="device";voice=selected?.voice||null;try{engine.cancel();speakPart(generation)}catch{fail()}
 }
 toggle.addEventListener("click",event=>{
  orb.touch(event);
  if(state==="loading"){reset();return}
  if(state==="playing"){try{mode==="recorded"?audio.pause():engine.pause();state="paused";clearWatch();paint()}catch{fail()}return}
  if(state==="paused"){try{if(mode==="recorded"){state="loading";paint();const token=generation;orb.prepareRecording(audio);const p=audio.play();if(p&&typeof p.catch==="function")p.catch(()=>{if(token===generation)fail()})}else{engine.resume();state="playing";paint()}}catch{fail()}return}
  start();
 });
 if(stopButton)stopButton.addEventListener("click",()=>reset());
 if(selector)selector.addEventListener("change",()=>{const selected=selector.value;if(!choices.some(x=>x.value===selected))return;preferences[language]=selected;choice=selected;if(isActive()||state==="done")reset();else{state="idle";paint()}});
 if(engine&&typeof engine.addEventListener==="function")engine.addEventListener("voiceschanged",()=>{if(!isActive()){refreshChoices();paint()}});
 root.addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;const rect=root.getBoundingClientRect();if(rect.width)root.style.setProperty("--bulletin-light-x",Math.round((e.clientX-rect.left)/rect.width*100)+"%")},{passive:true});
 root.addEventListener("pointerleave",()=>root.style.setProperty("--bulletin-light-x","50%"));
 refreshChoices();paint();
 return {stop:()=>{if(isActive())reset()},refreshAvailable:()=>{if(!isActive()){refreshChoices();paint()}},refreshLanguage:()=>{if(language!==options.language()){language=options.language();choice="";reset()}else{refreshChoices();paint()}}};
}
