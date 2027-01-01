import {spring} from "motion";
import {animate} from "motion/mini";
const root=document.documentElement;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const quiet=()=>reduced.matches||root.dataset.ahReducedMotion==="true"||document.body?.classList.contains("reduce-motion")||document.hidden;
const restoring=()=>root.dataset.ahRestoring==="true"||root.dataset.ahNavMotion==="restore";
const rebounds=new Map();
const entries=new Map();
function cancel(el){
 const frame=rebounds.get(el);if(frame)cancelAnimationFrame(frame);
 rebounds.delete(el);el.removeAttribute("data-ah-motion-rebound");el.style.removeProperty("--ah-motion-rebound-scale");
}
function rebound(el){
 if(quiet()||!el.isConnected||!el.matches('[data-ah-blob="control"],[data-ah-blob="symbol"],[data-ah-blob="wordmark"],[data-ah-blob="arrow"],[data-ah-blob="label"]'))return false;
 cancel(el);const kind=el.dataset.ahBlob,from=kind==="label"?.98:kind==="wordmark"?.94:.94;
 const motion=spring({keyframes:[from,1],stiffness:480,damping:24,mass:1,restDelta:.001,restSpeed:.025});
 const start=performance.now();el.setAttribute("data-ah-motion-rebound","");el.style.setProperty("--ah-motion-rebound-scale",String(from));
 function tick(now){
  if(quiet()||!el.isConnected){cancel(el);return}
  const ms=now-start,result=motion.next(ms);
  if(result.done||ms>600){cancel(el);return}
  el.style.setProperty("--ah-motion-rebound-scale",String(result.value));rebounds.set(el,requestAnimationFrame(tick));
 }
 rebounds.set(el,requestAnimationFrame(tick));return true;
}
function gallerySpring(from,to,velocity){
 const g=spring({keyframes:[from,to],stiffness:529,damping:46,mass:1,velocity,restDelta:.002,restSpeed:.04});
 return {sample:ms=>{const r=g.next(ms);return {position:r.value,velocity:r.done?0:g.velocity(ms),done:r.done}}};
}
function cancelEntries(){
 for(const [el,control] of entries){try{control.cancel()}catch{}el.removeAttribute("data-ah-motion-entry");el.style.opacity=""}
 entries.clear();
}
function entry(el,{duration=.24,from=.92}={}){
 if(!el?.isConnected||quiet()||restoring()||entries.has(el))return false;
 el.setAttribute("data-ah-motion-entry","");
 try{
  const c=animate(el,{opacity:[from,1]},{duration,ease:[.16,1,.3,1]});
  entries.set(el,c);
  Promise.resolve(c).then(()=>{if(entries.get(el)===c)entries.delete(el)},()=>{if(entries.get(el)===c){entries.delete(el);el.removeAttribute("data-ah-motion-entry")}});
  return true;
 }catch{el.removeAttribute("data-ah-motion-entry");return false}
}
let pageEntered=false;
function readyPage(){
 if(pageEntered||quiet()||restoring()||root.dataset.ahNavMotion!=="forward")return;
 const shell=document.querySelector("#ahToolPage:not([hidden])")||document.querySelector(".article-shell:not([hidden])");
 if(!shell)return;
 pageEntered=true;
 // Tool pages are animated as one surface; article regions replace their preexisting entry animation.
 if(shell.id==="ahToolPage")entry(shell,{from:.91,duration:.24});
 else for(const el of shell.querySelectorAll(".article-cover,.article-content"))entry(el,{from:.94,duration:.24});
}
function cleanup(){for(const el of [...rebounds.keys()])cancel(el);cancelEntries()}
function ready(){
 root.dataset.ahMotionEngine="motion-15.1.0";
 readyPage();
 const observer=new MutationObserver(()=>{if(quiet()||restoring())cleanup();else readyPage()});
 observer.observe(root,{attributes:true,attributeFilter:["data-ah-reduced-motion","data-ah-restoring","data-ah-nav-motion"]});
 const shell=document.querySelector("#ahToolPage,.article-shell");if(shell)observer.observe(shell,{attributes:true,attributeFilter:["hidden"]});
 document.addEventListener("toggle",e=>{const details=e.target;if(details instanceof HTMLDetailsElement&&details.open&&details.matches(".settings-group"))entry(details.querySelector(".settings-options"),{duration:.21,from:.82})},true);
 reduced.addEventListener?.("change",()=>{if(quiet())cleanup()});document.addEventListener("visibilitychange",()=>{if(document.hidden)cleanup()});window.addEventListener("pagehide",cleanup);
}
window.AlhidaaMotion=Object.freeze({gallerySpring,rebound,cancel,entry,version:"15.1.0"});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",ready,{once:true});else ready();
