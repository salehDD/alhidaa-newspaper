import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import vm from "node:vm";
const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");
const source = read("cloudflare/alhidaa-space-api/worker.js");
const worker = (await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"))).default;
const fakeDb = ({external=[], dailyPhoto=null, total=41, stories=31, sources=[]} = {}) => {
  const calls = [];
  return {calls, DB:{prepare(sql) {
    let values = [];
    const statement = {bind(...args){values=args;return statement;},
      async first(){calls.push({sql, values});if(sql.includes("COUNT(DISTINCT"))return {total,stories};if(sql.includes("editorial_daily_photo"))return dailyPhoto;return {ok:1};},
      async all(){calls.push({sql, values});if(sql.includes("FROM sources WHERE"))return {results:sources};if(sql.includes("JOIN sources"))return {results:external};return {results:Array.from({length:30},(_,i)=>({story_id:"s"+i,event_type:"view",total:1}))};},
      async run(){calls.push({sql, values});return {meta:{changes:1}};}};
    return statement;
  }}};
};
test("read-only API, CORS and no stale HTTP cache", async () => {
  const {DB,calls} = fakeDb();
  const url = "https://worker.invalid";
  const health = await worker.fetch(new Request(url+"/api/health"),{DB});
  assert.equal(health.status,200);
  assert.equal((await health.json()).database,"connected");
  assert.equal(health.headers.get("access-control-allow-origin"),"https://salehdd.github.io");
  assert.equal(health.headers.get("cache-control"),"no-store");
  for(const method of ["POST","PUT","PATCH","DELETE"]){
    assert.equal((await worker.fetch(new Request(url+"/api/space",{method}),{DB})).status,405);
  }
  assert.equal((await worker.fetch(new Request(url+"/api/space",{method:"OPTIONS"}),{DB})).status,204);
  assert.equal((await worker.fetch(new Request(url+"/unknown"),{DB})).status,404);
  assert.equal(calls.length,1);
});
test("public Space response filters unsafe URLs and returns exact aggregate", async () => {
  const {DB,calls} = fakeDb({external:[{canonical_url:"https://example.org/story"},{canonical_url:"javascript:alert(1)"}],dailyPhoto:{image_url:"http://example.org/photo"}});
  const res=await worker.fetch(new Request("https://worker.invalid/api/space"),{DB});
  assert.equal(res.status,200);
  const data=await res.json();
  assert.equal(data.dailyPhoto,null);
  assert.equal(data.externalItems.length,1);
  assert.deepEqual(data.internalSummary,{total:41,stories:31});
  assert.equal(data.internalMetrics.length,30);
  assert(calls.some(x=>x.sql.includes("e.status = 'approved'")));
  assert(calls.some(x=>x.sql.includes("julianday(approved_at, '+1 day')")));
  assert(calls.some(x=>x.sql.includes("COUNT(DISTINCT story_id)")));
});
test("ingestion rejects malformed URLs and entities, continues to valid items", async () => {
  const {DB,calls} = fakeDb({sources:[{id:"fixture",feed_url:"https://example.org/atom",region:"Africa"}]});
  const actualFetch=globalThis.fetch;
  const now=new Date().toISOString();
  const xml='<feed><entry><title>Bad</title><link href="https://["/><updated>'+now+'</updated></entry><entry><title>Journalist sentenced &#99999999;</title><link rel="self" href="https://example.org/self"/><link rel="alternate" href="https://example.org/story?utm_source=test"/><updated>'+now+'</updated><id>valid</id></entry></feed>';
  globalThis.fetch=async()=>new Response(xml);
  try {
    let run;worker.scheduled({}, {DB},{waitUntil(p){run=p;}});
    const result=await run;
    assert.equal(result[0].valid,1);
    assert.equal(result[0].invalid,1);
    const insert=calls.find(x=>x.sql.startsWith("INSERT OR IGNORE"));
    assert(insert.sql.includes("'candidate'"));
    assert.equal(insert.values[3],"https://example.org/story");
    assert.equal(insert.values[10],"press_freedom");
    assert(calls.some(x=>x.sql.includes("canonical_url=?")&&x.sql.includes("status='candidate'")));
  } finally {globalThis.fetch=actualFetch;}
});
test("bounded feed read rejects oversize response", async () => {
  const {DB,calls} = fakeDb({sources:[{id:"large",feed_url:"https://example.org/large",region:"Africa"}]});
  const actualFetch=globalThis.fetch;
  globalThis.fetch=async()=>new Response("<rss>"+"a".repeat(1500000)+"</rss>");
  try {
    let run;worker.scheduled({}, {DB},{waitUntil(p){run=p;}});
    const result=await run;
    assert.equal(result[0].ok,false);
    assert.match(result[0].error,/feed_too_large/);
    assert(!calls.some(x=>x.sql.startsWith("INSERT")));
  } finally {globalThis.fetch=actualFetch;}
});
test("Space front end syntax, localized navigation, safe URL, exact metrics and expiry", async () => {
  const html=read("v4/space.html");
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
  assert.equal(new Set(ids).size,ids.length);
  const elements=Object.fromEntries([...ids,"dailyPhotoImage"].map(id=>[id,{innerHTML:"",textContent:"",setAttribute(){},addEventListener(){}}]));
  const ctx=vm.createContext({URL,URLSearchParams,Intl,Date,AbortController,console,location:{search:"?lang=fr",href:"https://example.org/v4/space.html?lang=fr"},history:{replaceState(){}},localStorage:{getItem(){return "night";}},document:{hidden:false,documentElement:{},body:{classList:{toggle(){}}},getElementById(id){return elements[id]},querySelector(){return {}},addEventListener(){}},window:{addEventListener(){}},fetch:()=>new Promise(()=>{}),setTimeout:()=>1,clearTimeout(){},setInterval(){}});
  vm.runInContext(script,ctx);
  assert.equal(elements.homeLink.textContent,"Accueil");
  assert.equal(elements.homeLink.href,"./index.html?lang=fr");
  assert.equal(vm.runInContext('safeUrl("javascript:alert(1)")',ctx),"");
  assert.equal(vm.runInContext('safeUrl("http://example.org/image",true)',ctx),"");
  vm.runInContext('payload={internalSummary:{total:41,stories:31},externalItems:[],generatedAt:new Date().toISOString()};render()',ctx);
  assert.match(elements.metrics.innerHTML,/41/);
  assert.match(elements.metrics.innerHTML,/31/);
  vm.runInContext('payload={internalMetrics:[{total:30}],externalItems:[],generatedAt:new Date().toISOString(),dailyPhoto:{image_url:"https://example.org/photo",approved_at:new Date(Date.now()-90000000).toISOString(),expires_at:new Date(Date.now()-1000).toISOString()}};render()',ctx);
  assert(!elements.metrics.innerHTML.includes('>30<'));
  assert(!elements.dailyPhoto.innerHTML.includes("<img"));
  vm.runInContext('payload.externalItems=[{title:"unsafe",source_name:"Fixture",published_at:new Date().toISOString(),canonical_url:"javascript:alert(1)"}];renderItems()',ctx);
  assert(!elements.media.innerHTML.includes("unsafe"));
});
test("home navigation integration and service-worker assets are scoped", () => {
  const home=read("v4/index.html");
  assert.match(home,/src="\.\/space-nav\.js\?v=20261221-2" defer/);
  assert.match(home,/id="spaceNavLink" href="\.\/space\.html" data-ar=/);
  assert.match(home,/updateViaCache:"none"/);
  assert.match(read("v4/_headers"),/Cache-Control: no-store/);
  new vm.Script(read("v4/space-nav.js"));
  const sw=read("v4/sw.js");
  assert.match(sw,/"\.\/space\.html"/);
  assert.match(sw,/"\.\/space-nav\.js\?v=20261221-2"/);
  new vm.Script(sw);
});


test("Space CORS allows only official V4 origins and V4 Pages previews", async () => {
 const {DB}=fakeDb();
 for(const origin of ["https://salehdd.github.io","https://alhidaa-v4.pages.dev","https://v4-dynamic-foundation.alhidaa-v4.pages.dev","https://1234.alhidaa-v4.pages.dev"]){
  const res=await worker.fetch(new Request("https://worker.invalid/api/health",{headers:{Origin:origin}}),{DB});
  assert.equal(res.headers.get("access-control-allow-origin"),origin);
  assert.equal(res.headers.get("vary"),"Origin");
 }
 for(const origin of ["https://alhidaa-v5.pages.dev","https://alhidaa-v4.pages.dev.attacker.invalid","https://evil.invalid","http://alhidaa-v4.pages.dev","null"]){
  const res=await worker.fetch(new Request("https://worker.invalid/api/health",{headers:{Origin:origin}}),{DB});
  assert.equal(res.headers.get("access-control-allow-origin"),null);
 }
});
test("Home daily-photo normalizer rejects stale approvals and unsafe image URLs",()=>{
 const html=read("v4/index.html");
 const start=html.indexOf("const dailyPhotoHttps="), end=html.indexOf("async function loadEditorialDailyPhoto()",start);
 assert(start>=0&&end>start);
 const ctx=vm.createContext({URL,Date});
 vm.runInContext(html.slice(start,end),ctx);
 const valid={image_url:"https://example.org/photo.jpg",approved_at:new Date(Date.now()-1000).toISOString(),expires_at:new Date(Date.now()+60000).toISOString(),title_ar:"صورة",source_url:"https://example.org/source"};
 ctx.photo=valid;assert.equal(vm.runInContext("normalizeDailyPhoto(photo).title",ctx),"صورة");
 for(const bad of [{...valid,image_url:"http://bad.invalid/photo"},{...valid,expires_at:new Date(Date.now()-1).toISOString()},{...valid,expires_at:new Date(Date.now()+90000000).toISOString()}]){
  ctx.photo=bad;assert.equal(vm.runInContext("normalizeDailyPhoto(photo)",ctx),null);
 }
});

test("V4 service worker prefers network, uses exact offline URLs, and ignores other services",async()=>{
  const handlers={};
  const own=new Map();
  const deleted=[],opened=[];
  const worker=read("v4/sw.js");
  const activeCache=worker.match(/const CACHE="([^"]+)"/)?.[1];
  assert(activeCache?.startsWith("alhidaa-v4-"));
  const oldKeys=["alhidaa-v4-glass-11","alhidaa-v4-glass-17","alhidaa-v4-glass-27"].filter(k=>k!==activeCache);
  let mode="online",claimed=false,skipped=false,cacheWriteFailure=false,networkOptions;
  const scope="https://example.org/v4/";
  const key=req=>typeof req==="string"?req:req.url;
  const cache={async match(req){return own.get(key(req))?.clone()},async put(req,res){if(cacheWriteFailure)throw Error("quota");own.set(key(req),res.clone())}};
  const ctx=vm.createContext({
    URL,Request,Response,
    self:{registration:{scope},addEventListener(type,fn){handlers[type]=fn},async skipWaiting(){skipped=true},clients:{async claim(){claimed=true}}},
    caches:{async open(name){opened.push(name);return cache},async keys(){return [...oldKeys,activeCache,"alhidaa-v3-glass","other"]},async delete(name){deleted.push(name)}},
    async fetch(req,opts){networkOptions=opts;if(mode==="offline")throw Error("offline");if(mode==="404")return new Response("not found",{status:404});return new Response("fresh "+key(req))}
  });
  vm.runInContext(worker,ctx);
  let work;
  handlers.install({waitUntil(p){work=p}});await work;assert(skipped);
  handlers.activate({waitUntil(p){work=p}});await work;assert(claimed);assert.deepEqual(deleted,oldKeys);assert.deepEqual([...new Set(opened)],[activeCache]);
  const url=scope+"space-nav.js?v=20261221-2";
  own.set(url,new Response("stale"));
  const request=path=>new Request(path);
  const respond=req=>{let promise;handlers.fetch({request:req,respondWith(p){promise=p}});return promise};
  assert.equal(await (await respond(request(url))).text(),"fresh "+url);
  assert.equal(networkOptions.cache,"no-store");
  cacheWriteFailure=true;assert.equal(await (await respond(request(url))).text(),"fresh "+url);cacheWriteFailure=false;
  mode="404";assert.equal((await respond(request(url))).status,404);
  mode="offline";assert.equal(await (await respond(request(url))).text(),"fresh "+url);
  assert.equal((await respond(request(scope+"missing.js"))).status,503);
  assert.equal(respond(request("https://example.org/v3/index.html")),undefined);
  assert.equal(respond(request("https://example.org/v4/api/space")),undefined);
  assert.equal(respond(request("https://example.org/api/space")),undefined);
  assert.equal(respond(request("https://elsewhere.example/image.jpg")),undefined);
  assert.equal(respond(new Request(scope+"index.html",{method:"POST"})),undefined);
  assert.equal(respond(request(scope+"bulletin-20261222-lamia.mp3")),undefined);
  assert.equal(respond(new Request(scope+"bulletin-20261222-lamia.mp3",{headers:{Range:"bytes=0-1"}})),undefined);
});

