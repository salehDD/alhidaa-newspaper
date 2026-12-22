/* ALHIDAA V4 – protective friction, canonical sharing and locally generated Story cards. */
(()=>{
  "use strict";
  const SITE="https://alhidaa-v4.pages.dev";
  const icon={
    share:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m-4.5 4.5L12 3l4.5 4.5M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/></svg>',
    link:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13.5l4-4m-6.2 8.7-1.2 1.2a4.5 4.5 0 0 1-6.3-6.3l4.2-4.2a4.5 4.5 0 0 1 6.3 0m2.4 6.2a4.5 4.5 0 0 0 6.3 0l4.2-4.2a4.5 4.5 0 0 0-6.3-6.3l-1.2 1.2" transform="translate(1.5 1.5) scale(.875)"/></svg>',
    story:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="m9.5 11 2.5-2.5 2.5 2.5M12 8.5V15m-1.5 3.5h3"/></svg>',
    close:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>',
    download:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-4.5-4.5L12 15l4.5-4.5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>',
    wa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M20.9 11.7a8.9 8.9 0 0 1-13.2 7.8l-4.6 1.2 1.2-4.5A8.9 8.9 0 1 1 20.9 11.7Z"/><path fill="currentColor" d="M9.2 7c-.2-.4-.5-.4-.8-.4h-.7c-.3 0-.5.1-.8.4-.4.4-.8 1.1-.8 2.1 0 1.3.9 2.8 2 4.1 1.5 1.7 3.5 3 5.2 3.4 1.1.2 2.4-.4 2.8-1.4.2-.5.2-.9.1-1-.1-.2-.3-.3-.6-.4l-2.2-1c-.3-.1-.5-.1-.7.2l-.8.9c-.2.2-.4.2-.7.1-1.5-.7-2.8-1.9-3.5-3.4-.1-.3-.1-.5.1-.7l.6-.7c.2-.2.3-.5.2-.7L9.2 7Z"/></svg>',
    x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.9 2H22l-6.8 7.8L23 22h-6.1l-4.8-7.2L5.8 22H2.6l7.3-8.4L2.4 2h6.2l4.3 6.5L18.9 2ZM17.8 20h1.7L7.6 4H5.8l12 16Z"/></svg>',
    fb:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.1 22v-9.1h3l.5-3.6h-3.5V7c0-1 .3-1.8 1.8-1.8h1.9V2.1c-.3 0-1.5-.1-2.8-.1-2.9 0-4.8 1.7-4.8 4.9v2.4H7v3.6h3.2V22h3.9Z"/></svg>',
    tg:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.2 3.7 2.9 10.8c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 10.7-6.7c.5-.3.9-.1.5.3L9.9 15.3l-.3 4.5c.4 0 .6-.2.8-.4l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.9l3.4-14.7c.3-1.3-.5-1.9-1.4-1.4Z"/></svg>'
  };
  const glyph=(name)=>'<span class="ah-glyph" aria-hidden="true">'+icon[name]+'</span>';
  const platform=(name,label)=>'<a class="ah-platform" data-ah="'+name+'" target="_blank" rel="noopener noreferrer">'+glyph(name)+'<span class="ah-platform-label">'+label+'</span></a>';
  const labels={
    ar:{head:"مشاركة الخبر",close:"إغلاق",copy:"نسخ الرابط",share:"مشاركة الرابط",story:"ستوري",saved:"تم نسخ رابط الخبر.",manual:"انسخ الرابط مباشرة من الحقل.",loading:"جارٍ إعداد بطاقة الستوري…",ready:"بطاقة 9:16 جاهزة.",shareImage:"مشاركة البطاقة",download:"حفظ الصورة",note:"شارك البطاقة من هاتفك أو احفظها ثم أضفها إلى ستوري Instagram أو WhatsApp. ألصق رابط الخبر عند الحاجة.",error:"تعذّر إعداد البطاقة. يمكنك مشاركة الرابط بدلًا منها.",fallback:"لم توافق وسيلة المشاركة على إرسال الصورة. احفظها ثم شاركها من التطبيق.",copyright:"المحتوى محمي من النسخ المباشر · الحِداء",full:"اقرأ الخبر كاملاً",scan:"امسح الرمز لقراءة الخبر",label:"بطاقة ستوري تحمل عنوان الخبر ورمز رابط القراءة",file:"alhidaa-story.png",date:"تاريخ النشر",site:"صحيفة الحِداء"},
    fr:{head:"Partager l’article",close:"Fermer",copy:"Copier le lien",share:"Partager le lien",story:"Story",saved:"Lien de l’article copié.",manual:"Copiez le lien dans le champ.",loading:"Création de la carte Story…",ready:"Carte 9:16 prête.",shareImage:"Partager l’image",download:"Enregistrer l’image",note:"Partagez l’image depuis votre téléphone ou enregistrez-la, puis ajoutez-la à une story Instagram ou WhatsApp. Collez le lien si nécessaire.",error:"Impossible de créer la carte. Vous pouvez toujours partager le lien.",fallback:"Le partage de l’image est indisponible. Enregistrez-la puis partagez-la dans l’application.",copyright:"Contenu protégé contre la copie directe · ALHIDAA",full:"Lire l’article",scan:"Scannez pour lire l’article",label:"Carte Story avec le titre et le code du lien",file:"alhidaa-story.png",date:"Publié le",site:"ALHIDAA"}
  };
  const pageLang=()=>document.documentElement.lang==="fr"?"fr":"ar";
  const isEditable=e=>e instanceof Element&&!!e.closest("input,textarea,select,[contenteditable='true'],.ah-link-field");
  const protectedTarget=e=>e instanceof Element&&!!e.closest("main")&&!isEditable(e);
  // These safeguards deter ordinary copy/long-press/drag. They do not pretend to control
  // operating-system screenshots or prevent the retrieval of publicly delivered bytes.
  document.addEventListener("copy",e=>{
    if(isEditable(document.activeElement))return;
    const anchor=window.getSelection()?.anchorNode, node=anchor?.nodeType===1?anchor:anchor?.parentElement;
    if(protectedTarget(e.target)||protectedTarget(node))e.preventDefault();
  });
  document.addEventListener("cut",e=>{if(protectedTarget(e.target))e.preventDefault()});
  document.addEventListener("contextmenu",e=>{
    if(!protectedTarget(e.target))return;
    // Preserve native link menu for intentional link sharing, not image saving.
    if(!e.target.closest("a[href]")||e.target.closest("img"))e.preventDefault();
  });
  document.addEventListener("dragstart",e=>{if(protectedTarget(e.target)&&(e.target.closest("img")||!e.target.closest("a[href]")))e.preventDefault()});
  const notice=document.createElement("div");notice.className="ah-protection-notice";notice.textContent=labels[pageLang()].copyright+" · "+SITE;document.body.append(notice);
  let active=null, dialog=null, objectURL=null, storyFile=null, generation=0, previousFocus=null;
  function urlFor(story,lang){
    if(story.page){const url=new URL(story.page,SITE);if(url.origin===SITE){url.searchParams.set("lang",lang);return url.href}}
    const url=new URL("/article",SITE);
    url.search=new URLSearchParams({lang,...(story.id?{id:String(story.id)}:{story:story.title})});
    return url.href;
  }
  function normalize(story,lang){
    const fr=lang==="fr";
    return {lang,url:urlFor(story,lang),title:String((fr?story.titleFr:story.title)||story.title||""),category:String((fr?story.catFr:story.cat)||story.cat||"").replace(/ · /g,fr?" · ":"، "),date:fr&&story.dateISO&&/^\d{4}-\d{2}-\d{2}$/.test(story.dateISO)?new Intl.DateTimeFormat("fr",{dateStyle:"long",timeZone:"UTC"}).format(new Date(story.dateISO+"T12:00:00Z")):String(story.date||""),image:story.image||"",credit:String((fr?story.creditFr:story.credit)||story.credit||""),licenseUrl:story.licenseUrl||"",imageCreditUrl:story.imageCreditUrl||""};
  }
  async function copyURL(url){
    try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);return true}}catch{}
    const tmp=document.createElement("textarea");
    tmp.value=url;tmp.setAttribute("readonly","");tmp.style.cssText="position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none";
    (dialog?.open?dialog:document.body).append(tmp);tmp.focus();tmp.select();tmp.setSelectionRange(0,tmp.value.length);
    let success=false;try{success=document.execCommand("copy")}catch{}tmp.remove();return success;
  }
  function makeDialog(){
    if(dialog)return;
    dialog=document.createElement("dialog");dialog.className="ah-sharing";dialog.setAttribute("aria-labelledby","ah-dialog-title");
    dialog.innerHTML='<header><h2 id="ah-dialog-title"></h2><button type="button" class="ah-close" data-ah="close">'+icon.close+'</button></header><div class="ah-share-summary"><div class="ah-brand-tile" aria-hidden="true">حِ</div><div><strong data-ah="title"></strong><small data-ah="meta"></small></div></div><div class="ah-primary-actions"><button type="button" data-ah="copy">'+glyph("link")+'<span class="ah-action-label"></span></button><button type="button" data-ah="share">'+glyph("share")+'<span class="ah-action-label"></span></button><button type="button" data-ah="story">'+glyph("story")+'<span class="ah-action-label"></span></button></div><div class="ah-socials">'+platform("wa","WhatsApp")+platform("x","X")+platform("fb","Facebook")+platform("tg","Telegram")+'</div><section class="ah-story-panel" data-ah="panel" hidden><img class="ah-story-preview" data-ah="preview" hidden alt=""><div class="ah-story-actions"><button type="button" data-ah="shareImage" disabled>'+icon.share+'<span class="ah-action-label"></span></button><button type="button" data-ah="download" disabled>'+icon.download+'<span class="ah-action-label"></span></button></div><p class="ah-share-note" data-ah="note"></p></section><p class="ah-share-status" data-ah="status" role="status" aria-live="polite"></p><input data-ah="linkField" class="ah-link-field" type="url" readonly hidden>';
    document.body.append(dialog);
    dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
    dialog.addEventListener("keydown",e=>{if(e.key.startsWith("Arrow"))e.stopPropagation()});
    dialog.addEventListener("close",()=>{generation++;if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;storyFile=null;active=null;previousFocus?.focus?.({preventScroll:true})});
    get("close").onclick=()=>dialog.close();
    get("copy").onclick=()=>copyFromDialog();
    get("share").onclick=async()=>{
      if(!active)return;
      if(typeof navigator.share!=="function"){await copyFromDialog();return}
      try{await navigator.share({title:active.title,url:active.url})}catch(error){if(error?.name!=="AbortError")await copyFromDialog()}
    };
    get("story").onclick=()=>prepareStory();
    get("shareImage").onclick=async()=>{
      if(!active||!storyFile)return;
      const msg=labels[active.lang], data={files:[storyFile],title:active.title,text:active.url};
      try{
        if(typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&navigator.canShare({files:[storyFile]})){
          await navigator.share(data);return
        }
      }catch(error){if(error?.name==="AbortError")return}
      status(msg.fallback);
    };
    get("download").onclick=()=>{
      if(!objectURL||!storyFile)return;
      const a=document.createElement("a");a.download=storyFile.name;a.href=objectURL;dialog.append(a);a.click();a.remove()
    };
  }
  function get(key){return dialog.querySelector('[data-ah="'+key+'"]')}
  function status(text){get("status").textContent=text}
  async function copyFromDialog(){
    if(!active)return;
    const snapshot=active,ok=await copyURL(snapshot.url);if(active!==snapshot)return;
    status(ok?labels[snapshot.lang].saved:labels[snapshot.lang].manual);
    if(!ok){const input=get("linkField");input.hidden=false;input.value=snapshot.url;input.focus();input.select()}
  }
  function open(story,lang=pageLang(),view="share"){
    if(!story?.title)return;
    makeDialog();generation++;
    if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;storyFile=null;
    active=normalize(story,lang);const l=labels[lang];
    dialog.dir=lang==="ar"?"rtl":"ltr";dialog.lang=lang;dialog.querySelector("h2").textContent=l.head;get("close").setAttribute("aria-label",l.close);get("title").textContent=active.title;get("meta").textContent=[active.category,active.date].filter(Boolean).join(" · ");
    for(const key of ["copy","share","story"])get(key).querySelector(".ah-action-label").textContent=l[key];
    get("shareImage").querySelector(".ah-action-label").textContent=l.shareImage;get("download").querySelector(".ah-action-label").textContent=l.download;get("note").textContent=l.note;get("preview").alt=l.label;
    get("panel").hidden=true;get("preview").hidden=true;get("preview").removeAttribute("src");get("shareImage").disabled=true;get("download").disabled=true;get("linkField").hidden=true;status("");
    const u=encodeURIComponent(active.url),title=encodeURIComponent(active.title);
    get("wa").href="https://wa.me/?text="+title+"%20"+u;get("x").href="https://twitter.com/intent/tweet?text="+title+"&url="+u;get("fb").href="https://www.facebook.com/sharer/sharer.php?u="+u;get("tg").href="https://t.me/share/url?url="+u+"&text="+title;
    if(!dialog.open){previousFocus=document.activeElement;dialog.showModal()}
    if(view==="story")prepareStory();
  }
  function rounded(ctx,x,y,w,h,r){
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }
  // Only explicitly reusable images or assets intentionally hosted with the publication
  // are copied into the share image. Others get a purpose-designed typographic cover.
  async function usablePhoto(story){
    if(!story.image)return null;
    let source;try{source=new URL(story.image,location.href)}catch{return null}
    if(!/^https?:$/.test(source.protocol))return null;
    const local=source.origin===location.origin||source.origin===SITE;
    const licensed=/^https:\/\/creativecommons\.org\/(licenses\/by(?:-sa)?\/|publicdomain\/)/i.test(story.licenseUrl);
    if(!local&&!licensed)return null;
    return await new Promise(resolve=>{
      const img=new Image();if(source.origin!==location.origin)img.crossOrigin="anonymous";
      let done=false;const end=value=>{if(done)return;done=true;clearTimeout(timer);resolve(value)};
      const timer=setTimeout(()=>end(null),2500);img.onload=()=>end(img.naturalWidth?img:null);img.onerror=()=>end(null);img.src=source.href;
    })
  }
  function wrap(ctx,text,maxWidth){
    const lines=[];let line="";
    for(const word of String(text||"").trim().split(/\s+/)){
      if(!word)continue;
      const next=line?line+" "+word:word;
      if(ctx.measureText(next).width<=maxWidth){line=next;continue}
      if(line){lines.push(line);line=""}
      for(const ch of Array.from(word)){if(ctx.measureText(line+ch).width>maxWidth&&line){lines.push(line);line=ch}else line+=ch}
    }
    if(line)lines.push(line);return lines;
  }
  function fitText(ctx,t,maxWidth,maxHeight,initial,min,weight="700"){
    let size=initial,lines=[],leading=1;
    for(;size>=min;size-=2){ctx.font=weight+" "+size+"px "+(ctx.direction==="rtl"?'"Noto Naskh Arabic","Noto Sans Arabic","IBM Plex Sans Arabic",Arial,sans-serif':'Arial,"IBM Plex Sans Arabic",sans-serif');lines=wrap(ctx,t,maxWidth);leading=size*1.34;if(lines.length*leading<=maxHeight)break}
    // No headline truncation in normal use; bound pathological content to the image.
    const maxLines=Math.max(1,Math.floor(maxHeight/leading));if(lines.length>maxLines){lines=lines.slice(0,maxLines);let last=lines[maxLines-1];while(ctx.measureText(last+"…").width>maxWidth)last=last.slice(0,-1);lines[maxLines-1]=last+"…"}
    return {lines,leading};
  }
  function coverImage(ctx,img,x,y,w,h){
    const ratio=Math.max(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*ratio,ih=img.naturalHeight*ratio;
    ctx.save();rounded(ctx,x,y,w,h,36);ctx.clip();ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);ctx.restore()
  }
  function qr(ctx,url,x,y,size){
    try{const q=window.AlhidaaQR(url),n=q.getModuleCount(),module=Math.floor(size/(n+8)),drawSize=(n+8)*module;if(module<2)return false;
      const offset=Math.floor((size-drawSize)/2);ctx.fillStyle="#fff";ctx.fillRect(x,y,size,size);ctx.fillStyle="#141526";
      for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))ctx.fillRect(x+offset+(c+4)*module,y+offset+(r+4)*module,module,module);
      return true;
    }catch{return false}
  }
  async function createStory(story){
    const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1920;const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas unavailable");
    const photo=await usablePhoto(story);
    try{await Promise.race([document.fonts?.ready||Promise.resolve(),new Promise(r=>setTimeout(r,650))])}catch{}
    const fr=story.lang==="fr",l=labels[story.lang],x=92,w=896,tx=fr?x:x+w;
    const bg=ctx.createLinearGradient(70,0,1080,1920);bg.addColorStop(0,"#151a50");bg.addColorStop(.55,"#30346a");bg.addColorStop(1,"#0d142e");ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1920);
    const halo=ctx.createRadialGradient(1000,160,15,800,300,960);halo.addColorStop(0,"#9e87e0aa");halo.addColorStop(1,"#8c9eff00");ctx.fillStyle=halo;ctx.fillRect(0,0,1080,1920);
    ctx.strokeStyle="#cdd1ff65";ctx.lineWidth=2;rounded(ctx,56,64,968,1792,48);ctx.stroke();
    ctx.fillStyle="#e3dbff25";rounded(ctx,92,106,104,104,27);ctx.fill();ctx.strokeStyle="#e3dbff90";ctx.stroke();
    ctx.direction="rtl";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font='700 63px "Noto Naskh Arabic","IBM Plex Sans Arabic",Arial';ctx.fillStyle="#ffffff";ctx.fillText("حِ",144,159);
    ctx.direction="ltr";ctx.textAlign="left";ctx.font="700 40px Arial";ctx.fillText("ALHIDAA",224,143);ctx.font="400 25px Arial";ctx.fillStyle="#d7ddff";ctx.fillText("alhidaa-v4.pages.dev",224,188);
    ctx.direction=fr?"ltr":"rtl";ctx.textAlign=fr?"left":"right";ctx.textBaseline="top";
    ctx.fillStyle="#ddd9ff";ctx.font='600 34px "IBM Plex Sans Arabic",Arial';let category=fitText(ctx,story.category||l.site,w,115,36,24,"600");category.lines.forEach((line,i)=>ctx.fillText(line,tx,264+i*category.leading));
    let headlineY=425,headlineH=915;
    if(photo){
      coverImage(ctx,photo,x,394,w,475);
      ctx.fillStyle="#e2dfff";let credit=fitText(ctx,story.credit||"",w,96,23,18,"400");credit.lines.forEach((line,i)=>ctx.fillText(line,tx,881+i*credit.leading));headlineY=985;headlineH=515;
    }else{
      const glow=ctx.createRadialGradient(540,590,15,540,590,440);glow.addColorStop(0,"#baa6ff3b");glow.addColorStop(1,"#adbdff00");ctx.fillStyle=glow;ctx.fillRect(92,380,896,900);
      ctx.save();ctx.globalAlpha=.12;ctx.textAlign="center";ctx.textBaseline="middle";ctx.font='700 440px "Noto Naskh Arabic",Arial';ctx.fillStyle="#e2dcff";ctx.fillText("حِ",540,650);ctx.restore();
    }
    ctx.fillStyle="#fff";const headline=fitText(ctx,story.title,w,headlineH,photo?74:86,30);if(!photo)headlineY+=Math.max(0,(headlineH-headline.lines.length*headline.leading)*.42);headline.lines.forEach((line,i)=>ctx.fillText(line,tx,headlineY+i*headline.leading));
    const footY=1540;ctx.strokeStyle="#ddd9ff66";ctx.beginPath();ctx.moveTo(92,footY);ctx.lineTo(988,footY);ctx.stroke();
    const hasQR=qr(ctx,story.url,92,1580,228),textX=fr?(hasQR?350:92):988,textW=fr?(hasQR?638:896):(hasQR?638:896);
    ctx.fillStyle="#fff";ctx.font='700 40px "IBM Plex Sans Arabic",Arial';const footer=fitText(ctx,l.full,textW,100,40,28);footer.lines.forEach((line,i)=>ctx.fillText(line,textX,1589+i*footer.leading));
    ctx.fillStyle="#d3d7ff";let footerLabel=fitText(ctx,hasQR?l.scan:l.site,textW,90,28,21,"400");footerLabel.lines.forEach((line,i)=>ctx.fillText(line,textX,1670+i*footerLabel.leading));
    ctx.fillStyle="#d3d7ff";let date=fitText(ctx,story.date,textW,67,26,18,"400");date.lines.forEach((line,i)=>ctx.fillText(line,textX,1755+i*date.leading));
    let blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw new Error("Story export unavailable");return blob;
  }
  async function prepareStory(){
    if(!active)return;
    if(storyFile){get("panel").hidden=false;return}
    const snapshot=active,token=++generation,l=labels[snapshot.lang];get("panel").hidden=false;get("preview").hidden=true;get("shareImage").disabled=true;get("download").disabled=true;status(l.loading);
    try{
      const blob=await createStory(snapshot);if(token!==generation||active!==snapshot)return;
      storyFile=new File([blob],l.file,{type:"image/png"});objectURL=URL.createObjectURL(blob);get("preview").src=objectURL;get("preview").hidden=false;
      get("shareImage").disabled=false;get("download").disabled=false;status(l.ready);
      get("panel").scrollIntoView({block:"nearest",behavior:"smooth"});
    }catch(error){if(token===generation){console.warn("Alhidaa story card:",error);status(l.error)}}
  }
  async function copy(story,lang=pageLang(),button){
    if(!story?.title)return;
    const ok=await copyURL(urlFor(story,lang));if(!ok){open(story,lang);await copyFromDialog();return}
    if(button){const l=labels[lang];button.textContent=l.saved;setTimeout(()=>{button.textContent=l.copy},2000)}
  }
  window.AlhidaaShare=Object.freeze({open,copy,urlFor});
})();
