import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const read=name=>readFileSync(new URL("../v4/"+name,import.meta.url),"utf8");
const context=vm.createContext({window:{},URL,location:new URL("https://alhidaa-v4.pages.dev/")});
vm.runInContext(read("podcast-catalog.js"),context);
vm.runInContext(read("podcast.js"),context);
const normalize=context.window.AlhidaaPodcast.normalizeCatalog;
test("catalog ships empty rather than fabricating editorial content",()=>assert.equal(context.window.AlhidaaPodcastEpisodes.length,0));
test("approved native and curated episodes normalize, reject invalid media, sort and deduplicate",()=>{
 const title={ar:"اختبار",fr:"Test"}, base={title,language:"ar"};
 const native={...base,id:"native",kind:"original",audio:"./episode.mp3",publishedAt:"2026-12-30"};
 const curated={...base,id:"curated",kind:"selected",source:"https://example.org/episode",embed:"https://open.spotify.com/embed/episode/123",publishedAt:"2026-12-31"};
 const link={...base,id:"link",kind:"selected",source:"https://example.org/podcast",embed:"https://evil.example/embed"};
 const records=normalize([native,curated,native,link,{...base,id:"missing-source",kind:"selected",audio:"./episode.mp3"},{...base,id:"bad",kind:"original",audio:"javascript:alert(1)"}]);
 assert.deepEqual(Array.from(records,x=>x.id),["curated","native","link"]);
 assert.equal(records[1].audio,"https://alhidaa-v4.pages.dev/episode.mp3");
 assert.equal(records[0].embed,"https://open.spotify.com/embed/episode/123");
 assert.equal(records[2].embed,"");
});
test("homepage mounts the new tool with language and competing audio controls",()=>{
 const page=read("index.html"),sw=read("sw.js");
 for(const asset of ["podcast.css","podcast.js","podcast-catalog.js"]){assert(page.includes(asset));assert(sw.includes(asset))}
 assert(page.includes("window.AlhidaaPodcast.mount(hubPanel"));
 assert(page.includes("._alhidaaPodcast?.setLanguage(lang)"));
 assert(page.includes("._alhidaaPodcast?.pause()"));
 assert(!page.includes("مساحة البودكاست جاهزة للتطوير"));
});