test("Editorial cards expire at 20 hours; institutional reports and the selected lead stay until explicit instruction",()=>{
 const home=read("v4/index.html");
 const at=home.indexOf("function storyPublishedAt("),end=home.indexOf("function formatRelativePublication(",at);
 const policyStart=home.indexOf("const editorialCardPolicy="),policyEnd=home.indexOf("function rebuildStoryCollections()",policyStart);
 assert(at>=0&&end>at&&policyStart>=0&&policyEnd>policyStart);
 const context=vm.createContext({Date});
 vm.runInContext(home.slice(at,end)+"\n"+home.slice(policyStart,policyEnd),context);
 const now=Date.parse("2026-12-22T01:30:00Z"),hours=h=>new Date(now-h*3600000).toISOString();
 const entries=[
 {id:"lead",publishedAt:hours(240),featured:true},
 {id:"fresh",publishedAt:hours(1),featured:true},
 {id:"19h59",publishedAt:hours(19.99)},
 {id:"20h",publishedAt:hours(20)},
 {id:"old",publishedAt:hours(72)},
 {id:"alhidaa-report-1",publishedAt:hours(240)},
 {id:"report-by-category",publishedAt:hours(240),cat:"تقارير صحيفة الحِداء · اقتصاد"},
 {id:"scheduled",publishedAt:hours(-1)},
 {id:"alhidaa-report-future",publishedAt:hours(-1)}
 ];
 context.entries=entries;context.now=now;
 const visible=vm.runInContext("JSON.stringify(selectEditorialCards(entries,now,{lifetimeHours:20,leadId:'lead',withdrawnCardKeys:[]}).cards.map(s=>s.id))",context);
 assert.deepEqual(JSON.parse(visible),["fresh","19h59","lead","alhidaa-report-1","report-by-category"]);
 const manual=vm.runInContext('JSON.stringify(selectEditorialCards(entries,now,{lifetimeHours:20,leadId:"fresh",withdrawnCardKeys:["lead","alhidaa-report-1"]}).cards.map(s=>s.id))',context);
 assert.deepEqual(JSON.parse(manual),["fresh","19h59","report-by-category"]);
 const futureLead=vm.runInContext('selectEditorialCards(entries,now,{lifetimeHours:20,leadId:"scheduled",withdrawnCardKeys:[]}).lead',context);
 assert.equal(futureLead,null);
 const catalog=read("v4/stories-catalog.js");
 const actual=vm.createContext({Date});
 vm.runInContext(read("v4/news-2026-12-21.js")+"\n"+catalog+"\n"+home.slice(at,end)+"\n"+home.slice(policyStart,policyEnd),actual);
 const selected=JSON.parse(vm.runInContext('JSON.stringify(selectEditorialCards(stories,Date.parse("2027-01-01T00:00:00Z")).cards.map(s=>s.id))',actual));
 const leadId=vm.runInContext("editorialCardPolicy.leadId",actual);
 assert.equal(vm.runInContext('selectEditorialCards(stories,Date.parse("2027-01-01T00:00:00Z")).lead?.id',actual),leadId);
 assert(selected.includes(leadId));
 assert(vm.runInContext('selectEditorialCards(stories,Date.parse("2027-01-01T00:00:00Z")).cards.every((s,i,a)=>!i||storyPublishedAt(a[i-1])>=storyPublishedAt(s))',actual),"Cards must remain newest first");
 // Assert that every published institution report is retained, not a fixed editorial count.
 const reportIds=JSON.parse(vm.runInContext('JSON.stringify(stories.filter(s=>typeof s.id==="string"&&s.id.startsWith("alhidaa-report-")&&storyPublishedAt(s)>0&&storyPublishedAt(s)<=Date.parse("2027-01-01T00:00:00Z")).map(s=>s.id))',actual));
 assert(reportIds.length>=7,"Original institutional reports must remain present");
 assert(reportIds.includes("alhidaa-report-snim-sales-20261222"),"SNIM institutional report must remain present");
 assert.deepEqual(selected.filter(id=>typeof id==="string"&&id.startsWith("alhidaa-report-")).sort(),reportIds.sort());
 assert.equal(new Set(selected).size,selected.length);
 assert.equal(selected.length,new Set([...reportIds,leadId]).size);
});

