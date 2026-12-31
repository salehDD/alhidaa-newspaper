/* ALHIDAA Sound — independent catalog and native audio playback. */
(()=>{
"use strict";
const $=(root,selector)=>root.querySelector(selector);
const icons={
 mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',
 waves:'<path d="M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 play:'<path d="m9 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M9 5v14M15 5v14" stroke-width="3"/>',
 save:'<path d="M6 4h12v16l-6-4-6 4z"/>',
 external:'<path d="M14 3h7v7m0-7-9 9m9 2v7H3V3h7"/>',
 behind:'<circle cx="11" cy="11" r="7"/><path d="M11 8v6m-3-3h6m2 5 5 5"/>',
 talk:'<path d="M4 4h16v12H10l-5 4v-4H4zM8 9h8m-8 3h5"/>',
 here:'<path d="M12 22s8-7 8-13a8 8 0 1 0-16 0c0 6 8 13 8 13z"/><circle cx="12" cy="9" r="3"/>',
 minute:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 headphones:'<path d="M4 13v-2a8 8 0 0 1 16 0v2M4 12h4v8H6a2 2 0 0 1-2-2zm16 0h-4v8h2a2 2 0 0 0 2-2z"/>',
 back:'<path d="M7 3 3 7l4 4M3 7h10a7 7 0 1 1-7 7"/><text x="13" y="15" text-anchor="middle" style="font:7px Arial;fill:currentColor;stroke:none">15</text>',
 forward:'<path d="m17 3 4 4-4 4m4-4H11a7 7 0 1 0 7 7"/><text x="11" y="15" text-anchor="middle" style="font:7px Arial;fill:currentColor;stroke:none">15</text>'
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+icons[name]+'</svg>';
const programs=[
 ["behind","خلف الخبر","Derrière l’actualité","تحليل وتفسير","Analyse et décryptage"],
 ["talk","حديث الحِداء","Entretiens Alhidaa","حوارات","Entretiens"],
 ["here","من هنا","D’ici","قصص ومجتمع","Récits et société"],
 ["minute","في دقيقة","En une minute","موجز صوتي","En bref"]
];
const words={
 title:["الحِداء صوت","Alhidaa Audio"],tag:["لأن بعض القصص تستحق أن تُسمع.","Certaines histoires méritent d’être entendues."],hero:["استمع إلى ما وراء العناوين","Au-delà des titres"],intro:["قصص وحوارات وتحليلات من الحِداء، ومختارات بعناية من منصات أخرى.","Récits, entretiens et analyses d’Alhidaa, et une sélection de podcasts d’ailleurs."],
 all:["الكل","Tout"],original:["إنتاج الحِداء","Alhidaa"],selected:["مختارات","Sélection"],saved:["المحفوظات","Favoris"],
 search:["ابحث عن حلقة","Rechercher un épisode"],languages:["كل اللغات","Toutes les langues"],arabic:["العربية","Arabe"],french:["الفرنسية","Français"],programs:["برامج الحِداء","Les émissions Alhidaa"],episodes:["الحلقات","Épisodes"],count:["حلقة","épisode(s)"],
 empty:["لم تُنشر حلقات بعد","Aucun épisode publié"],emptyDetail:["ستظهر هنا الحلقات عند نشرها.","Les épisodes apparaîtront ici dès leur publication."],emptySearch:["لا توجد نتائج مطابقة","Aucun résultat"],emptySearchDetail:["جرّب بحثًا آخر أو غيّر التصفية.","Essayez une autre recherche ou modifiez les filtres."],emptySaved:["لم تحفظ أي حلقة بعد","Aucun favori pour le moment"],emptySavedDetail:["احفظ الحلقات التي ترغب في العودة إليها.","Enregistrez les épisodes à réécouter."],
 play:["تشغيل","Écouter"],pause:["إيقاف مؤقت","Mettre en pause"],close:["إغلاق","Fermer"],back:["رجوع 15 ثانية","Reculer de 15 secondes"],forward:["تقديم 15 ثانية","Avancer de 15 secondes"],seek:["موضع التشغيل","Position de lecture"],speed:["سرعة التشغيل","Vitesse de lecture"],save:["حفظ الحلقة","Enregistrer"],unsave:["إزالة من المحفوظات","Retirer des favoris"],source:["الحلقة الأصلية","Épisode original"],external:["الاستماع عند المصدر","Écouter sur le site d’origine"],error:["تعذّر تشغيل الصوت. حاول مجددًا.","Lecture impossible. Réessayez."],loading:["جارٍ التحميل…","Chargement…"],now:["استمع الآن","À l’écoute"],open:["فتح مشغل البودكاست","Ouvrir le lecteur"],stop:["إغلاق المشغل","Fermer le lecteur"],minute:["د","min"],embedded:["المشغّل الرسمي","Lecteur officiel"]
};
const tr=(k,lang)=>words[k][lang==="fr"?1:0];
const translated=(v,lang)=>typeof v==="string"?v:(v?.[lang]||v?.ar||v?.fr||"");
const stext=v=>typeof v==="string"?v.trim():"";
function approvedURL(v,local=false){
 if(!stext(v))return "";
 try{const url=new URL(v,location.href);if(url.username||url.password)return "";if(url.protocol==="https:"||(local&&url.origin===location.origin&&/^https?:$/.test(url.protocol)))return url.href}catch{}
 return "";
}
function officialEmbed(v){
 const url=approvedURL(v);if(!url)return "";const u=new URL(url);
 if((u.hostname==="open.spotify.com"&&u.pathname.startsWith("/embed/episode/"))||(u.hostname==="embed.podcasts.apple.com"&&u.pathname.includes("/podcast/"))||(u.hostname==="www.youtube-nocookie.com"&&u.pathname.startsWith("/embed/")))return url;
 return "";
}
function normalizeCatalog(raw){
 const ids=new Set();
 return (Array.isArray(raw)?raw:[]).flatMap(e=>{
  if(!e||!stext(e.id)||ids.has(e.id)||!["original","selected"].includes(e.kind)||!translated(e.title,"ar")||!translated(e.title,"fr"))return [];
  const audio=approvedURL(e.audio,true), source=approvedURL(e.source), embed=officialEmbed(e.embed);
  if((e.kind==="selected"&&!source)||!(audio||source||embed))return [];
  ids.add(e.id);
  return [{...e,audio,source,embed,cover:approvedURL(e.cover,true)}];
 }).sort((a,b)=>(Date.parse(b.publishedAt)||0)-(Date.parse(a.publishedAt)||0));
}
function getStored(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function setStored(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
const catalog=()=>normalizeCatalog(window.AlhidaaPodcastEpisodes);
const node=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
function mount(panel,options={}){
 let state=panel._alhidaaPodcast;
 if(state){state.open(options);return state}
 let lang=options.language||"ar",filter="all",program="",query="",languageFilter="",current=null,embedEpisode=null,root=null,mini=null,panelInView=true,status="",rate=1;
 const savedRaw=getStored("alhidaa_podcast_saved_v1",[]),saved=new Set(Array.isArray(savedRaw)?savedRaw:[]);
 const positionRaw=getStored("alhidaa_podcast_positions_v1",{}),positions=positionRaw&&typeof positionRaw==="object"&&!Array.isArray(positionRaw)?positionRaw:{};
 const audio=node("audio");audio.hidden=true;audio.preload="metadata";document.body.append(audio);
 const t=k=>tr(k,lang),title=e=>translated(e.title,lang),about=e=>translated(e.description,lang);
 const time=n=>Number.isFinite(n)&&n>=0?Math.floor(n/60)+":"+String(Math.floor(n%60)).padStart(2,"0"):"—";
 function iconButton(name,label,fn,cls="pod-icon-btn"){
  const b=node("button",cls);b.type="button";b.innerHTML=icon(name);b.setAttribute("aria-label",label);b.title=label;b.addEventListener("click",fn);return b;
 }
 function cover(e){
  const box=node("div","pod-cover");if(e?.cover){const img=node("img");img.src=e.cover;img.alt="";img.loading="lazy";img.onerror=()=>{box.innerHTML=icon("headphones")};box.append(img)}else box.innerHTML=icon("headphones");return box;
 }
 function persistPosition(){if(current&&audio.readyState>=1&&Number.isFinite(audio.currentTime)){positions[current.id]=audio.ended?0:Math.round(audio.currentTime);setStored("alhidaa_podcast_positions_v1",positions)}}
 function releaseMedia(){if(!navigator.mediaSession)return;try{navigator.mediaSession.playbackState="none";navigator.mediaSession.metadata=null;for(const action of ["play","pause","seekbackward","seekforward","seekto","stop"])navigator.mediaSession.setActionHandler(action,null)}catch{}}
 function stop(){persistPosition();audio.pause();audio.removeAttribute("src");audio.load();current=null;embedEpisode=null;status="";releaseMedia();renderPlayer();updateMini()}
 function pause(){audio.pause();persistPosition();if(embedEpisode){embedEpisode=null;renderPlayer();updateMini()}}
 function play(){
  if(!current)return;
  options.beforePlay?.();status=t("loading");updatePlayback();
  try{const promise=audio.play();promise?.catch(()=>{status=t("error");updatePlayback()})}catch{status=t("error");updatePlayback()}
 }
 function toggle(){if(audio.paused)play();else pause()}
 function seek(v){if(Number.isFinite(audio.duration))audio.currentTime=Math.min(audio.duration,Math.max(0,v))}
 function openEpisode(e){
  if(!e.audio&&!e.embed){window.open(e.source,"_blank","noopener,noreferrer");return}
  if(e.audio){
   if(current?.id===e.id){embedEpisode=null;renderPlayer();toggle();return}
   persistPosition();audio.pause();embedEpisode=null;current=e;audio.src=e.audio;audio.playbackRate=rate;status="";renderPlayer();play();
  }else{pause();options.beforePlay?.();embedEpisode=e;renderPlayer();updateMini()}
 }
 function save(e){if(saved.has(e.id))saved.delete(e.id);else saved.add(e.id);setStored("alhidaa_podcast_saved_v1",[...saved]);renderList()}
 function active(){return !panel.hidden&&panel.dataset.activePanel==="podcast"&&root?.isConnected}
 function setFilter(f,p=""){filter=f;program=p;renderTabs();renderList()}
 function renderTabs(){
  if(!root?.isConnected)return;
  root.querySelectorAll("[data-pod-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.podFilter===filter)));
  root.querySelectorAll("[data-pod-program]").forEach(b=>b.setAttribute("aria-pressed",String(program===b.dataset.podProgram)));
 }
 function renderList(){
  if(!root?.isConnected)return;
  const list=$(root,".pod-episodes");list.replaceChildren();
  let entries=catalog().filter(e=>(filter==="all"||(filter==="saved"?saved.has(e.id):e.kind===filter))&&(!program||e.program===program)&&(!languageFilter||e.language===languageFilter)&&(!query||[title(e),about(e),translated(e.title,"ar"),translated(e.title,"fr"),e.publisher].join(" ").toLocaleLowerCase().includes(query)));
  $(root,".pod-results").textContent=entries.length+" "+t("count");
  if(!entries.length){
   const empty=node("div","pod-empty");empty.innerHTML=icon("headphones");
   const copy=node("div");copy.append(node("strong","",t(query?"emptySearch":filter==="saved"?"emptySaved":"empty")),node("p","",t(query?"emptySearchDetail":filter==="saved"?"emptySavedDetail":"emptyDetail")));empty.append(copy);list.append(empty);return;
  }
  for(const e of entries){
   const card=node("article","pod-episode pod-glass"),copy=node("div"),actions=node("div","pod-ep-actions");
   const prog=programs.find(p=>p[0]===e.program);const meta=[e.kind==="original"?t("original"):(e.publisher||t("selected")),prog?prog[lang==="fr"?2:1]:"",Number(e.duration)>0?Math.ceil(Number(e.duration)/60)+" "+t("minute"):"",e.language==="fr"?"FR":"AR"].filter(Boolean).join(" · ");
   copy.append(node("p","",meta),node("strong","",title(e)));if(about(e))copy.append(node("p","",about(e)));
   const mark=iconButton("save",t(saved.has(e.id)?"unsave":"save"),()=>save(e));mark.setAttribute("aria-pressed",String(saved.has(e.id)));
   if(e.audio||e.embed)actions.append(iconButton("play",t("play"),()=>openEpisode(e)));
   else{const link=node("a","pod-icon-btn");link.href=e.source;link.target="_blank";link.rel="noopener noreferrer";link.title=t("external");link.setAttribute("aria-label",t("external"));link.innerHTML=icon("external");actions.append(link)}
   actions.append(mark);card.append(cover(e),copy,actions);list.append(card);
  }
 }
 function renderPlayer(){
  if(!root?.isConnected)return;const player=$(root,".pod-player");player.replaceChildren();const e=embedEpisode||current;player.hidden=!e;if(!e)return;
  const now=node("div","pod-now"),copy=node("div");copy.append(node("p","",t("now")),node("strong","",title(e)));now.append(cover(e),copy);player.append(now);
  if(embedEpisode){const frame=node("iframe","pod-embed");frame.src=e.embed;frame.title=t("embedded")+": "+title(e);frame.loading="lazy";frame.allow="encrypted-media; fullscreen; picture-in-picture";frame.referrerPolicy="strict-origin-when-cross-origin";player.append(frame);const end=iconButton("close",t("close"),()=>{embedEpisode=null;renderPlayer()});now.append(end)}
  else{
   const wave=node("div","pod-wave");wave.setAttribute("aria-hidden","true");for(let i=0;i<60;i++){const bar=node("i");bar.style.setProperty("--h",(6+Math.abs(Math.sin(i*1.37)*Math.cos(i*.29))*32)+"px");bar.style.setProperty("--d",(-i*.067)+"s");wave.append(bar)}player.append(wave);
   const slider=node("input","pod-seek");slider.type="range";slider.min="0";slider.max="0";slider.step="1";slider.value="0";slider.setAttribute("aria-label",t("seek"));slider.addEventListener("input",()=>seek(Number(slider.value)));player.append(slider);
   const times=node("div","pod-time");times.append(node("span","pod-elapsed-time","0:00"),node("span","pod-total-time","—"));player.append(times);
   const controls=node("div","pod-play-controls");controls.append(iconButton("back",t("back"),()=>seek(audio.currentTime-15)),iconButton("play",t("play"),toggle,"pod-icon-btn pod-main-play"),iconButton("forward",t("forward"),()=>seek(audio.currentTime+15)));player.append(controls);
   const foot=node("div","pod-player-footer"),speed=node("button","pod-speed",rate+"×");speed.type="button";speed.setAttribute("aria-label",t("speed"));speed.onclick=()=>{const speeds=[.75,1,1.25,1.5,2];rate=speeds[(speeds.indexOf(rate)+1)%speeds.length];audio.playbackRate=rate;speed.textContent=rate+"×"};foot.append(speed);
   const state=node("span","pod-status");state.setAttribute("role","status");foot.append(state);player.append(foot);now.append(iconButton("close",t("stop"),stop));updatePlayback();
  }
  if(e.source){const a=node("a","pod-muted",t("source"));a.href=e.source;a.target="_blank";a.rel="noopener noreferrer";player.append(a)}
 }
 function updatePlayback(){
  if(root?.isConnected&&!embedEpisode&&current){
   const playButton=$(root,".pod-main-play");if(playButton){playButton.innerHTML=icon(audio.paused?"play":"pause");playButton.setAttribute("aria-label",t(audio.paused?"play":"pause"));playButton.title=t(audio.paused?"play":"pause")}
   const slider=$(root,".pod-seek"),duration=audio.duration; if(slider){slider.max=Number.isFinite(duration)?duration:0;slider.value=audio.currentTime||0;slider.disabled=!Number.isFinite(duration)}
   const elapsed=$(root,".pod-elapsed-time"),total=$(root,".pod-total-time"),wave=$(root,".pod-wave"),message=$(root,".pod-status");if(elapsed)elapsed.textContent=time(audio.currentTime);if(total)total.textContent=time(duration);if(message)message.textContent=status;
   if(wave){wave.dataset.playing=String(!audio.paused&&!audio.ended);const pct=duration>0?audio.currentTime/duration:0;Array.from(wave.children).forEach((bar,i)=>bar.classList.toggle("pod-elapsed",i/60<pct))}
  }
  updateMini();
 }
 function openPanel(){const trigger=document.querySelector('[data-panel="podcast"]');if(!active())trigger?.click();else panel.scrollIntoView({behavior:"smooth",block:"nearest"})}
 function updateMini(){
  if(!mini){mini=node("aside","ah-pod-mini");mini.hidden=true;mini.setAttribute("aria-label",t("title"));const miniCover=cover();const copy=node("div","pod-mini-title");copy.tabIndex=0;copy.setAttribute("role","button");copy.onclick=openPanel;copy.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openPanel()}};const playButton=iconButton("play",t("play"),toggle,"pod-mini-toggle");mini.append(miniCover,copy,playButton,iconButton("close",t("stop"),stop));document.body.append(mini)}
  mini.hidden=!current||(active()&&panelInView&&!embedEpisode);if(!current||mini.hidden)return;
  mini.setAttribute("aria-label",t("title"));const name=$(mini,".pod-mini-title");name.replaceChildren(document.createTextNode(title(current)),node("small","",t("now")));name.setAttribute("aria-label",t("open")+": "+title(current));
  const b=$(mini,".pod-mini-toggle");b.innerHTML=icon(audio.paused?"play":"pause");b.setAttribute("aria-label",t(audio.paused?"play":"pause"));b.title=t(audio.paused?"play":"pause");mini.lastElementChild.setAttribute("aria-label",t("stop"));mini.lastElementChild.title=t("stop");
 }
 const observer=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{panelInView=entries[0]?.isIntersecting??true;updateMini()},{threshold:0}):null;
 function draw(){
  root=node("section","ah-pod");root.setAttribute("aria-label",t("title"));
  const head=node("div","pod-head"),header=node("div");header.append(node("h2","pod-wordmark",t("title")),node("p","",t("tag")));head.append(header,iconButton("close",t("close"),()=>{document.querySelector('[data-panel="podcast"]')?.click();document.querySelector('[data-panel="podcast"]')?.focus({preventScroll:true})},"pod-close"));root.append(head);
  const hero=node("div","pod-hero pod-glass"),heroCopy=node("div");heroCopy.append(node("h3","",t("hero")),node("p","",t("intro")));const lens=node("div","pod-lens");lens.innerHTML=icon("mic");hero.append(heroCopy,lens);root.append(hero);
  const player=node("section","pod-player pod-glass");player.hidden=true;root.append(player);
  const tabs=node("div","pod-tabs pod-glass");tabs.setAttribute("role","group");for(const f of ["all","original","selected","saved"]){const b=node("button","",t(f));b.type="button";b.dataset.podFilter=f;b.onclick=()=>setFilter(f);tabs.append(b)}root.append(tabs);
  const area=node("section","pod-program-area"),sectionHead=node("div","pod-section-head");sectionHead.append(node("h3","",t("programs")));area.append(sectionHead);
  const collection=node("div","pod-programs");for(const p of programs){const b=node("button","pod-program pod-glass");b.type="button";b.dataset.podProgram=p[0];b.onclick=()=>program===p[0]?setFilter("all"):setFilter("original",p[0]);const ico=node("span","pod-program-icon");ico.innerHTML=icon(p[0]);b.append(ico,node("strong","",p[lang==="fr"?2:1]),node("small","",p[lang==="fr"?4:3]));collection.append(b)}area.append(collection);root.append(area);
  const tools=node("div","pod-tools"),search=node("label","pod-search pod-glass");search.innerHTML=icon("search");const input=node("input");input.type="search";input.placeholder=t("search");input.setAttribute("aria-label",t("search"));input.value=query;input.oninput=()=>{query=input.value.trim().toLocaleLowerCase();renderList()};search.append(input);tools.append(search);
  const select=node("select");select.setAttribute("aria-label",t("languages"));for(const [value,key] of [["","languages"],["ar","arabic"],["fr","french"]]){const o=node("option","",t(key));o.value=value;select.append(o)}select.value=languageFilter;select.onchange=()=>{languageFilter=select.value;renderList()};tools.append(select);root.append(tools);
  const listHeader=node("div","pod-section-head");listHeader.append(node("h3","",t("episodes")),node("span","pod-results pod-muted"));root.append(listHeader,node("div","pod-episodes"));
  observer?.disconnect();panel.replaceChildren(root);panelInView=true;observer?.observe(root);renderTabs();renderList();renderPlayer();updateMini();
 }
 audio.addEventListener("loadedmetadata",()=>{if(current){const p=Number(positions[current.id]);if(p>0&&p<audio.duration-2)seek(p);audio.playbackRate=rate}updatePlayback()});
 audio.addEventListener("play",()=>{status="";updatePlayback();if(navigator.mediaSession&&current){try{navigator.mediaSession.metadata=new MediaMetadata({title:title(current),artist:current.publisher||t("title"),album:t("title")});navigator.mediaSession.playbackState="playing";for(const [a,fn] of Object.entries({play,pause,seekbackward:()=>seek(audio.currentTime-15),seekforward:()=>seek(audio.currentTime+15),seekto:d=>seek(d.seekTime),stop}))navigator.mediaSession.setActionHandler(a,fn)}catch{}}});
 audio.addEventListener("pause",()=>{persistPosition();updatePlayback();try{if(navigator.mediaSession&&current)navigator.mediaSession.playbackState="paused"}catch{}});
 audio.addEventListener("timeupdate",updatePlayback);
 audio.addEventListener("ended",()=>{persistPosition();updatePlayback()});
 audio.addEventListener("error",()=>{if(current&&audio.getAttribute("src")){status=t("error");updatePlayback()}});
 let saveTick=0;audio.addEventListener("timeupdate",()=>{if(Date.now()-saveTick>5000){saveTick=Date.now();persistPosition()}});
 window.addEventListener("pagehide",persistPosition);
 new MutationObserver(()=>{if(!active()&&embedEpisode){embedEpisode=null;const frame=$(panel,".pod-embed");frame?.remove()}updateMini()}).observe(panel,{attributes:true,attributeFilter:["hidden","data-active-panel"]});
 state={open(next={}){options={...options,...next};lang=options.language||lang;draw()},setLanguage(next){lang=next;if(active())draw();else updateMini()},pause,stop,normalizeCatalog};panel._alhidaaPodcast=state;draw();return state;
}
window.AlhidaaPodcast={mount,normalizeCatalog};
})();
