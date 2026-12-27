/* Alhidaa historical calendar. Entries are keyed by local month-day, not publication date.
   Add only verified events, with a reliable source and licensed image attribution if supplied.
   Images are optional; never fabricate an archival photograph. */
(() => {
 "use strict";
 const entries = {
  "12-27": {
   year:1945,title_ar:"ميلاد صندوق النقد الدولي",title_fr:"Naissance du Fonds monétaire international",
   text_ar:"دخلت اتفاقية تأسيس صندوق النقد الدولي حيز التنفيذ بعد توقيع 29 دولة عليها، في أعقاب مؤتمر بريتون وودز عام 1944، لتبدأ مرحلة جديدة في تنظيم النظام النقدي الدولي.",
   text_fr:"Les statuts du FMI entrent en vigueur après leur ratification par 29 pays, dans le prolongement de la conférence de Bretton Woods de 1944. Une nouvelle étape s’ouvre pour la coopération monétaire internationale.",
   source:"https://www.elibrary.imf.org/display/book/9781589066250/C1.xml",source_ar:"أرشيف صندوق النقد الدولي",source_fr:"Archives du FMI",
   image:"https://upload.wikimedia.org/wikipedia/commons/9/9d/Morgenthau_Bretton_Woods_opening_1944.jpg",
   image_credit_ar:"افتتاح مؤتمر بريتون وودز، يوليو 1944 (صورة سياقية) · الأرشيف الوطني الأمريكي، ملكية عامة.",
   image_credit_fr:"Ouverture de Bretton Woods, juillet 1944 (photo de contexte) · Archives nationales américaines, domaine public.",
   image_source:"https://commons.wikimedia.org/wiki/File:Morgenthau_Bretton_Woods_opening_1944.jpg"
  },
  "12-28": {
   year:1895,title_ar:"عرض لوميير الذي غيّر تاريخ السينما",title_fr:"La projection Lumière qui marque l’histoire du cinéma",
   text_ar:"نظّم الأخوان لوميير عرضاً سينمائياً عاماً مدفوعاً في غراند كافيه بباريس باستخدام جهاز السينماتوغراف. وسرعان ما انتشرت عروضهما في مدن عديدة.",
   text_fr:"Les frères Lumière organisent une projection publique payante au Grand Café à Paris avec leur cinématographe. Leurs séances se diffusent rapidement dans de nombreuses villes.",
   source:"https://visitmuseum.gencat.cat/fr/musee/museu-del-cinema-col-leccio-tomas-mallol/visite/els-germans-lumiere",source_ar:"متحف السينما – مجموعة توماس مالول",source_fr:"Musée du cinéma – collection Tomàs Mallol"
  },
  "12-29": {
   year:1989,title_ar:"فاتسلاف هافل رئيساً لتشيكوسلوفاكيا",title_fr:"Václav Havel élu président de la Tchécoslovaquie",
   text_ar:"انتُخب الكاتب والمسرحي فاتسلاف هافل رئيساً لتشيكوسلوفاكيا، عقب التحول السياسي الذي ارتبط بالثورة المخملية.",
   text_fr:"L’écrivain et dramaturge Václav Havel est élu président de la Tchécoslovaquie après la transition politique associée à la révolution de Velours.",
   source:"https://archive.vaclavhavel.cz/Archive/Detail/6774",source_ar:"أرشيف مكتبة فاتسلاف هافل",source_fr:"Archives de la bibliothèque Václav Havel"
  },
  "12-30": {
   year:1922,title_ar:"تأسيس الاتحاد السوفيتي",title_fr:"Création de l’Union soviétique",
   text_ar:"أُنشئ اتحاد الجمهوريات الاشتراكية السوفيتية من أربع جمهوريات اتحادية أولى. أصبح لاحقاً قوة عالمية كبرى قبل تفككه في 1991.",
   text_fr:"L’Union des républiques socialistes soviétiques est fondée par quatre entités fédérées. Elle devient une grande puissance mondiale avant sa dissolution en 1991.",
   source:"https://www.history.com/this-day-in-history/december-30/ussr-established",source_ar:"أرشيف HISTORY التاريخي",source_fr:"Archives historiques HISTORY"
  },
  "12-31": {
   year:1999,title_ar:"بنما تستعيد السيطرة الكاملة على القناة",title_fr:"Le Panama reprend le contrôle intégral du canal",
   text_ar:"تسلّمت بنما الإدارة والتشغيل الكاملين لقناة بنما ومناطقها المحيطة، تنفيذاً للاتفاقيات الموقعة مع الولايات المتحدة عام 1977.",
   text_fr:"Le Panama reprend intégralement l’exploitation et l’administration du canal et des zones adjacentes, conformément aux traités conclus avec les États-Unis en 1977.",
   source:"https://pancanal.com/en/the-panama-canal-commemorates-26-years-under-panamanian-administration/",source_ar:"هيئة قناة بنما",source_fr:"Autorité du canal de Panama"
  },
  "01-01": {
   year:1956,title_ar:"استقلال السودان",title_fr:"Indépendance du Soudan",
   text_ar:"أصبح السودان دولة مستقلة ذات سيادة في الأول من يناير 1956، منهياً مرحلة الحكم الثنائي البريطاني المصري.",
   text_fr:"Le Soudan devient un État indépendant et souverain le 1er janvier 1956, mettant fin au condominium anglo-égyptien.",
   source:"https://digitallibrary.un.org/record/1493424/files/E_1990_5_Add.41-EN.pdf",source_ar:"المكتبة الرقمية للأمم المتحدة",source_fr:"Bibliothèque numérique de l’ONU"
  },
  "01-02": {
   year:1959,title_ar:"إطلاق لونا 1 نحو القمر",title_fr:"Lancement de Luna 1 vers la Lune",
   text_ar:"انطلق المسبار السوفيتي لونا 1، ليصبح أول مركبة فضائية تمر بالقرب من القمر، ثم دخل مداراً حول الشمس.",
   text_fr:"La sonde soviétique Luna 1 est lancée. Elle réalise le premier survol lunaire et poursuit ensuite sa trajectoire en orbite autour du Soleil.",
   source:"https://www.nasa.gov/history/monograph10/key.html",source_ar:"أرشيف ناسا",source_fr:"Archives de la NASA"
  }
 };
 const root=document.querySelector("[data-alhidaa-history]");
 if(!root)return;
 const part=(selector)=>root.querySelector(selector);
 const card=part(".history-card"),date=part(".history-date"),image=part(".history-image"),details=part("details");
 const format=(now,locale,opts)=>new Intl.DateTimeFormat(locale,{timeZone:"Africa/Nouakchott",numberingSystem:"latn",...opts}).format(now);
 let stamp="";
 function render(){
  const now=new Date(),locale=document.documentElement.lang==="fr"?"fr":"ar";
  const bits=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Nouakchott",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const key=bits.find(x=>x.type==="month").value+"-"+bits.find(x=>x.type==="day").value;
  if(stamp===key+locale)return; stamp=key+locale;
  const entry=entries[key];
  root.hidden=!entry;
  if(!entry)return;
  const fr=locale==="fr", localized=k=>entry[k+"_"+locale]||entry[k+"_ar"]||"";
  part(".history-heading").textContent=fr?"Ce jour-là":"حدث في مثل هذا اليوم";
  part(".history-day").textContent=format(now,locale,{day:"numeric"});
  part(".history-month").textContent=format(now,locale,{month:"long"});
  part(".history-year").textContent=entry.year;
  part(".history-title").textContent=localized("title");
  part(".history-text").textContent=localized("text");
  part(".history-more").textContent=fr?"Découvrir l’événement":"عن الحدث";
  date.dateTime=String(entry.year)+"-"+key;
  const source=part(".history-source");
  source.href=entry.source;source.textContent=localized("source");
  part(".history-source-label").textContent=fr?"Source historique : ":"المصدر التاريخي: ";
  const credit=part(".history-credit");credit.hidden=!entry.image;
  credit.textContent=localized("image_credit");
  if(entry.image_source)credit.href=entry.image_source;else credit.removeAttribute("href");
  image.hidden=!entry.image;card.classList.toggle("has-image",!!entry.image);
  if(entry.image){
   image.alt=localized("image_credit");
   image.onerror=()=>{image.hidden=true;card.classList.remove("has-image");};
   if(image.getAttribute("src")!==entry.image)image.src=entry.image;
  }else{image.removeAttribute("src");image.alt="";}
  details.open=false;
 }
 render();
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)render()});
 setInterval(render,60000);
})();