test("Audio bulletin chooses the selected lead and newest published summaries, never full texts or stale releases",()=>{
 const context=vm.createContext({Date});
 vm.runInContext(read("v4/bulletin-player.js"),context);
 const now=Date.parse("2026-12-22T02:00:00Z");
 const mk=(id,age,report=false)=>({id,title:id,titleFr:"FR "+id,desc:"Résumé "+id,descFr:"Texte "+id,full:"DO NOT READ FULL ARTICLE",time:now-age*3600000,report});
 context.now=now;context.lead=mk("lead",200);
 context.source=[context.lead,mk("old",21),mk("future",-1),mk("report",1,true),mk("fresh-3",3),mk("fresh-1",1),mk("fresh-2",2)];
 const ar=JSON.parse(vm.runInContext('JSON.stringify(makeBulletinItems(source,lead,"ar",now,s=>s.time,s=>s.report))',context));
 assert.deepEqual(ar.map(x=>x.title),["lead","fresh-1","fresh-2","fresh-3"]);
 assert(ar.every(x=>!x.text.includes("DO NOT READ")));
 const fr=JSON.parse(vm.runInContext('JSON.stringify(makeBulletinItems(source,lead,"fr",now,s=>s.time,s=>s.report))',context));
 assert(fr.every(x=>x.title.startsWith("FR ")));
 assert.equal(vm.runInContext('makeBulletinItems([],null,"ar",now,s=>s.time,s=>s.report).length',context),0);
});
test("Audio bulletin is opt-in, tracks speech, pauses and resumes, stops, localizes and handles unsupported voices",()=>{
 const elements=new Map();function element(){return {attrs:{},dataset:{},style:{setProperty(k,v){this[k]=v}},handlers:{},textContent:"",setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){this.handlers[k]=fn},click(){this.handlers.click?.()},getBoundingClientRect(){return {left:0,width:100}}}}
 const root=element();root.querySelector=selector=>{if(!elements.has(selector))elements.set(selector,element());return elements.get(selector)};
 const calls=[],utterances=[],timers=new Map();let seq=0,language="ar";
 const engine={speak(u){calls.push("speak");utterances.push(u)},cancel(){calls.push("cancel")},pause(){calls.push("pause")},resume(){calls.push("resume")},getVoices(){return [{name:"Mariam",lang:"ar-SA"},{name:"French",lang:"fr-FR"}]}};
 class Utterance{constructor(text){this.text=text}}
 const context=vm.createContext({root,engine,Utterance,options:{language:()=>language,items:l=>[{title:"1",text:l+" first"},{title:"2",text:l+" second"}]},setTimeout(fn){const id=++seq;timers.set(id,fn);return id},clearTimeout(id){timers.delete(id)}});
 vm.runInContext(read("v4/bulletin-player.js"),context);
 const player=vm.runInContext("initBulletinPlayer(root,{...options,engine,Utterance})",context);
 const play=root.querySelector("[data-bulletin-toggle]"),stop=root.querySelector("[data-bulletin-stop]"),progress=root.querySelector("[data-bulletin-progress]");
 assert.equal(root.dataset.state,"idle");assert.deepEqual(calls,[]);assert(stop.disabled);
 play.click();assert.equal(root.dataset.state,"loading");assert.equal(utterances.length,1);assert.equal(utterances[0].voice.lang,"ar-SA");
 utterances[0].onstart();assert.equal(root.dataset.state,"playing");
 utterances[0].onboundary({charIndex:8});assert(Number(progress.attrs["aria-valuenow"])>0);
 play.click();assert.equal(root.dataset.state,"paused");assert.equal(calls.at(-1),"pause");
 play.click();assert.equal(root.dataset.state,"playing");assert.equal(calls.at(-1),"resume");
 utterances[0].onend();assert.equal(utterances.length,2);utterances[1].onstart();utterances[1].onend();assert.equal(root.dataset.state,"done");assert.equal(progress.attrs["aria-valuenow"],"100");
 play.click();const stale=utterances.at(-1).onend;stop.click();assert.equal(root.dataset.state,"idle");stale();assert.equal(root.dataset.state,"idle");
 language="fr";player.refreshLanguage();assert.equal(play.attrs["aria-label"],"Écouter le résumé");play.click();assert.equal(utterances.at(-1).voice.lang,"fr-FR");
 utterances.at(-1).onerror();assert.equal(root.dataset.state,"error");assert.equal(timers.size,0);
 vm.runInContext("initBulletinPlayer(root,{...options,engine:null,Utterance:null})",context);assert.equal(root.dataset.state,"unavailable");assert(play.disabled);
});

