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
