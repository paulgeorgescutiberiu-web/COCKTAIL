/* ---------- Încărcarea: lista pentru depozit ----------
   „Doar ce a rămas”, anularea ultimei bife, ordinea din depozit (config/ordine, o pune Paul), ecranul aprins, vibrația și verificarea de final.
   Bifele rămân cele comune (setChecked). */
let INC={f:store.get("incf",true),undo:null,fin:null,ed:null},ORD=[],ordSub=false,wl=null;
function ordAsculta(){const F=window.CPFS;if(ordSub||!F||!F.fs)return;ordSub=true;F.fs.doc(`${F.base}/config/ordine`).onSnapshot(d=>{const L=d.exists&&Array.isArray(d.data().list)?d.data().list:[];if(JSON.stringify(L)!==JSON.stringify(ORD)){ORD=L;rerender()}},()=>{ordSub=false})}
async function ecranAprins(on){
  if(!on){if(wl){const w=wl;wl=null;try{await w.release()}catch(e){}}return}
  if(wl||!navigator.wakeLock)return;try{wl=await navigator.wakeLock.request("screen");wl.addEventListener("release",()=>{wl=null})}catch(e){wl=null}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&incActiv())ecranAprins(true)});
const incActiv=()=>!!(D&&D.events.some(e=>e.id===route)&&evModeNow()==="incarcare"&&!document.getElementById("v-evenimente").hidden);
const incLab=k=>{const i=D.items.find(x=>x.key===k);return i?i.excelLabel:""};
function viewIncarcare(e,G){
  ordAsculta();
  const ro=DB&&canWrite===false,nec=new Set(deIncarcat(e).map(i=>i.key)),ls=loadStats(e),ram=ls.n-ls.ok;
  if(INC.ed&&evAdm())return incOrdine();
  const it=k=>D.items.find(x=>x.key===k),camp=k=>{const i=it(k);return !incEch(i)&&!inFisa(e,k)&&!incNu(e,i)},faraCat=k=>camp(k)&&isChecked(e.id,k)&&!luatScris(e,it(k)),pp=k=>incPaul(e,it(k)),nu=k=>incNu(e,it(k)),ramP=D.items.filter(i=>incPaul(e,i)&&inFisa(e,i.key)&&!isChecked(e.id,i.key));
  let h=`<div class="inc-sus"><b class="inc-nr">${!ls.n?"Nimic de încărcat":ram?`Mai ai ${ram} de încărcat`:"Totul e încărcat ✓"}</b><div class="ev-pbar"><i style="width:${ls.n?ls.ok/ls.n*100:0}%"></i></div><span class="ev-ptext">${ls.ok} din ${ls.n} bifate</span></div>`;
  h+=`<button type="button" class="btn inc-mare" data-inc="f" aria-pressed="${INC.f}">${INC.f?`Arată și ce e bifat`:`Ascunde ce e bifat`}</button>`;
  h+=`<p class="ev-mode">${DB?(ro?"Vezi bifele echipei, dar nu poți bifa.":"Bifele se văd la toată echipa, în timp real. Ecranul rămâne aprins cât încarci, dacă telefonul permite."):"Bifele se salvează doar pe acest dispozitiv."}</p>`;
  const rand=r=>{const c=isChecked(e.id,r.k),w=c?whoText(whoInfo(e.id,r.k)):"";
    return `<div class="ev-item ${c&&!faraCat(r.k)?"done":""} ${r.blank?"blank":""}"><label><input type="checkbox" data-k="${r.k}" ${c?"checked":""} ${ro?"disabled":""}><span class="lbl">${esc(r.label)}${r.sub?`<small>${esc(r.sub)}</small>`:""}${pp(r.k)&&poz.has(incLab(r.k))?`<small class="inc-pt">O pune Paul</small>`:!pp(r.k)&&!nec.has(r.k)&&!nu(r.k)?faraCat(r.k)?`<small class="inc-pt">bifat: scrie și câte ai luat</small>`:`<small>fără cantitate în fișă</small>`:""}${w?`<small class="who">${esc(w)}</small>`:""}</span></label>
      ${r.rec?`<button class="ev-rec" data-rec="${esc(r.rec.id)}">Rețetă</button>`:""}${camp(r.k)?`<label class="rt-dus" data-xk="${esc(r.k)}"><span>luat</span><input class="ev-xin" data-f="luat" type="text" inputmode="decimal" autocomplete="off" value="${luatScris(e,it(r.k))?num(luatScris(e,it(r.k))):""}" placeholder="?" aria-label="Luat ${esc(r.label)}" ${ro?"disabled":""}></label>`:`<span class="qv ${r.txt?"txt":""}">${esc(r.q)}</span>`}</div>`};
  const arat=r=>INC.f?!nu(r.k)&&(!isChecked(e.id,r.k)||faraCat(r.k)):true,poz=new Map(ORD.map((l,i)=>[l,i]));
  const butP=c=>!PAUL_CATS.includes(c)?"":evAdm()&&!ro?`<button type="button" class="inc-p" data-inc="paul" data-c="${c}" aria-pressed="${paulCat(e.paul,c)}">${paulCat(e.paul,c)?"✓ ":""}O pune Paul</button>`:paulCat(e.paul,c)?`<span class="inc-pb">O pune Paul</span>`:"",catId=n=>(CATS.find(c=>c.name===n)||{}).id;
  const toate=G.flatMap(g=>g.rows.map(r=>({...r,g:g.name}))),cu=toate.filter(r=>poz.has(incLab(r.k))).sort((a,b)=>poz.get(incLab(a.k))-poz.get(incLab(b.k)));
  const sect=(t,L,p="")=>{const V=L.filter(arat);if(!V.length)return "";const N=L.filter(r=>nec.has(r.k)),b=N.filter(r=>isChecked(e.id,r.k)).length;
    return `<h2 class="ev-h2">${t} <span class="cnt ${N.length&&b===N.length?"all":""}">${!N.length?"":b===N.length?"toate bifate ✓":`${b} din ${N.length} bifate`}</span>${p}</h2><div class="ev-list">${V.map(rand).join("")}</div>`};
  /* cu ordinea din depozit, categoriile se amestecă: butoanele stau deasupra listei */
  if(cu.length){const B=PAUL_CATS.filter(c=>D.items.some(i=>i.cat===c)&&butP(c)).map(c=>`<span>${esc(CATS.find(x=>x.id===c).name)} ${butP(c)}</span>`);if(B.length)h+=`<div class="inc-pl">${B.join("")}</div>`}
  if(cu.length)h+=sect("În ordinea din depozit",cu);
  G.forEach(g=>h+=sect(cu.length?`${g.name} <small>(fără loc în ordine)</small>`:g.name,g.rows.filter(r=>!poz.has(incLab(r.k))),cu.length?"":butP(catId(g.name))));
  if(ls.n)h+=`<button type="button" class="btn primary inc-mare" data-inc="fin">Verifică încărcarea înainte de plecare</button>`;
  if(INC.fin===e.id){const L=toate.filter(r=>nec.has(r.k)&&!isChecked(e.id,r.k));
    h+=L.length?`<div class="ev-alert inc-fin" role="status"><b>${L.length===1?"Lipsește un articol":`Lipsesc ${L.length} articole`}. Nu pleca încă.</b><ul>${L.map(r=>`<li>${esc(r.label)}: ${esc(r.q)}</li>`).join("")}</ul></div>`
      :`<div class="ev-ok inc-fin" role="status"><b>Totul e bifat: ${ls.n} articole.</b> ${SY.n?"Bifele sunt pe telefon și încă se trimit la echipă.":ramP.length?"":"Poți pleca."}</div>`;
    if(ramP.length)h+=`<div class="ev-alert" role="status"><b>Le pune Paul și nu sunt bifate încă:</b> ${ramP.map(i=>esc(i.label)+(e.values[i.key]&&e.values[i.key].v?" "+esc(typeof e.values[i.key].v==="number"?num(e.values[i.key].v):e.values[i.key].v):"")).join(", ")}</div>`}
  if(INC.fin===e.id){const L=toate.filter(r=>faraCat(r.k));if(L.length)h+=`<div class="ev-alert inc-fc" role="status"><b>Bifate, dar fără cantitate:</b> ${L.map(r=>esc(r.label)).join(", ")}. Scrie câte ai luat, altfel nu intră în consum.</div>`}
  h+=`<div class="inc-jos">${ls.ok&&!ro?`<button class="ev-link" id="evReset">Debifează tot</button>`:""}${evAdm()&&ram?`<button class="ev-link" id="evAll">Bifează tot</button>`:""}${evAdm()?`<button type="button" class="ev-link" data-inc="ord">${ORD.length?"Schimbă ordinea din depozit":"Pune ordinea din depozit"}</button>`:""}</div>`;
  if(INC.undo&&INC.undo.ev===e.id)h+=`<div class="inc-undo" role="status"><span>${esc(INC.undo.t)} ${INC.undo.v?"bifat":"debifat"}</span><button type="button" data-inc="undo">Anulează</button></div>`;
  return h}
