/* Reader choices are device-local. Legacy stars and votes are left intact. */
(()=>{
"use strict";
const KEY="alhidaa_reader_interactions_v2",LEGACY="alhidaa_interactions_v1";
const $=id=>document.getElementById(id);
const parse=k=>{try{const v=JSON.parse(localStorage.getItem(k)||"{}");return v&&typeof v==="object"&&!Array.isArray(v)?Object.assign(Object.create(null),v):Object.create(null)}catch{return Object.create(null)}};
const save=state=>{try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch{return false}};
const text=v=>typeof v==="string"?v:"";
const key=s=>s.id?"id:"+String(s.id):"title:"+text(s.title);
const fallback=title=>"title:"+title;
const info=s=>({id:s.id?String(s.id):"",title:text(s.title),titleFr:text(s.titleFr),image:text(s.image)});
const url=(s,lang)=>"./article.html?"+new URLSearchParams({lang,...(s.id?{id:s.id}:{story:s.title})});
const savedLegacy=()=>parse(LEGACY);
const choices={
  helpful:["مفيد","Utile"], clarification:["يحتاج توضيحًا","À clarifier"],
  save:["حفظ","Enregistrer"],share:["مشاركة","Partager"],
  new_information:["معلومة جديدة","Nouvelle info"],deeper_understanding:["فهم أعمق","Mieux compris"],more_details:["أحتاج تفاصيل","Plus de détails"]
};
function migrate(s,state){
 const k=key(s),old=state[fallback(s.title)],previous=state[k];
 if(previous)return previous;
 const fromLegacy=savedLegacy()[s.title];
 const item={...info(s),vote:null,value:null,saved:old?!!old.saved:!!fromLegacy?.saved,savedAt:old?.savedAt||0};
 if(old){item.vote=old.vote||null;item.value=old.value||null}
 return item;
}
function mount(story,lang){
 const fr=lang==="fr", t=(ar,en)=>fr?en:ar;
 const root=$("readerFeedback"),bar=$("readerReactions"),status=$("readerStatus");if(!root)return;
 const k=key(story);
 let state=parse(KEY),item={...migrate(story,state),...info(story)};
 if(k!==fallback(story.title)&&state[fallback(story.title)])delete state[fallback(story.title)];
 state[k]=item;
 if(item.saved||item.vote||item.value)save(state);
 root.setAttribute("aria-label",t("تفاعل القارئ","Vos réactions"));
 bar.setAttribute("aria-label",t("أدوات التفاعل","Actions de lecture"));
 $("articleValueTitle").textContent=t("ما القيمة التي أضافتها لك هذه المادة؟","Que vous apporte cet article ?");
 $("shareText").textContent=t(...choices.share);
 $("readerLibraryText").textContent=t("المحفوظات","Articles enregistrés");
 $("readerLibrary").href="./saved.html?lang="+lang;
 const buttons=[...root.querySelectorAll("[data-reader-choice]")];
 const paint=()=>{
  for(const b of buttons){
   const c=b.dataset.readerChoice;
   const selected=c==="save"?!!item.saved:["helpful","clarification"].includes(c)?item.vote===c:item.value===c;
   b.setAttribute("aria-pressed",String(selected));
   b.querySelector("span").textContent=c==="save"&&selected?t("تم الحفظ","Enregistré"):t(...choices[c]);
  }
 };
 paint();
 for(const b of buttons)b.addEventListener("click",()=>{
  state=parse(KEY);
  item={...migrate(story,state),...info(story)};
  const c=b.dataset.readerChoice;
  if(c==="save"){item.saved=!item.saved;item.savedAt=item.saved?Date.now():0}
  else if(c==="helpful"||c==="clarification")item.vote=item.vote===c?null:c;
  else item.value=item.value===c?null:c;
  state[k]=item;
  if(k!==fallback(story.title)&&state[fallback(story.title)])delete state[fallback(story.title)];
  const persisted=save(state);
  paint();
  const selected=b.getAttribute("aria-pressed")==="true";
  status.textContent=!persisted?t("تعذر الحفظ على هذا الجهاز.","Enregistrement impossible sur cet appareil."):c==="save"?(selected?t("أضيفت المادة إلى محفوظاتك.","Article ajouté à votre liste."):t("أزيلت المادة من المحفوظات.","Article retiré de votre liste.")):(selected?t("شكرًا على ملاحظتك.","Merci pour votre retour."):t("أُلغي اختيارك.","Choix annulé."));
  if(persisted&&selected)document.dispatchEvent(new CustomEvent("alhidaa-reader-choice",{detail:{kind:c,article:item.id}}));
 });
 window.addEventListener("pageshow",()=>{state=parse(KEY);item={...migrate(story,state),...info(story)};paint()});
}
function library(lang,catalog=[]){
 const fr=lang==="fr",t=(ar,en)=>fr?en:ar,root=$("savedList"),empty=$("savedEmpty"),count=$("savedCount"),notice=$("savedNotice");if(!root)return;
 let state=parse(KEY),changed=false;
 // Resolve old title-keyed bookmarks when the catalog can identify them; keep a title fallback otherwise.
 for(const [title,old] of Object.entries(savedLegacy())){
  if(!old?.saved)continue;
  if(Object.values(state).some(v=>v?.title===title))continue;
  const story=catalog.find(s=>s?.title===title)||{title};
  state[key(story)]={...info(story),vote:null,value:null,saved:true,savedAt:0};changed=true;
 }
 if(changed)save(state);
 function render(){
  const items=Object.entries(state).filter(([,v])=>v?.saved&&v.title).sort((a,b)=>(b[1].savedAt||0)-(a[1].savedAt||0));
  count.textContent=new Intl.NumberFormat(fr?"fr-FR":"ar-MR").format(items.length);
  root.replaceChildren();empty.hidden=items.length>0;
  for(const [k,s] of items){
   const li=document.createElement("li"),link=document.createElement("a"),title=document.createElement("span");
   link.href=url(s,lang);link.className="saved-article-link";
   if(s.image){
    try{const imageURL=new URL(s.image,location.href);if(["https:","http:"].includes(imageURL.protocol)){const img=document.createElement("img");img.src=imageURL.href;img.alt="";img.loading="lazy";img.addEventListener("error",()=>img.remove(),{once:true});link.append(img)}}catch{}
   }
   title.textContent=(fr?s.titleFr:s.title)||s.title;link.append(title);li.append(link);
   const remove=document.createElement("button");remove.type="button";remove.className="saved-remove";remove.textContent=t("إزالة","Retirer");remove.setAttribute("aria-label",t("إزالة: ","Retirer : ")+title.textContent);
   remove.onclick=()=>{
    state=parse(KEY);
    const current=state[k]||s;
    state[k]={...current,saved:false,savedAt:0};
    if(!save(state)){notice.textContent=t("تعذر حفظ التغيير.","Impossible d’enregistrer la modification.");state[k]=current;return}
    notice.textContent=t("أزيلت المادة من المحفوظات.","Article retiré de votre liste.");render();
   };
   li.append(remove);root.append(li);
  }
 }
 render();window.addEventListener("pageshow",()=>{state=parse(KEY);render()});
 window.addEventListener("storage",e=>{if(e.key===KEY){state=parse(KEY);render()}});
}
window.AlhidaaReader={mount,library};
})();