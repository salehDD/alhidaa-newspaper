import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
const script = fs.readFileSync(new URL("../v4/navigation-memory.js",import.meta.url),"utf8");

function makePage(storage,{url="https://alhidaa.test/",referrer="",state=null,type="navigate",legacyType=null,scroll=0,innerScroll=0,reportTop=1200}={}) {
  let y=scroll,back=0;
  const callbacks=new Map(),docCallbacks=new Map(),frames=[];
  const history={state,length:3,replaceState(value){this.state=value},back(){back++}};
  const region={id:"hubPanel",clientHeight:600,clientWidth:360,scrollHeight:2200,scrollWidth:360,scrollTop:innerScroll,scrollLeft:0,style:{},
    closest:selector=>selector==="[id]"?region:null,contains:el=>el===report,getBoundingClientRect:()=>({top:2000-y,height:600})};
  const report={id:"",href:"https://alhidaa.test/article.html?id=report",target:"",
    closest:selector=>selector==="a[href]"?report:selector==="[id]"?region:null,
    getBoundingClientRect:()=>({top:2000-y+reportTop-region.scrollTop,height:90})};
  const details={id:"eventDetails",open:false};
  const stage={id:"stage",clientHeight:400,clientWidth:360,scrollHeight:400,scrollWidth:360,
    closest:s=>s==="[id]"?stage:null,getBoundingClientRect:()=>({top:900-y,height:400})};
  const doc={referrer,documentElement:{style:{},scrollHeight:4300},
    querySelectorAll:s=>s==="details"?[details]:s==="[id]"?[stage,region]:s==="a[href]"?[report]:[],
    elementFromPoint:()=>stage,getElementById:id=>id==="hubPanel"?region:id==="stage"?stage:null,
    addEventListener:(ev,f)=>{const a=docCallbacks.get(ev)||[];a.push(f);docCallbacks.set(ev,a)}};
  const context={URL,Date,Math,Map,Array,Number,console,location:new URL(url),history,document:doc,
    performance:{getEntriesByType:()=>legacyType===null?[{type}]:[],navigation:{type:legacyType}},sessionStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    innerWidth:390,innerHeight:844,scrollX:0,getComputedStyle:el=>({position:"relative",overflowY:el===region?"auto":"visible",overflowX:"visible"}),
    requestAnimationFrame:f=>{frames.push(f);return frames.length},cancelAnimationFrame(){},setTimeout:()=>1,clearTimeout(){},queueMicrotask,
    addEventListener:(ev,f)=>{const a=callbacks.get(ev)||[];a.push(f);callbacks.set(ev,a)},scrollTo:(_x,next)=>{y=next}};
  Object.defineProperty(context,"scrollY",{get:()=>y});
  context.window=context;vm.createContext(context);vm.runInContext(script,context);
  function clickBack(){
    const a={matches:()=>true,hasAttribute:()=>false,closest:()=>a,id:"back",href:"https://alhidaa.test/index.html",target:""};
    const e={button:0,target:a,preventDefault(){this.defaultPrevented=true}};
    for(const f of docCallbacks.get("click")||[])f(e);
    return !!e.defaultPrevented;
  }
  return {nav:context.AlhidaaNavigation,history,report,region,stage,details,back:()=>back,y:()=>y,
    docEvent:ev=>(docCallbacks.get(ev)||[]).forEach(f=>f()),
    event:(ev,arg={})=>(callbacks.get(ev)||[]).forEach(f=>f(arg)),
    tick:()=>{const f=frames.shift();f?.()},clickBack};
}
test("internal return restores the exact card identity, page position and expandable sections",()=>{
  const store=new Map(),home=makePage(store,{scroll:800});
  home.details.open=true;
  home.nav.register({capture:()=>({cardKey:"story-6",cardIndex:5,panel:"articles"})});
  home.nav.prepare("./article.html?id=story-6",home.stage);
  assert.equal(home.history.state.alhidaaNavV1.snapshot.custom.cardKey,"story-6");
  const article=makePage(store,{url:"https://alhidaa.test/article?id=story-6",referrer:"https://alhidaa.test/"});
  assert.equal(article.nav.hasPrevious,true);
  assert.equal(article.clickBack(),true);assert.equal(article.back(),1);
  const returned=makePage(store,{state:home.history.state,type:"back_forward"});
  assert.equal(returned.nav.saved.cardKey,"story-6");returned.docEvent("DOMContentLoaded");
  assert.equal(returned.y(),800);assert.equal(returned.details.open,true);
});
test("scrollable reports list restores the same report even when new items shift it",()=>{
  const store=new Map(),home=makePage(store,{scroll:1900,innerScroll:950});
  home.nav.prepare(home.report.href,home.report);
  const snapshot=home.history.state.alhidaaNavV1.snapshot;
  assert.equal(snapshot.regions[0].y,950);
  assert.equal(snapshot.regions[0].anchor.offset,250);
  const returned=makePage(store,{state:home.history.state,type:"back_forward",reportTop:1400});
  returned.docEvent("DOMContentLoaded");
  assert.equal(returned.region.scrollTop,1150);
  assert.equal(returned.y(),1900);
  // User-driven/automated focus scrolling must not be overwritten by later retries.
  returned.region.scrollTop=1300;
  returned.nav.refresh();returned.tick();
  assert.equal(returned.region.scrollTop,1300);
  assert.equal(returned.nav.restoring,false);
});
test("explicit home reset clears the old snapshot while new external links cannot back out of the site",()=>{
  const store=new Map(),home=makePage(store,{scroll:800});
  home.nav.register({capture:()=>({cardKey:"old-story"})});
  home.nav.prepare("./article?id=old-story",home.stage);
  const returned=makePage(store,{state:home.history.state,type:"back_forward"});
  assert.equal(returned.nav.saved.cardKey,"old-story");returned.nav.reset();
  assert.equal(returned.nav.saved,null);assert.equal(returned.history.state.alhidaaNavV1.snapshot,null);
  assert.equal(returned.nav.restoring,false);
  const deep=makePage(new Map(),{url:"https://alhidaa.test/article?id=story-9",referrer:"https://other.test/"});
  assert.equal(deep.nav.hasPrevious,false);assert.equal(deep.clickBack(),false);
});

