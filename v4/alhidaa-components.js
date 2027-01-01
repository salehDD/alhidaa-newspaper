/* Alhidaa's native HTML adapter for the shadcn/ui component model.
 * Original implementation; upstream registry and MIT license are stored separately.
 */
(function(){
"use strict";
const normalize=value=>String(value||"").normalize("NFKD").replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").toLowerCase().trim();
const node=(tag,attrs={},value)=>{const el=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));if(value!==undefined)el.textContent=value;return el};
function settings(root){
 root.dataset.ahUi="settings";
 root.querySelectorAll('.settings-group').forEach(d=>{d.dataset.slot="accordion-item";const s=d.querySelector('summary');if(s){s.dataset.slot="accordion-trigger";s.querySelector('span')?.setAttribute('aria-hidden','true')}});
 root.querySelectorAll('input[type=checkbox][data-pref]').forEach(e=>{e.setAttribute('role','switch');e.dataset.slot='switch'});
 root.querySelectorAll('input[type=range][data-pref]').forEach(e=>e.dataset.slot='slider');
 root.querySelectorAll('select[data-pref]').forEach(e=>e.dataset.slot='native-select');
 root.querySelectorAll('button[data-action]').forEach(e=>e.dataset.slot='button');
}
function mountSearch(root,opts){
 const ar=opts.language==="ar",copy=ar?{label:"ابحث في الحِداء",placeholder:"عنوان أو كلمة مفتاحية…",clear:"مسح البحث",all:"الكل",reports:"التقارير",news:"الأخبار",empty:"لا توجد نتائج مطابقة",count:n=>n+" نتيجة",hint:"ابحث بالأسماء والموضوعات والعناوين.",more:"عرض المزيد",open:"فتح الخبر"}:{label:"Rechercher dans Alhidaa",placeholder:"Titre ou mot-clé…",clear:"Effacer",all:"Tout",reports:"Reportages",news:"Actualités",empty:"Aucun résultat correspondant",count:n=>n+" résultat"+(n===1?"":"s"),hint:"Recherchez par nom, sujet ou titre.",more:"Afficher plus",open:"Ouvrir l’article"};
 const previous=root._ahSearch?.snapshot()||history.state?.ahSearch||{};
 let filter=["all","reports","news"].includes(previous.filter)?previous.filter:"all",limit=24;
 root.replaceChildren();root.dataset.ahUi="search";
 const form=node("form",{"role":"search","class":"ah-search-form","data-slot":"command"});
 const label=node("label",{"for":"ahSearchInput","class":"ah-search-label"},copy.label);
 const inputGroup=node("div",{"class":"ah-search-input-group","data-slot":"input-group"});
 const input=node("input",{id:"ahSearchInput",type:"search",autocomplete:"off",placeholder:copy.placeholder,"data-slot":"command-input"});input.value=typeof previous.query==="string"?previous.query.slice(0,160):"";input.maxLength=160;
 const clear=node("button",{type:"button",class:"ah-search-clear","aria-label":copy.clear,"data-slot":"button"},"×");
 inputGroup.append(input,clear);form.append(label,inputGroup);
 const hint=node("p",{class:"ah-search-hint"},copy.hint);
 const filters=node("div",{class:"ah-search-filters",role:"group","aria-label":copy.label,"data-slot":"toggle-group"});
 const byFilter={};for(const k of ["all","news","reports"]){const b=node("button",{type:"button","data-slot":"toggle",class:"ah-search-filter","aria-pressed":String(k===filter)},copy[k]);byFilter[k]=b;b.onclick=()=>{filter=k;limit=24;render(true)};filters.append(b)}
 const status=node("p",{class:"ah-search-status",role:"status","aria-live":"polite"});
 const list=node("ul",{class:"ah-search-results","data-slot":"command-list"});
 const more=node("button",{type:"button",class:"ah-search-more","data-slot":"button"},copy.more);more.hidden=true;more.onclick=()=>{limit+=24;const count=list.childElementCount;render(false);list.children[count]?.querySelector("a")?.focus()};
 root.append(form,hint,filters,status,list,more);
 function snapshot(){return {query:input.value,filter}}
 function save(){try{history.replaceState({...history.state,ahSearch:snapshot()},"",location.href)}catch{}}
 function render(keep){
  if(keep)save();Object.entries(byFilter).forEach(([k,b])=>b.setAttribute("aria-pressed",String(k===filter)));
  clear.hidden=!input.value;const tokens=normalize(input.value).split(/\s+/).filter(Boolean);
  const seen=new Set();const data=opts.stories().filter(s=>{const key=s.id||s.title;if(!key||seen.has(key))return false;seen.add(key);const report=opts.isReport(s);if(filter==="reports"&&!report||filter==="news"&&report)return false;const index=normalize([s.title,s.titleFr,s.cat,s.catFr,s.desc,s.descFr].join(" "));return tokens.every(t=>index.includes(t))}).sort((a,b)=>opts.date(b)-opts.date(a));
  status.textContent=data.length?copy.count(data.length):copy.empty;list.replaceChildren();
  for(const s of data.slice(0,limit)){const item=node("li",{"data-slot":"command-item"});const a=node("a",{href:opts.href(s),class:"ah-search-result"});a.append(node("span",{class:"ah-search-meta"},[ar?s.cat:s.catFr,opts.formatDate(s)].filter(Boolean).join(" · ")),node("strong",{},ar?s.title:(s.titleFr||s.title)));item.append(a);list.append(item)}
  more.hidden=data.length<=limit;
 }
 input.addEventListener("input",()=>{limit=24;render(true)});
 clear.onclick=()=>{input.value="";limit=24;render(true);input.focus()};
 form.addEventListener("submit",e=>{e.preventDefault();list.querySelector("a")?.click()});
 input.addEventListener("keydown",e=>{if(e.key==="ArrowDown"&&list.firstElementChild){e.preventDefault();list.querySelector("a")?.focus()}});
 list.addEventListener("keydown",e=>{const a=e.target.closest("a");if(!a)return;const li=a.parentElement;if(e.key==="ArrowDown"){e.preventDefault();li.nextElementSibling?.querySelector("a")?.focus()}else if(e.key==="ArrowUp"){e.preventDefault();(li.previousElementSibling?.querySelector("a")||input).focus()}});
 root._ahSearch={snapshot,refresh(){render(false)}};render(false);return root._ahSearch;
}
window.AlhidaaUI=Object.freeze({settings,mountSearch,normalize});
})();