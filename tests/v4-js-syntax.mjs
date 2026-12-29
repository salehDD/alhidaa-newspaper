import {readFileSync,readdirSync} from "node:fs";
import {Script} from "node:vm";
import assert from "node:assert/strict";
const root=new URL("../v4/",import.meta.url);
let scripts=0;
for(const name of readdirSync(root)){
  if(!name.endsWith(".js")&&!name.endsWith(".html"))continue;
  const content=readFileSync(new URL(name,root));
  if(name.endsWith(".js")){new Script(content.toString(),{filename:name});scripts++}
  if(name.endsWith(".html"))for(const [full,attrs,body] of content.toString().matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
    if(/\bsrc\s*=/.test(attrs)||/type\s*=\s*["']application\//.test(attrs))continue;
    if(body.trim()){new Script(body,{filename:name+":"+scripts});scripts++}
  }
}
assert(scripts>0);console.log("Checked "+scripts+" scripts");
const data=readFileSync(new URL("news-2026-12-21.js",root),"utf8");
const stories=JSON.parse(data.slice(data.indexOf("[") , data.lastIndexOf("]")+1));
assert.equal(new Set(stories.map(s=>s.id)).size,stories.length);
assert(stories.every(s=>s.title&&s.titleFr&&s.image&&s.sourceUrl&&Number.isFinite(Date.parse(s.publishedAt))));

/* Editorial card labels: cover normal, bilingual and report cards without touching their retention. */
const indexPage=readFileSync(new URL("index.html",root),"utf8");
const markerStart=indexPage.indexOf("function isInstitutionReport(s){");
const markerEnd=indexPage.indexOf("function selectEditorialCards(",markerStart);
assert(markerStart>=0&&markerEnd>markerStart,"card label helpers exist");
const labelHelpers=indexPage.slice(markerStart,markerEnd);
const fakeDocument={createElement(){return {children:[],className:"",textContent:"",appendChild(child){this.children.push(child)}}}};
const labelApi=new Script(labelHelpers+"\n;({cardCategoryText,createEditorialCardLabels,isEditorialReportCard})").runInNewContext({document:fakeDocument});
const regular={id:"news-example",section:"mauritania",cat:"موريتانيا · اقتصاد",catFr:"Mauritanie · Économie"};
const report={id:"alhidaa-report-example",section:"economy",cat:"تقارير صحيفة الحِداء · الاقتصاد العالمي",catFr:"Rapports d’ALHIDAA · Économie mondiale"};
assert.equal(labelApi.cardCategoryText(regular,"ar"),"موريتانيا · اقتصاد");
assert.equal(labelApi.cardCategoryText(regular,"fr"),"Mauritanie · Économie");
assert.equal(labelApi.cardCategoryText({section:"world",cat:"العالم · سياسة"},"ar"),"دولي · سياسة");
assert.equal(labelApi.cardCategoryText({section:"technology",cat:"أخبار"},"ar"),"تكنولوجيا");
assert.equal(labelApi.cardCategoryText(report,"ar"),"الاقتصاد العالمي");
assert.equal(labelApi.cardCategoryText(report,"fr"),"Économie mondiale");
assert.equal(labelApi.createEditorialCardLabels(regular,"ar").children.length,1);
assert.equal(labelApi.createEditorialCardLabels(report,"ar").children[1].textContent,"تقرير");
assert.equal(labelApi.createEditorialCardLabels(report,"fr").children[1].textContent,"Reportage");
assert.equal(labelApi.isEditorialReportCard({section:"reports"}),true);
assert.equal(labelApi.isEditorialReportCard({id:"news-report-minister",cat:"موريتانيا · سياسة"}),false);
for(const story of stories)for(const lang of ["ar","fr"]){
 const labels=labelApi.createEditorialCardLabels(story,lang);
 assert(labels.children[0].textContent.trim());
 assert.equal(labels.children.length,labelApi.isEditorialReportCard(story)?2:1);
}
assert(indexPage.includes("card.appendChild(createEditorialCardLabels(s,lang))"),"labels are mounted by the main card renderer");
assert(indexPage.includes(".alhidaa-report-badge::before"),"report indicator has a red dot");
console.log("Bilingual category labels and report markers passed");


/* Editorial retention: regular cards expire at 20 hours; report cards at ten days.
 * The reports archive stays complete, and the manually pinned lead stays selected. */
const publicationHelper=indexPage.slice(indexPage.indexOf("function storyPublishedAt(s){"),indexPage.indexOf("function formatRelativePublication(s){"));
const selectionHelpers=indexPage.slice(indexPage.indexOf("const editorialCardPolicy="),indexPage.indexOf("function rebuildStoryCollections(){"));
const selectionApi=new Script(publicationHelper+"\n"+selectionHelpers+"\n;({editorialCardPolicy,selectEditorialCards,selectReportArchive})").runInNewContext();
const now=Date.parse("2027-01-10T12:00:00Z"),hour=60*60*1000,day=24*hour;
const makeStory=(id,age,extra={})=>({id,title:id,publishedAt:new Date(now-age).toISOString(),...extra});
const fixture=[
 makeStory("alhidaa-report-fresh",10*day-1),
 makeStory("alhidaa-report-exactly-ten-days",10*day),
 makeStory("alhidaa-report-old",11*day),
 makeStory("report-generic",12*day,{cat:"تقرير · اقتصاد"}),
 makeStory("report-generic-fresh",2*day,{section:"reports"}),
 makeStory("fresh-news",20*hour-1),
 makeStory("expired-news",20*hour),
 makeStory("pinned-news",30*day),
 makeStory("future-report",-hour,{section:"reports"}),
 makeStory("withdrawn",hour)
];
const policy={...selectionApi.editorialCardPolicy,leadId:"pinned-news",withdrawnCardKeys:["withdrawn"]};
assert.equal(policy.lifetimeHours,20);assert.equal(policy.reportLifetimeDays,10);
const selection=selectionApi.selectEditorialCards(fixture,now,policy);
assert.equal(selection.lead.id,"pinned-news");
assert.deepEqual(Array.from(selection.cards,s=>s.id),["fresh-news","report-generic-fresh","alhidaa-report-fresh","pinned-news"]);
const reportArchive=selectionApi.selectReportArchive(fixture,now);
assert.deepEqual(Array.from(reportArchive,s=>s.id),["report-generic-fresh","alhidaa-report-fresh","alhidaa-report-exactly-ten-days","alhidaa-report-old","report-generic"]);
assert(indexPage.includes("const reports=selectReportArchive(stories,Date.now());"),"report panel uses the unexpired archive");
const later=selectionApi.selectEditorialCards(fixture,now+1,policy);
assert(!later.cards.some(s=>s.id==="alhidaa-report-fresh"),"exact ten-day boundary removes a report from news cards");
assert(selectionApi.selectReportArchive(fixture,now+1).some(s=>s.id==="alhidaa-report-fresh"),"expired report remains in reports");
console.log("20-hour news and ten-day report card retention; report archive preserved");
