/* Rezumatul săptămânii: sursa pentru restanțele din Calendar și pentru emailul de luni dimineață (oprit).
   Cardul „Săptămâna ta” din Contracte a fost scos (dec. 2026): repeta restanțele.
   Calculul e în cp-core.js (CPCore.rezumat), același și în aplicație, și în email.
   Aplicația salvează în privat/rezumat ce știe doar ea (fișa săptămânii cu echipele și ce lipsește din stoc),
   ca robotul de luni (tools/rezumat/) să aibă datele chiar dacă nu deschizi aplicația în dimineața aceea. */
(function(){
const F=window.CPFS,C=window.CPCore;if(!F||!F.isAdmin||!C)return;
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const dsKey=f=>"d-"+String(f).replace(/[^A-Za-z0-9_\-.~:@+]/g,"-").slice(0,150);
let DISP={},STOC=null,lastSig="";

F.fs.collection(`${F.base}/disp`).onSnapshot(s=>{const n={};s.docs.forEach(d=>{const x=d.data()||{};n[d.id]={name:x.name||"",conf:x.conf||{}}});DISP=n;refresh()},()=>{});

/* fișa săptămânii încărcate: evenimente, ore, persoane, echipă */
function fisa(){try{const e=window.__cp&&window.__cp.evd();if(!e||!e.aoa)return null;const D=window.__cp.parseAOA(e.aoa,e.fileName),ds=dsKey(e.fileName);
  return {ds,title:D.title&&D.title.big||e.fileName,events:D.events.map(x=>{const d=x.date||(D.title&&D.title.date);
    return {key:`${ds}|${x.col}`,ct:x.ct||"",name:x.name,date:d?C.iso(d):"",time:x.time||"",persons:typeof x.persons==="number"?x.persons:(x.persons?String(x.persons):""),team:x.team||[]}})}}catch(err){return null}}
/* ce nu ajunge din stoc pentru evenimentele planificate și ce e sub zero */
async function stoc(){if(!window.__stocAll)return null;try{const all=await window.__stocAll();
  return {lipsa:all.filter(a=>a.disponibil<0).map(a=>({label:a.articol,lipsa:Math.round(-a.disponibil*100)/100})).sort((a,b)=>b.lipsa-a.lipsa).slice(0,30),
    minus:all.filter(a=>a.stoc<0).map(a=>a.articol).slice(0,30)}}catch(e){return null}}
async function publish(){if(document.visibilityState!=="visible")return;
  const s=await stoc();if(s)STOC=s;const f=fisa();
  const data={fisa:f||{ds:"",title:"",events:[]},stoc:STOC||{lipsa:[],minus:[]}},sig=JSON.stringify(data);
  if(sig===lastSig)return;
  try{await F.fs.doc(`${F.base}/privat/rezumat`).set({...data,at:new Date().toISOString(),by:F.NAME||""});lastSig=sig;refresh()}catch(e){}}
setTimeout(publish,6000);setInterval(publish,90000);
document.addEventListener("cp-stoc",()=>{clearTimeout(publish._t);publish._t=setTimeout(publish,3000)});

function calc(){const q=window.__qr&&window.__qr.data?window.__qr.data():{CT:[],LEADS:[]};
  return C.rezumat({contracte:q.CT,leads:q.LEADS,disp:DISP,sursa:{fisa:fisa()||{events:[]},stoc:STOC||{lipsa:[],minus:[]},at:new Date().toISOString()}},Date.now())}
function refresh(){if(window.__aziRender)window.__aziRender()}
window.__rez={calc,publish};
})();