test("Recorded edition is valid only for the exact current language, items and publication window",()=>{
 const context=vm.createContext({Date});
 vm.runInContext(read("v4/bulletin-player.js")+"\n"+read("v4/bulletin-recordings.js"),context);
 const track=vm.runInContext("bulletinEditions[0]",context);
 context.items=Array.from(track.items,text=>({text}));
 context.now=Date.parse("2026-12-22T01:30:00Z");
 assert.equal(vm.runInContext('availableBulletinRecordings(bulletinEditions,"ar",items,now).length',context),1);
 assert.equal(vm.runInContext('availableBulletinRecordings(bulletinEditions,"fr",items,now).length',context),0);
 assert.equal(vm.runInContext('availableBulletinRecordings(bulletinEditions,"ar",items,Date.parse("2026-12-21")).length',context),0);
 assert.equal(vm.runInContext('availableBulletinRecordings(bulletinEditions,"ar",items,Date.parse(bulletinEditions[0].expiresAt)).length',context),0);
 context.items[1].text+=" updated";
 assert.equal(vm.runInContext('availableBulletinRecordings(bulletinEditions,"ar",items,now).length',context),0);
 const audio=readFileSync(new URL("v4/bulletin-20261222-lamia.mp3",root));
 assert.equal(createHash("sha256").update(audio).digest("hex"),"803b2bdef91d1e3302083c0c0451f0565140887494f805401d11a0c6f5d8308e");
});
test("Recorded bulletin plays, pauses, resumes and switches to real installed male and female voices",()=>{
 const elements=new Map();function element(){return {attrs:{},dataset:{},style:{setProperty(k,v){this[k]=v}},handlers:{},textContent:"",setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){this.handlers[k]=fn},click(){this.handlers.click?.()},getBoundingClientRect(){return {left:0,width:100}}}}
 const root=element();root.querySelector=selector=>{if(!elements.has(selector))elements.set(selector,element());return elements.get(selector)};
 let time=Date.parse("2026-12-22T01:30:00Z"),plays=0,pauses=0,utterances=[];
 const selector=Object.assign(element(),{replaceChildren(...options){this.options=options},append(option){this.options.push(option)}});
 const engine={getVoices(){return [{name:"Maged",lang:"ar-EG"},{name:"Mariam",lang:"ar-SA"},{name:"Other",lang:"en-US"}]},cancel(){},speak(u){utterances.push(u)},pause(){},resume(){}};
 const audio={duration:77.71425,currentTime:0,play(){plays++;return Promise.resolve()},pause(){pauses++},removeAttribute(name){delete this[name]},load(){}};
 class Utterance{constructor(text){this.text=text}}
 const context=vm.createContext({root,engine,Utterance,selector,audio,Date,now:()=>time,makeOption:element,setTimeout:()=>1,clearTimeout(){}});
 vm.runInContext(read("v4/bulletin-player.js")+"\n"+read("v4/bulletin-recordings.js"),context);
 const player=vm.runInContext('initBulletinPlayer(root,{engine,Utterance,voiceSelector:selector,audio,recordings:bulletinEditions,language:()=>"ar",items:()=>bulletinEditions[0].items.map(text=>({text})),now,makeOption})',context);
 const play=root.querySelector("[data-bulletin-toggle]"),stop=root.querySelector("[data-bulletin-stop]"),progress=root.querySelector("[data-bulletin-progress]");
 assert.equal(selector.value,"recorded:lamia-20261222");assert.equal(plays,0);
 assert(selector.options.some(o=>o.value==="device:Maged"&&o.textContent.includes("رجالي")));
 assert(selector.options.some(o=>o.value==="device:Mariam"&&o.textContent.includes("نسائي")));
 assert(!selector.options.some(o=>o.value==="device:Other"));
 play.click();assert.equal(plays,1);assert.equal(root.dataset.audioMode,"recorded");assert.equal(root.dataset.state,"loading");assert.equal(audio.src,"./bulletin-20261222-lamia.mp3");
 audio.onplaying();assert.equal(root.dataset.state,"playing");
 audio.currentTime=38;audio.ontimeupdate();assert.equal(progress.attrs["aria-valuenow"],"49");
 play.click();assert.equal(root.dataset.state,"paused");assert.equal(pauses,1);
 play.click();audio.onplaying();assert.equal(plays,2);assert.equal(root.dataset.state,"playing");
 audio.onended();assert.equal(root.dataset.state,"done");assert.equal(progress.attrs["aria-valuenow"],"100");
 selector.value="device:Maged";selector.handlers.change();play.click();
 assert.equal(root.dataset.audioMode,"device");assert.equal(utterances.at(-1).voice.name,"Maged");
 stop.click();assert.equal(root.dataset.state,"idle");assert(!audio.src);
 time=Date.parse("2026-12-22T16:00:00Z");player.refreshAvailable();
 assert(!selector.options.some(o=>o.value.startsWith("recorded:")));
});

