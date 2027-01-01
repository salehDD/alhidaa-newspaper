/* Original wide ribbons. Paint only for resize/theme; CSS composites the slow drift. */
(()=>{"use strict";
 const body=document.body,root=document.documentElement,layout=root.dataset.alhidaaLayout;
 if(!body||!["home","article"].includes(layout)||body.querySelector(".ah-depth-layer"))return;
 const canvas=document.createElement("canvas");canvas.className="ah-depth-layer";canvas.setAttribute("aria-hidden","true");
 let ctx;try{ctx=canvas.getContext("2d",{alpha:false})}catch{return}if(!ctx)return;
 let day=null,width=0,height=0,resizeTimer=0,scrollTimer=0;
 const palettes={day:["#ada3eb","#d8e5ff","#a491e7","#a1c5f5","#e5dafa","#c0a9f0"],night:["#26204e","#314d91","#493579","#1d356d","#4b3881","#15234a"]};
 function wave(x,j){return j*155-105+43*Math.sin(x*.010+j*.40)+16*Math.sin(x*.018+j*.65)}
 function paint(force=false){
  const next=body.classList.contains("day"),vw=Math.max(1,window.innerWidth),vh=Math.max(1,window.innerHeight),scale=Math.min(1,640/Math.max(vw,vh));
  const w=Math.max(240,Math.round(vw*scale)),h=Math.max(240,Math.round(vh*scale));
  if(!force&&day===next&&width===w&&height===h)return;day=next;width=w;height=h;canvas.width=w;canvas.height=h;
  const p=next?palettes.day:palettes.night;ctx.setTransform(w/360,0,0,h/480,0,0);ctx.fillStyle=p[0];ctx.fillRect(0,0,360,480);
  for(let j=0;j<5;j++){ctx.beginPath();ctx.moveTo(-8,wave(-8,j));for(let x=-8;x<=368;x+=4)ctx.lineTo(x,wave(x,j));for(let x=368;x>=-8;x-=4)ctx.lineTo(x,wave(x,j+1)+45);ctx.closePath();const y=j*155-105,g=ctx.createLinearGradient(35,y-35,270,y+200);g.addColorStop(0,p[j]);g.addColorStop(.27,p[j+1]);g.addColorStop(.44,next?"#f4efff":"#7168b1");g.addColorStop(.73,p[j]);g.addColorStop(1,p[j+1]);ctx.fillStyle=g;ctx.fill()}
  const glow=ctx.createRadialGradient(65,100,0,170,175,300);glow.addColorStop(0,next?"rgba(255,255,255,.48)":"rgba(157,144,244,.20)");glow.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,360,480);
 }
 try{paint(true);canvas.style.setProperty("--ah-depth-phase",-(Date.now()%84000)/1000+"s");body.prepend(canvas);body.classList.add("ah-depth-ready")}catch{return}
 function scheduleResize(){clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>paint(),180)}
 window.addEventListener("resize",scheduleResize,{passive:true});window.addEventListener("orientationchange",scheduleResize,{passive:true});
 new MutationObserver(()=>{if(day!==body.classList.contains("day"))paint()}).observe(body,{attributes:true,attributeFilter:["class"]});
 function busy(){if(!body.classList.contains("ah-depth-busy"))body.classList.add("ah-depth-busy");clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>body.classList.remove("ah-depth-busy"),220)}
 window.addEventListener("scroll",busy,{passive:true});
 function visibility(){root.toggleAttribute("data-ah-depth-hidden",document.hidden)}document.addEventListener("visibilitychange",visibility);window.addEventListener("pageshow",()=>{paint();visibility()});window.addEventListener("pagehide",()=>{clearTimeout(scrollTimer);body.classList.remove("ah-depth-busy")});visibility();
})();
