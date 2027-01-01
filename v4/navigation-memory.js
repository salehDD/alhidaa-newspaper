/* Alhidaa: each history entry owns its own browsing position. */
(() => {
  "use strict";
  const KEY = "alhidaaNavV1", PENDING = "alhidaa_nav_pending_v1", MEMORY = "alhidaa_nav_entries_v2";
  // WebKit may expose the legacy navigation type, especially in restored tabs.
  const navType = performance.getEntriesByType?.("navigation")[0]?.type ||
    (performance.navigation?.type===2?"back_forward":performance.navigation?.type===1?"reload":"navigate");
  const historyTraversal = navType==="back_forward" || navType==="reload";
  const canonical = value => {
    try {
      const u = new URL(value, location.href);
      if (u.origin !== location.origin) return "";
      const path = u.pathname.replace(/\/index(?:\.html)?$/i, "/").replace(/\.html$/i, "");
      u.searchParams.sort();
      return path + u.search;
    } catch { return ""; }
  };
  const pages = /(?:\/|\/(?:index|article|space|research|tools|about|essay-1956|privacy|opinion|saved)(?:\.html)?)$/i;
  const validPage = value => {
    try { const u = new URL(value, location.href); return u.origin === location.origin && pages.test(u.pathname); }
    catch { return false; }
  };
  const readMemory = () => {
    try { const items = JSON.parse(sessionStorage.getItem(MEMORY)||"[]"); return Array.isArray(items)?items:[]; }
    catch { return []; }
  };
  const writeMemory = items => {
    try { sessionStorage.setItem(MEMORY,JSON.stringify(items.slice(0,40))); } catch {}
  };
  function remember(record) {
    if (!record?.id || !record.snapshot) return;
    const route=canonical(location.href);
    if (!route) return;
    const now=Date.now();
    const items=readMemory().filter(x=>x?.id!==record.id && now-(Number(x?.at)||0)<86400000);
    writeMemory([{id:record.id,route,previous:record.previous||null,snapshot:record.snapshot,at:now},...items]);
  }
  function recover(id,byRoute=false) {
    const route=canonical(location.href),now=Date.now();
    return readMemory().find(x=>x?.route===route && now-(Number(x.at)||0)<86400000 &&
      (id?x.id===id:byRoute) && x.snapshot) || null;
  }
  function forget(id) {
    writeMemory(readMemory().filter(x=>x?.id!==id));
  }
  function latest(...snapshots) {
    return snapshots.filter(Boolean).sort((a,b)=>(Number(b.savedAt)||0)-(Number(a.savedAt)||0))[0] || null;
  }
  const read = () => history.state?.[KEY] || null;
  const write = entry => {
    try { history.replaceState({...(history.state || {}), [KEY]: entry}, "", location.href); }
    catch {}
  };
  let entry = read();
  // A native Safari back gesture can restore a document without its latest
  // replaceState payload. Keep a tab-local redundant copy, used only for
  // legitimate history traversal (never a fresh address-bar visit).
  if (!entry?.id && historyTraversal) {
    const cached=recover(null,true);
    if (cached) { entry={id:cached.id,previous:cached.previous,snapshot:cached.snapshot};write(entry); }
  }
  if (!entry?.id) {
    let previous = null;
    try {
      const pending = JSON.parse(sessionStorage.getItem(PENDING) || "null");
      // A redirect from /article.html to /article is equivalent; foreign or stale
      // navigation must never cause the site's back button to exit the site.
      if (navType === "navigate" && pending && Date.now() - pending.at < 30000 &&
          pending.to === canonical(location.href) && pending.from === canonical(document.referrer) &&
          pending.from !== pending.to && validPage(document.referrer)) previous = pending.from;
      if (navType === "navigate") sessionStorage.removeItem(PENDING);
    } catch {}
    entry = {id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2), previous};
    write(entry);
  }
  try { history.scrollRestoration = "manual"; } catch {}
  const cachedInitial=recover(entry.id);
  let initial = latest(entry.snapshot,cachedInitial?.snapshot), hooks = null, prepared = false, restoring = !!initial;
  const motionRoot=document.documentElement;
  const setRestoreMotion=on=>{if(on)motionRoot.dataset.ahRestoring="true";else delete motionRoot.dataset.ahRestoring};
  motionRoot.dataset.ahNavMotion=historyTraversal||initial?"restore":entry.previous?"forward":"fresh";
  setRestoreMotion(restoring);
  // The newspaper’s motion preference applies to every page, not only the home settings.
  function syncMotionPreference(){
    let reduced=false;try{reduced=!!JSON.parse(localStorage.getItem("alhidaa_preferences_v1")||"{}")?.reduceMotion}catch{}
    motionRoot.dataset.ahReducedMotion=String(reduced);document.body?.classList.toggle("reduce-motion",reduced);
  }
  syncMotionPreference();
  function bindMotionPreference(){
    syncMotionPreference();if(!document.body||typeof MutationObserver!=="function")return;
    new MutationObserver(()=>{const value=String(document.body.classList.contains("reduce-motion"));if(motionRoot.dataset.ahReducedMotion!==value)motionRoot.dataset.ahReducedMotion=value}).observe(document.body,{attributes:true,attributeFilter:["class"]});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bindMotionPreference,{once:true});else bindMotionPreference();
  window.addEventListener("storage",e=>{if(e.key==="alhidaa_preferences_v1"||e.key===null)syncMotionPreference()});
  if (initial && initial!==entry.snapshot) { entry={...entry,snapshot:initial};write(entry); }
  let frame = 0, retries = [], deadline = 0, clickTarget = null, lastApplied = null, restoreStarted = false;
  const readerPanels = ["ahReadSmart","ahReadProof"];
  const regionWrites = new Map();
  const detailsKey = (el, i) => el.id ? "id:" + el.id : "n:" + i;
  const usable = el => el && !el.closest("[hidden]") && el.getBoundingClientRect().height > 0;
  function identify(el) {
    if (!el) return null;
    const card = el.closest?.("#stage .card");
    if (card) el = document.getElementById("stage");
    const a = el.closest?.("a[href]");
    if (a && !a.id) return {href: a.href};
    const named = el.closest?.("[id]");
    return named ? {id: named.id} : null;
  }
  function findAnchor(anchor) {
    if (!anchor) return null;
    if (anchor.id) return document.getElementById(anchor.id);
    if (anchor.href) return Array.from(document.querySelectorAll("a[href]")).find(a => a.href === anchor.href) || null;
    return null;
  }
  function captureRegions(anchor, element) {
    const regions = [];
    for (const el of document.querySelectorAll("[id]")) {
      if (!el.clientHeight || !el.clientWidth) continue;
      const style = getComputedStyle(el);
      const scrolls = value => /^(auto|scroll|overlay)$/.test(value);
      if (!(scrolls(style.overflowY) && el.scrollHeight > el.clientHeight+1) &&
          !(scrolls(style.overflowX) && el.scrollWidth > el.clientWidth+1)) continue;
      if (!usable(el)) continue;
      const saved = {id:el.id,x:el.scrollLeft,y:el.scrollTop};
      if (anchor && element && element !== el && el.contains(element) && usable(element)) {
        saved.anchor = {...anchor, offset:element.getBoundingClientRect().top - el.getBoundingClientRect().top};
      }
      regions.push(saved);
    }
    return regions;
  }
  function restoreRegions() {
    for (const saved of initial?.regions || []) {
      const region = document.getElementById(saved.id);
      if (!usable(region) || !region.clientHeight || !region.clientWidth) continue;
      let y = Number(saved.y)||0, x = Number(saved.x)||0;
      const target = findAnchor(saved.anchor);
      if (usable(target) && region.contains(target) && Number.isFinite(saved.anchor?.offset)) {
        y = region.scrollTop + target.getBoundingClientRect().top - region.getBoundingClientRect().top - saved.anchor.offset;
      }
      y = Math.max(0,Math.min(y,region.scrollHeight-region.clientHeight));
      // Negative horizontal scroll positions are valid in right-to-left containers.
      const last = regionWrites.get(saved.id);
      const sameLayout = last && last.height===region.scrollHeight && last.width===region.scrollWidth &&
        Math.abs(last.targetY-y)<2 && Math.abs(last.targetX-x)<2;
      if (sameLayout && (Math.abs(last.y-region.scrollTop)>4 || Math.abs(last.x-region.scrollLeft)>4)) {
        stopRestore(); return false;
      }
      if (Math.abs(region.scrollTop-y)>1 || Math.abs(region.scrollLeft-x)>1) {
        const old = region.style.scrollBehavior;
        region.style.scrollBehavior = "auto";
        region.scrollTop = y; region.scrollLeft = x;
        region.style.scrollBehavior = old;
      }
      regionWrites.set(saved.id,{x:region.scrollLeft,y:region.scrollTop,targetX:x,targetY:y,height:region.scrollHeight,width:region.scrollWidth});
    }
    return true;
  }
  function capture(target, context) {
    const y = window.scrollY, x = window.scrollX;
    let anchor = identify(target);
    // A nav click can be in a fixed header. Prefer the content at the reading
    // position if no meaningful, visible target exists.
    let element = findAnchor(anchor);
    const fixed = el => el && ["fixed","sticky"].includes(getComputedStyle(el).position);
    if (!usable(element) || fixed(element) || element.closest("header,nav")) {
      const sample = document.elementFromPoint(Math.round(innerWidth * .5), Math.min(innerHeight - 1, 150));
      anchor = identify(sample); element = findAnchor(anchor);
    }
    const regions = captureRegions(anchor,element);
    if (y > 0 && usable(element) && !fixed(element)) anchor.offset = element.getBoundingClientRect().top;
    else anchor = null;
    const details = Array.from(document.querySelectorAll("details")).map((el, i) => [detailsKey(el,i),el.open]);
    let custom = null;
    try { custom = hooks?.capture?.(target, context) || null; } catch (e) { console.warn("Navigation state:",e); }
    const readerPanel = readerPanels.find(id => document.getElementById(id)?.getAttribute("aria-expanded")==="true") || "";
    const snapshot = {x,y,anchor,details,custom,readerPanel,regions,savedAt:Date.now()};
    entry = {...entry,snapshot};
    // Store before touching history: native WebKit back navigation can freeze
    // this page immediately, and the session copy survives a discarded document.
    remember(entry);
    write(entry);
    return snapshot;
  }
  function prepare(url, target = null, context = null) {
    if (!validPage(url)) return;
    const to = canonical(url), from = canonical(location.href);
    if (!to || !from || to === from) return;
    capture(target || clickTarget,context); prepared = true;
    try { sessionStorage.setItem(PENDING,JSON.stringify({from,to,at:Date.now()})); } catch {}
  }
  function stopRestore() {
    restoring = false;setRestoreMotion(false);
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    retries.forEach(clearTimeout); retries = [];
  }
  function restoreDetails() {
    const values = new Map(initial?.details || []);
    document.querySelectorAll("details").forEach((el,i) => {
      const k = detailsKey(el,i);
      if (values.has(k) && el.open !== values.get(k)) el.open = values.get(k);
    });
  }
  function position() {
    frame = 0;
    if (!restoring || !initial) return;
    restoreDetails();
    if (initial.readerPanel && readerPanels.includes(initial.readerPanel)) {
      const button = document.getElementById(initial.readerPanel);
      if (usable(button) && button.getAttribute("aria-expanded") !== "true") button.click();
    }
    if (!restoreRegions()) return;
    const el = findAnchor(initial.anchor);
    let y = initial.y || 0;
    if (usable(el) && Number.isFinite(initial.anchor?.offset))
      y = window.scrollY + el.getBoundingClientRect().top - initial.anchor.offset;
    const root = document.documentElement, old = root.style.scrollBehavior;
    const desired = Math.max(0,y), current = window.scrollY, height = root.scrollHeight;
    // Do not fight a deliberate scroll (including browser focus/scroll-to-element).
    // Retry only when the layout actually changes or the initial target was clamped.
    if (lastApplied && Math.abs(current-lastApplied.actual)>4 &&
        Math.abs(desired-lastApplied.desired)<2 && height===lastApplied.height) {
      stopRestore(); return;
    }
    if (Math.abs(current-desired)>1 || Math.abs(window.scrollX-(initial.x||0))>1) {
      root.style.scrollBehavior = "auto";
      window.scrollTo(initial.x || 0,desired);
      root.style.scrollBehavior = old;
    }
    lastApplied = {actual:window.scrollY,desired,height};
  }
  function refresh() {
    if (!restoring || !initial || frame) return;
    frame = requestAnimationFrame(position);
  }
  function beginRestore(persisted = false) {
    if (!initial) return;
    stopRestore(); restoreStarted = true; restoring = true; motionRoot.dataset.ahNavMotion="restore";setRestoreMotion(true); lastApplied = null; regionWrites.clear(); deadline = Date.now() + 14000;
    if (persisted) {
      try { hooks?.restore?.(initial.custom,true); } catch (e) { console.warn("Navigation restore:",e); }
    }
    position();
    // Layout can change when fonts, the live feed, or article content arrive.
    for (const delay of [35,120,350,800,1600,3200,6000,12000,14000]) {
      retries.push(setTimeout(() => { if (delay === 14000) stopRestore(); else if (Date.now()<deadline) refresh(); },delay));
    }
    document.fonts?.ready.then(refresh);
  }
  const cancelOnInput = () => { if (restoring) stopRestore(); };
  for (const event of ["pointerdown","touchstart","wheel","keydown"]) {
    window.addEventListener(event,cancelOnInput,{capture:true,passive:true});
  }
  // iOS can suspend or discard a tab as soon as it becomes hidden.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !prepared && !restoring) capture(null,null);
  });
  window.addEventListener("pagehide", () => {
    if (!prepared && !restoring) capture(null,null);
    prepared = false;
    stopRestore();
  });
  window.addEventListener("pageshow", e => {
    prepared = false;syncMotionPreference();
    if(e.persisted)motionRoot.dataset.ahNavMotion="restore";
    if (e.persisted) {
      const browserEntry=read();
      const restoredEntry=browserEntry?.id?browserEntry:entry;
      const cached=recover(restoredEntry.id);
      // Prefer the newest snapshot rather than letting stale Safari state
      // overwrite the snapshot saved immediately before opening the article.
      const local=entry.id===restoredEntry.id?entry.snapshot:null;
      initial=latest(restoredEntry.snapshot,local,cached?.snapshot);
      entry={...restoredEntry,snapshot:initial};
      if (initial) { remember(entry);write(entry);beginRestore(true); }
    } else if (historyTraversal && initial && !restoreStarted) beginRestore();
    else refresh();
  });
  document.addEventListener("DOMContentLoaded", () => { if (initial) beginRestore(); });
  window.addEventListener("load",refresh);
  document.addEventListener("load",refresh,true);
  // Only designated return controls use history.back(). Global home/brand and
  // section navigation remain fresh navigations, never implicit restores.
  document.addEventListener("click", e => { clickTarget=e.target; queueMicrotask(()=>{clickTarget=null;}); },true);
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.("a[href]");
    if (!a || a.hasAttribute("download") || (a.target && a.target.toLowerCase() !== "_self")) return;
    if (a.matches("[data-alhidaa-back]") && entry.previous && history.length > 1) {
      e.preventDefault(); capture(a,null); prepared = true; history.back(); return;
    }
    if (validPage(a.href) && new URL(a.href).hash === "") prepare(a.href,a,null);
  });
  window.AlhidaaNavigation = {
    get saved() { return initial?.custom || null; },
    get restoring() { return restoring; },
    get hasPrevious() { return !!entry.previous; },
    register(adapter) { hooks = adapter; },
    prepare, refresh,
    reset() {
      stopRestore(); initial = null; lastApplied = null; regionWrites.clear(); prepared = false; restoreStarted = false;
      forget(entry.id);entry = {...entry,snapshot:null}; write(entry);
      try { sessionStorage.removeItem(PENDING); } catch {}
    },
    cancel: stopRestore
  };
})();