test("Safari native history traversal recovers a lost history.state from the tab-local backup",()=>{
  const store=new Map(),home=makePage(store,{scroll:800,innerScroll:350});
  home.nav.register({capture:()=>({cardKey:"exact-card",cardIndex:7,panel:"articles"})});
  home.nav.prepare("./article?id=exact-card",home.stage);
  makePage(store,{url:"https://alhidaa.test/article?id=exact-card",referrer:"https://alhidaa.test/"});
  const returned=makePage(store,{state:null,type:"back_forward"});
  assert.equal(returned.nav.saved.cardKey,"exact-card");returned.docEvent("DOMContentLoaded");
  assert.equal(returned.y(),800);assert.equal(returned.region.scrollTop,350);
  const legacy=makePage(store,{state:null,legacyType:2});
  assert.equal(legacy.nav.saved.cardKey,"exact-card");
  const fresh=makePage(store,{state:null,type:"navigate"});
  assert.equal(fresh.nav.saved,null);
});
test("Safari back-forward cache cannot replace a just-saved card with stale history.state",()=>{
  const store=new Map(),home=makePage(store,{scroll:800});
  let restored=null;
  home.nav.register({capture:()=>({cardKey:"new-card",cardIndex:4}),restore:s=>{restored=s}});
  const outdated=JSON.parse(JSON.stringify(home.history.state));
  home.nav.prepare("./article?id=new-card",home.stage);
  home.event("pagehide");
  home.history.state=outdated;
  home.event("pageshow",{persisted:true});
  assert.equal(restored.cardKey,"new-card");
  assert.equal(home.nav.saved.cardKey,"new-card");
  assert.equal(home.history.state.alhidaaNavV1.snapshot.custom.cardKey,"new-card");
});
test("a failed replaceState write on the outgoing Safari page still preserves the clicked card",()=>{
  const store=new Map(),home=makePage(store,{scroll:800});
  home.nav.register({capture:()=>({cardKey:"stored-card",cardIndex:6})});
  home.history.replaceState=()=>{throw new Error("WebKit history unavailable")};
  home.nav.prepare("./article?id=stored-card",home.stage);
  assert.equal(home.history.state.alhidaaNavV1.snapshot,undefined);
  const returned=makePage(store,{state:home.history.state,type:"back_forward"});
  assert.equal(returned.nav.saved.cardKey,"stored-card");
});