test("Earlier edition is distinctly labeled, separate from current news and expires on time",()=>{
 const elements=new Map();function element(){return {attrs:{},dataset:{},style:{setProperty(k,v){this[k]=v}},handlers:{},textContent:"",setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){this.handlers[k]=fn},click(){this.handlers.click?.()},getBoundingClientRect(){return {left:0,width:100}}}}
 const root=element();root.querySelector=selector=>{if(!elements.has(selector))elements.set(selector,element());return elements.get(selector)};
 let time=Date.parse("2026-12-22T10:00:00Z"),withVoices=true,plays=0;
 const selector=Object.assign(element(),{replaceChildren(...options){this.options=options},append(option){this.options.push(option)}});
 const engine={getVoices(){return withVoices?[{name:"Mariam",lang:"ar-SA"}]:[]},cancel(){},speak(){},pause(){},resume(){}};
 const audio={duration:77.71425,currentTime:0,play(){plays++;return Promise.resolve()},pause(){},removeAttribute(name){delete this[name]},load(){}};
 class Utterance{constructor(text){this.text=text}}
 const context=vm.createContext({root,engine,Utterance,selector,audio,Date,Intl,now:()=>time,makeOption:element,setTimeout:()=>1,clearTimeout(){}});
 vm.runInContext(read("v4/bulletin-player.js")+"\n"+read("v4/bulletin-recordings.js"),context);
 const player=vm.runInContext('initBulletinPlayer(root,{engine,Utterance,voiceSelector:selector,audio,recordings:bulletinEditions,language:()=>"ar",items:()=>[{title:"New",text:"New story"}],now,makeOption})',context);
 assert.equal(selector.value,"device:Mariam");
 assert(selector.options.some(o=>o.value==="earlier:lamia-20261222"&&o.textContent.includes("تسجيل سابق")&&o.textContent.includes("لمياء")));
 assert(!selector.options.some(o=>o.value.startsWith("recorded:")));
 withVoices=false;player.refreshAvailable();assert.equal(selector.value,"earlier:lamia-20261222");
 assert(root.querySelector("[data-bulletin-status]").textContent.includes("تسجيل سابق"));
 root.querySelector("[data-bulletin-toggle]").click();assert.equal(plays,1);
 audio.onplaying();assert(root.querySelector("[data-bulletin-status]").textContent.includes("تسجيل سابق"));
 root.querySelector("[data-bulletin-stop]").click();
 time=Date.parse("2026-12-22T16:00:00Z");player.refreshAvailable();assert(!selector.options.some(o=>o.value.startsWith("earlier:")));
});
