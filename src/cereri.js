/* „Ce a cerut clientul”: preferințele și detaliile din portal, afișate direct în fișa evenimentului.
   Paul le vede din contract; pentru barmani (care nu au voie la contracte) se copiază în config/cereri doar
   cererile clientului (fără preț și fără discuțiile tale cu el). Nu se copiază în fișă: aici e mereu varianta la zi. */
(function(){
const F=window.CPFS,DT=window.CPDet;let PUB={},lastSig="";
const spatii=s=>String(s||"").replace(/\s+/g," ").trim();
const cts=()=>window.__qr&&window.__qr.data?window.__qr.data().CT:[];
const det=c=>DT?DT.nou(c.det||null,(c.portalResp&&c.portalResp.det)||null)||{}:{};
function dinContract(c){if(!c)return null;const r=c.portalResp||{};
  const ids=Array.isArray(r.menuIds)&&r.menuIds.length?r.menuIds:enMenuIdsFrom((r.menu||[]).join(", "));
  return {obs:String(r.obs||"").trim(),det:DT?DT.rinduri(det(c)):[],menu:r.menu||[],menuIds:ids}}
const gol=x=>!x||!(x.obs||x.det.length||x.menu.length||x.menuIds.length);
const contract=(e,d)=>F&&F.isAdmin&&window.__qr?window.__qr.match(e,d||D):null;
function pentru(e){if(!F||!window.__qr)return null;return F.isAdmin?dinContract(contract(e)):PUB[window.__qr.code(e,D)]||null}
const discutii=c=>[...(c&&c.notes||[])].sort((a,b)=>String(a.d||a.at).localeCompare(String(b.d||b.at)));
function bloc(x,c){const N=F&&F.isAdmin?discutii(c):[];
  if(!(x&&(x.obs||x.det.length))&&!N.length)return "";
  return `<div class="ev-note ev-cer"><div class="k">Ce a cerut clientul</div>${x&&x.obs?`<p class="cer-t">${esc(x.obs)}</p>`:""}${x&&x.det.length?`<ul>${x.det.map(l=>`<li>${esc(l)}</li>`).join("")}</ul>`:""}${
    N.length?`<div class="k cer-d">Discuții cu clientul (le vezi doar tu)</div>${N.map(n=>`<p class="cer-t">${esc(String(n.d||n.at||"").slice(0,10).split("-").reverse().join("."))} — ${esc(n.t)}</p>`).join("")}`:""}</div>`}
/* fișele mai vechi au meniul și cererile lipite în „Mențiuni speciale”: acolo nu le mai arătăm a doua oară */
function mentiuni(e){const x=pentru(e);if(!x)return e.notes;const t0=spatii((e.notesRaw||[]).join(" "));let t=t0;
  [x.obs,x.menu.length?"Meniu: "+x.menu.join(", "):""].map(spatii).filter(Boolean).forEach(s=>{t=t.replace(s,()=>"")});
  if(t===t0)return e.notes;t=t.replace(/(?:\s*\.){2,}/g,".").replace(/^[\s.]+/,"").trim();return t?[t]:[]}
/* fișa completată dintr-un contract: același lucru din Contracte, din „Adaugă în fișă” și din calendar */
function pre(c){const x=dinContract(c),d=det(c),nr=s=>(String(s||"").match(/\d+/)||[""])[0];
  return {ct:c.id,ora:d.oraStart||c.oraEv||"",pers:nr(d.adulti)||nr(c.invitati),menuIds:x.menuIds.length?x.menuIds:null}}
async function sync(){if(!F||!F.isAdmin||!D||!cts().length)return;const ev={};
  D.events.forEach(e=>{const x=dinContract(contract(e));if(!gol(x))ev[window.__qr.code(e,D)]=x});
  const sig=JSON.stringify(ev);if(sig===lastSig)return;
  try{await F.fs.doc(`${F.base}/config/cereri`).set({ev,at:new Date().toISOString()});lastSig=sig}catch(err){}}
window.__cer={pentru,mentiuni,pre,html:e=>bloc(pentru(e),contract(e)),
  htmlCt:id=>{const c=id&&cts().find(x=>x.id===id);return c?bloc(dinContract(c),c):""},are:e=>{const x=pentru(e);return !!(x&&x.obs)}};
if(!F)return;
if(F.isAdmin){setTimeout(sync,3000);setInterval(()=>{if(document.visibilityState==="visible")sync()},10000)}
else F.fs.doc(`${F.base}/config/cereri`).onSnapshot(s=>{PUB=s.exists&&s.data().ev||{};rerender()},()=>{});
})();
