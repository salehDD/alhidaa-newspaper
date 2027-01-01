/* Organic glass, no click interception, no pointer capture, no continuous idle loop. */
(()=>{"use strict";
 const marker="[data-ah-blob]", labels="#introLine,.masthead .tag", selectors="button,a,summary,[role=button],"+labels;
 const symbols=".brand-signature,.footer-signature,.space-about-signature";
 const wordmarks=".brand-home-link,#homeBrand,#brand,#aboutHome,a.identity";
 const controlLinks="#categoryNav a,.article-source,.article-back,.back,#back,#opinionBack,#homeLink,#spaceLink,#researchLink,#privacyLink,#homeReaderLibrary,#readerLibrary,.lead-read,.ah-share-icon,.source.secondary,.pdf-cloud,.history-more,.photo-source,.history-source,.history-credit,.selected-opinion-read,#articleStory";
 const exclusions=".bulletin-island,.prism-tool,.photo-hero,.weekly-card,.selected-opinion-card,.weekly-editorial,.archive-item,.research-entry,.podcast-episode,.episode-card,.history-prism-trigger";
 function mark(el){
  if(el.hasAttribute("data-ah-blob")||el.closest(exclusions))return;
  let kind=el.matches(labels)?"label":el.matches(symbols)?"symbol":el.matches(wordmarks)?"wordmark":el.matches(".carousel-controls .arrow")?"arrow":el.matches("button,summary,[role=button],"+controlLinks)?"control":"";
  if(!kind)return;
  el.setAttribute("data-ah-blob",kind);
  if(kind==="control"&&el.matches(".btn,.tool,.ah-share-icon,#categoryNav button,#theme,#language,#toggle,#lang,#closeSettings,[data-star]"))el.setAttribute("data-ah-blob-round","");
 }
 function scan(root){if(root.nodeType!==1)return;if(root.matches(selectors))mark(root);root.querySelectorAll(selectors).forEach(mark)}
 scan(document.body);
 new MutationObserver(records=>{for(const rec of records)for(const node of rec.addedNodes)if(node.nodeType===1)scan(node)}).observe(document.body,{childList:true,subtree:true});
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
 const isReduced=()=>reduced.matches||document.documentElement.dataset.ahReducedMotion==="true"||document.body.classList.contains("reduce-motion");
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const contact=e=>e.target instanceof Element?e.target.closest(marker):null;
 let active=null,hover=null,frame=0,pending=null;
 const timers=new WeakMap();
 function set(el,key,v){el.style.setProperty(key,v)}
 function light(el,rect,x,y,pressed){
  const nx=clamp((x-rect.left)/Math.max(1,rect.width),0,1),ny=clamp((y-rect.top)/Math.max(1,rect.height),0,1);
  const dx=(nx-.5)*2,dy=(ny-.5)*2;
  set(el,"--ag-x",(nx*94+3).toFixed(1)+"%");set(el,"--ag-y",(ny*94+3).toFixed(1)+"%");
  if(!pressed)return;
  const n=v=>Math.round(v);
  set(el,"--ag-round",n(50+dx*17-dy*8)+"% "+n(50-dx*17+dy*8)+"% "+n(50-dx*14-dy*9)+"% "+n(50+dx*14+dy*9)+"% / "+n(50+dy*18-dx*6)+"% "+n(50+dy*13+dx*6)+"% "+n(50-dy*17+dx*6)+"% "+n(50-dy*14-dx*6)+"%");
  set(el,"--ag-pill",n(23+dx*11-dy*6)+"px "+n(23-dx*11+dy*6)+"px "+n(23-dx*10-dy*6)+"px "+n(23+dx*10+dy*6)+"px / "+n(50+dy*17)+"% "+n(50+dy*13)+"% "+n(50-dy*17)+"% "+n(50-dy*13)+"%");
  set(el,"--ag-dx",(dx*2.8).toFixed(1)+"px");set(el,"--ag-dy",(dy*2.8).toFixed(1)+"px");
 }
 function resetShape(el){for(const k of ["--ag-round","--ag-pill","--ag-dx","--ag-dy"])el.style.removeProperty(k)}
 function resetLight(el){for(const k of ["--ag-x","--ag-y"])el.style.removeProperty(k)}
 function clearRebound(el){window.AlhidaaMotion?.cancel(el);clearTimeout(timers.get(el));el.removeAttribute("data-ah-blob-rebound")}
 function finish(rebound){
  if(frame)cancelAnimationFrame(frame);frame=0;pending=null;
  if(!active)return;const el=active.el;active=null;el.removeAttribute("data-ah-blob-pressed");resetShape(el);
  if(!hover||hover.el!==el)resetLight(el);
  if(rebound&&!isReduced()){clearRebound(el);if(window.AlhidaaMotion?.rebound(el))return;el.setAttribute("data-ah-blob-rebound","");timers.set(el,setTimeout(()=>el.removeAttribute("data-ah-blob-rebound"),430))}
 }
 function leaveHover(){if(!hover)return;const el=hover.el;hover=null;el.removeAttribute("data-ah-blob-hover");if(!active||active.el!==el)resetLight(el)}
 function queue(e,obj,pressed){
  pending={obj,x:e.clientX,y:e.clientY,pressed};
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;const p=pending;pending=null;if(p&&(p.pressed?active===p.obj:hover===p.obj))light(p.obj.el,p.obj.rect,p.x,p.y,p.pressed)});
 }
 document.addEventListener("pointerdown",e=>{if(e.button!==0||isReduced())return;const el=contact(e);if(!el||el.matches(":disabled,[aria-disabled=true]"))return;finish(false);clearRebound(el);active={el,id:e.pointerId,rect:el.getBoundingClientRect()};el.setAttribute("data-ah-blob-pressed","");light(el,active.rect,e.clientX,e.clientY,true)},{passive:true});
 document.addEventListener("pointermove",e=>{if(isReduced())return;if(active&&active.id===e.pointerId){queue(e,active,true);return}if(e.pointerType!=="mouse"&&e.pointerType!=="pen")return;const el=contact(e);if(!el||el.matches(":disabled,[aria-disabled=true]")){leaveHover();return}if(!hover||hover.el!==el){leaveHover();hover={el,rect:el.getBoundingClientRect()};el.setAttribute("data-ah-blob-hover","")}queue(e,hover,false)},{passive:true});
 document.addEventListener("pointerout",e=>{if(hover&&(!e.relatedTarget||!(e.relatedTarget instanceof Node)||!hover.el.contains(e.relatedTarget)))leaveHover()},{passive:true});
 document.addEventListener("pointerup",e=>{if(active&&active.id===e.pointerId)finish(true)},{passive:true});
 document.addEventListener("pointercancel",e=>{if(active&&active.id===e.pointerId)finish(false)},{passive:true});
 document.addEventListener("keydown",e=>{if(isReduced()||e.repeat||![" ","Enter"].includes(e.key))return;const el=contact(e);if(el&&el.dataset.ahBlob!=="label"&&!el.matches(":disabled,[aria-disabled=true]")){finish(false);clearRebound(el);active={el,id:"keyboard",rect:el.getBoundingClientRect()};el.setAttribute("data-ah-blob-pressed","")}});
 document.addEventListener("keyup",e=>{if(active?.id==="keyboard"&&[" ","Enter"].includes(e.key))finish(true)});
 const cleanup=()=>{finish(false);leaveHover()};window.addEventListener("blur",cleanup);window.addEventListener("pagehide",cleanup);document.addEventListener("visibilitychange",()=>{if(document.hidden)cleanup()});document.addEventListener("scroll",()=>{if(!active)leaveHover()},{passive:true,capture:true});
})();