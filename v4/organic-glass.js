/* ALHIDAA organic glass: pointer feedback only; never intercept native clicks or scrolling. */
(()=>{"use strict";
 const marker="[data-ah-blob]", selectors="button,a,summary,[role=button]";
 const symbols=".brand-signature,.footer-signature,.space-about-signature";
 const wordmarks=".brand-home-link,#homeBrand,#brand,#aboutHome,a.identity";
 const controlLinks="#categoryNav a,.article-source,.article-back,.back,#back,#opinionBack,#homeLink,#spaceLink,#researchLink,#privacyLink,#homeReaderLibrary,#readerLibrary,.lead-read,.ah-share-icon,.source.secondary,.pdf-cloud,.history-more,.photo-source,.history-source,.history-credit,.selected-opinion-read,#articleStory";
 const exclusions=".bulletin-island,.prism-tool,.photo-hero,.weekly-card,.selected-opinion-card,.weekly-editorial,.archive-item,.research-entry,.podcast-episode,.episode-card,.history-prism-trigger";
 function mark(el){
  if(el.hasAttribute("data-ah-blob")||el.closest(exclusions))return;
  let kind=el.matches(symbols)?"symbol":el.matches(wordmarks)?"wordmark":el.matches(".carousel-controls .arrow")?"arrow":el.matches("button,summary,[role=button],"+controlLinks)?"control":"";
  if(!kind)return;
  el.setAttribute("data-ah-blob",kind);
  if(kind==="control"&&el.matches(".btn,.tool,.ah-share-icon,#categoryNav button,#theme,#language,#toggle,#lang,#closeSettings,[data-star]"))el.setAttribute("data-ah-blob-round","");
 }
 function scan(root){if(root.nodeType!==1)return;if(root.matches(selectors))mark(root);root.querySelectorAll(selectors).forEach(mark)}
 scan(document.body);
 new MutationObserver(records=>{for(const rec of records)for(const node of rec.addedNodes)if(node.nodeType===1)scan(node)}).observe(document.body,{childList:true,subtree:true});
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
 let active=null,frame=0,pending=null;
 const isReduced=()=>reduced.matches||document.documentElement.dataset.ahReducedMotion==="true"||document.body.classList.contains("reduce-motion");
 function light(el,rect,x,y){
  el.style.setProperty("--ag-x",Math.max(8,Math.min(92,(x-rect.left)/Math.max(1,rect.width)*100)).toFixed(1)+"%");
  el.style.setProperty("--ag-y",Math.max(8,Math.min(92,(y-rect.top)/Math.max(1,rect.height)*100)).toFixed(1)+"%");
 }
 function release(){if(frame)cancelAnimationFrame(frame);frame=0;pending=null;if(!active)return;active.el.removeAttribute("data-ah-blob-pressed");active.el.style.removeProperty("--ag-x");active.el.style.removeProperty("--ag-y");active=null}
 document.addEventListener("pointerdown",e=>{if(e.button!==0||isReduced())return;const el=e.target instanceof Element?e.target.closest(marker):null;if(!el||el.matches(":disabled,[aria-disabled=true]"))return;release();active={el,id:e.pointerId,rect:el.getBoundingClientRect()};light(el,active.rect,e.clientX,e.clientY);el.setAttribute("data-ah-blob-pressed","")},{passive:true});
 document.addEventListener("pointermove",e=>{if(!active||active.id!==e.pointerId)return;pending={x:e.clientX,y:e.clientY};if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(active&&pending){light(active.el,active.rect,pending.x,pending.y);pending=null}})},{passive:true});
 for(const type of ["pointerup","pointercancel"])document.addEventListener(type,e=>{if(active&&active.id===e.pointerId)release()},{passive:true});
 window.addEventListener("blur",release);window.addEventListener("pagehide",release);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)release()});
})();