/* ordinea: apeși articolele în ordinea în care le iei de pe rafturi */
function incOrdine(){const L=INC.ed;
  return `<div class="inc-ord"><h2 class="ev-h2">Ordinea din depozit</h2><p class="ev-mode">Apasă articolele în ordinea în care treci pe lângă ele. Primul apăsat e nr. 1. Apeși din nou ca să-l scoți. Cele neapăsate rămân la sfârșit. Ordinea e aceeași la toate evenimentele și o vede toată echipa.</p>
    <div class="inc-act"><button class="btn primary" data-inc="ord-ok">Salvează ordinea</button><button class="btn" data-inc="ord-zero">De la capăt</button><button class="btn" data-inc="ord-nu">Renunță</button></div>
    <div class="ev-list">${D.items.map(i=>{const p=L.indexOf(i.excelLabel);return `<button type="button" class="inc-o ${p<0?"":"on"}" data-inc="ord-p" data-l="${esc(i.excelLabel)}" aria-pressed="${p>=0}"><b>${p<0?"":p+1}</b><span>${esc(i.label)}</span></button>`}).join("")}</div></div>`}
function incBifa(k,v,inapoi){const e=D.events.find(x=>x.id===route),i=D.items.find(x=>x.key===k);if(!e||!i)return;
  setChecked(e.id,k,v);INC.undo=inapoi?null:{ev:e.id,k,v,t:i.label};INC.fin=null;
  if(v){try{navigator.vibrate&&navigator.vibrate(20)}catch(x){}}ecranAprins(true);
  /* bifa pe care ai apăsat-o nu mai ține ecranul pe loc */
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();rerender()}
$("#evView").addEventListener("click",async ev=>{const b=ev.target.closest("[data-inc]");if(!b)return;const a=b.dataset.inc;
  if(a==="f"){INC.f=!INC.f;store.set("incf",INC.f);rerender();return}
  if(a==="paul"){const e=D.events.find(x=>x.id===route),c=b.dataset.c;if(!e||!evAdm()||!PAUL_CATS.includes(c))return;b.disabled=true;
    const ok=await setMeta(e.col,"PUNE PAUL",v=>paulComuta(String(v||"").split("|").map(norm),c).join(" | "));if(!ok&&document.contains(b))b.disabled=false;return}
  if(a==="undo"){const u=INC.undo;if(u)incBifa(u.k,!u.v,true);return}
  if(a==="fin"){INC.fin=route;rerender();const x=document.querySelector(".inc-fin");if(x)x.scrollIntoView({block:"center"});return}
  if(a==="ord"){INC.ed=ORD.slice();rerender();window.scrollTo(0,0);return}
  if(a==="ord-nu"){INC.ed=null;rerender();return}
  if(a==="ord-zero"){INC.ed=[];rerender();return}
  if(a==="ord-p"){const l=b.dataset.l,i=INC.ed.indexOf(l);i<0?INC.ed.push(l):INC.ed.splice(i,1);rerender();return}
  if(a==="ord-ok"){const F=window.CPFS,L=INC.ed.slice();b.disabled=true;F.fs.doc(`${F.base}/config/ordine`).set({list:L,at:new Date().toISOString()}).catch(()=>toast("Ordinea nu s-a salvat. Încearcă din nou."));ORD=L;INC.ed=INC.undo=null;INC.f=true;store.set("incf",true);toast("Ordinea din depozit e salvată.");rerender();window.scrollTo(0,0)}
});
