/* ---------- Sezonul: semaforul evenimentelor viitoare (doar Paul) ----------
   Se deschide din Calendar. Pentru fiecare eveniment: contract, avans, oră, invitați, meniu; pentru fiecare zi: barmanii necesari față de câți ai.
   Aplicația știe doar de contracte. „Verifică în Google Calendar” aduce și evenimentele trecute în calendar fără contract aici.
   Calculul e în cp-core.js (CPCore.sezon). Rezultatul verificării și rândurile ascunse stau în privat/sezon. */
(function(){
const V=document.getElementById("v-sezon"),F=window.CPFS,C=window.CPCore;if(!V||!F||!C)return;
if(!F.isAdmin){V.innerHTML=`<p class="ev-file">Doar administratorul vede sezonul.</p>`;return}
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const REF=()=>F.fs.doc(`${F.base}/privat/sezon`),pl=(n,a,b)=>`${n} ${n===1?a:b}`;
let started=false,CAL=[],IGN={},AT="",DISP=[],doar=true,busy="",msg="";
const date=()=>window.__qr&&window.__qr.data?window.__qr.data():{CT:[],FIRMA:{}};
const oameni=()=>parseInt(date().FIRMA&&date().FIRMA.capPpl,10)||0;
const calc=()=>C.sezon(date().CT,{azi:C.iso(new Date()),calendar:CAL,ign:IGN,oameni:oameni()});
/* cine a marcat că poate sau nu poate în ziua aceea (Echipa → Disponibilitate) */
const pot=d=>{const a=[],b=[];DISP.forEach(x=>{const v=x.days&&x.days[d];if(v==="da")a.push(x.name);else if(v==="nu")b.push(x.name)});return {a,b}};
const SEMN={ok:"✓",rau:"✕",atent:"!",tarziu:"·"};
function rand(x){const c=x.c,e=x.e;
  return `<div class="sez-r sez-${x.st}"><div class="sez-t"><b>${esc(x.nume)}</b><small>${[x.client&&x.client!==x.nume?x.client:"",x.ora?"ora "+x.ora:"",x.inv?x.inv+" invitați":"",(x.barmani.sigur?"":"cel puțin ")+pl(x.barmani.n,"barman","barmani"),e?"doar în Google Calendar":""].filter(Boolean).map(esc).join(" · ")}</small>
    <div class="sez-l">${x.L.filter(l=>l.st!=="tarziu").map(l=>`<span class="sez-c ${l.st}"><i aria-hidden="true">${SEMN[l.st]}</i> ${esc(l.t)}</span>`).join("")}</div></div>
    <div class="qr-la">${c?`<button class="btn" data-szct="${esc(c.id)}">Deschide</button>`:`<button class="btn primary" data-sznou="${esc(e.id)}">Fă contract</button><button class="btn" data-szign="${esc(e.id)}">${e.poate?"E același":"Nu e eveniment"}</button>`}</div></div>`}
function ziHTML(z,toate){const ev=toate?z.ev:z.ev.filter(x=>x.st!=="ok"),n=z.ev.length,o=oameni(),p=pot(z.d),d=C.parseDay(z.d);
  const cap=n>1||z.lipsa?`<p class="sez-cap${z.lipsa?" rau":""}">${pl(n,"eveniment","evenimente")} · îți trebuie ${z.sigur?"":"cel puțin "}<b>${pl(z.nec,"barman","barmani")}</b>${o?` · ai ${o}${z.lipsa?` · <b>îți lipsesc ${z.lipsa}</b>`:""}`:""}${p.a.length?` · pot: ${p.a.map(esc).join(", ")}`:""}${p.b.length?` · nu pot: ${p.b.map(esc).join(", ")}`:""}</p>`:"";
  if(!ev.length&&!z.lipsa)return "";
  return `<section class="sez-z"><h3>${esc(C.ZI[d.getDay()])}, ${d.getDate()} ${esc(C.MON[d.getMonth()])}</h3>${cap}${ev.map(rand).join("")}${!toate&&ev.length<n?`<p class="ev-file">${n-ev.length===1?"Încă un eveniment în ziua asta e în regulă":`Încă ${n-ev.length} evenimente în ziua asta sunt în regulă`}.</p>`:""}</section>`}
function render(){strip();if(!started||V.hidden)return;const S=calc(),o=oameni();
  let h=`<div class="st-top"><div><p class="ev-file">Ce lipsește la fiecare eveniment viitor și în ce zile nu-ți ajung oamenii.</p></div></div>
    <div class="sez-n"><div class="rau"><b>${S.rau}</b><span>de rezolvat</span></div><div class="atent"><b>${S.atent}</b><span>cu detalii lipsă</span></div><div class="ok"><b>${S.ok}</b><span>în regulă</span></div><div class="${S.zilePline?"rau":""}"><b>${o?S.zilePline:"?"}</b><span>zile fără destui barmani</span></div></div>`;
  if(!o)h+=`<p class="ev-file">Ca să văd dacă îți ajung oamenii, scrie câți barmani ai la <button class="ev-link" type="button" data-szfirma="1">Restul → Date și backup</button>.</p>`;
  h+=`<div class="ct-card"><div class="ct-h"><b>Evenimente fără contract în aplicație</b><span>${AT?"verificat pe "+esc(C.dataScurta(AT)):"neverificat încă"}</span></div>
    <p class="ev-file">Compar Google Calendar cu contractele de aici, pe următoarele 18 luni. Nu modific nimic în calendar.</p>${msg?`<p class="ev-file sez-m" role="status">${esc(msg)}</p>`:""}
    <div class="ct-b"><button class="btn${AT?"":" primary"}" data-szcal="1"${busy?" disabled":""}>${busy?esc(busy):AT?"Verifică din nou":"Verifică în Google Calendar"}</button>${Object.keys(IGN).length?`<button class="btn" data-szign0="1">Arată din nou ce ai ascuns (${Object.keys(IGN).length})</button>`:""}</div></div>
    <div class="ld-tabs"><button class="en-day${doar?" on":""}" data-szf="1">De rezolvat</button><button class="en-day${doar?"":" on"}" data-szf="0">Toate (${S.total})</button></div>`;
  let luna="",corp="";
  S.zile.forEach(z=>{const x=ziHTML(z,!doar);if(!x)return;const k=z.d.slice(0,7);if(k!==luna){luna=k;const d=C.parseDay(z.d),t=C.MON[d.getMonth()];corp+=`<h2 class="ev-h2">${t[0].toUpperCase()+t.slice(1)} ${d.getFullYear()}</h2>`}corp+=x});
  V.innerHTML=h+(corp||`<div class="ev-ok">${S.total?"Totul e în regulă la evenimentele viitoare.":"Niciun eveniment viitor."}</div>`)}
/* rândul din Calendar */
function strip(){const b=document.getElementById("calSezon");if(!b)return;const S=calc();b.hidden=!S.total;b.classList.toggle("urg",!!(S.rau||S.zilePline));
  b.innerHTML=`<b>Sezonul</b><span>${S.rau||S.atent?`${S.rau?S.rau+" de rezolvat":""}${S.rau&&S.atent?" · ":""}${S.atent?S.atent+" cu detalii lipsă":""}`:"totul e în regulă"}${S.zilePline?` · ${pl(S.zilePline,"zi","zile")} fără destui barmani`:""}</span>`}
/* din calendar: fără antrenamente, taskuri și mementouri personale */
const PERSONAL=/^\s*(🏋|🏃|🧘|✅|💰|🔔|orchestra\b)/iu;
async function verifica(){if(busy)return;msg="";const azi=C.parseDay(C.iso(new Date())),out=[];
  /* Google dă cel mult 250 de evenimente la o cerere: dacă o perioadă e plină, o citesc în două jumătăți, ca să nu scap niciunul */
  const citeste=async(a,b)=>{const L=await window.__gcal.range(C.iso(a),C.iso(b));if(L.length<240||C.iso(a)>=C.iso(b))return L;
    const m=C.addDays(a,Math.floor((b-a)/864e5/2));return [...await citeste(a,m),...await citeste(C.addDays(m,1),b)]};
  try{for(let i=0;i<18;i++){busy=`Caut în calendar… ${Math.round(i/18*100)}%`;render();
      const a=new Date(azi.getFullYear(),azi.getMonth()+i,i?1:azi.getDate()),b=new Date(azi.getFullYear(),azi.getMonth()+i+1,0);
      (await citeste(a,b)).forEach(e=>{const s=e.start||{},d=String(s.dateTime||s.date||"");if(!d||!e.summary||PERSONAL.test(e.summary)||out.some(x=>x.id===e.id))return;
        out.push({id:e.id,n:e.summary.replace(/^[✔✓️\s]+/u,"").slice(0,90),d:d.slice(0,10),ora:s.dateTime?d.slice(11,16):"",att:(e.attachments||[]).map(f=>({id:String(f.fileId||f.fileUrl||""),t:String(f.title||"").slice(0,90)})).filter(f=>f.id)})})}
    CAL=out;AT=new Date().toISOString();busy="";const n=calc().fara;msg=n?`Am găsit ${pl(n,"eveniment","evenimente")} fără contract în aplicație.`:"Toate evenimentele din calendar au contract în aplicație.";
    await REF().set({ev:CAL,at:AT,ign:IGN})}
  catch(e){msg=busy?(e&&e.msg||"Nu am putut citi calendarul. Verifică internetul și conectarea la Google."):"Verificarea e făcută, dar nu s-a putut salva."}
  busy="";render()}
V.addEventListener("click",async ev=>{const q=s=>ev.target.closest(s);let b;
  if(b=q("[data-szf]")){doar=b.dataset.szf==="1";render();return}
  if(q("[data-szcal]")){verifica();return}
  if(q("[data-szfirma]")){window.__go("date");return}
  if(b=q("[data-szct]")){window.__ctShow(b.dataset.szct);return}
  if(b=q("[data-sznou]")){const x=calc().zile.flatMap(z=>z.ev).find(x=>x.e&&x.e.id===b.dataset.sznou);if(x)window.__ctNew({dataEv:x.e.d,oraEv:x.e.ora||"",locatie:x.e.n.toLocaleUpperCase("ro-RO"),invitati:x.inv?String(x.inv):""});return}
  if((b=q("[data-szign]"))||q("[data-szign0]")){if(b)IGN={...IGN,[b.dataset.szign]:true};else IGN={};render();
    try{await REF().set({ev:CAL,at:AT,ign:IGN})}catch(e){msg="Nu am putut salva. Verifică internetul.";render()}}
});
REF().get().then(d=>{const x=d.exists?d.data():{};CAL=Array.isArray(x.ev)?x.ev:[];IGN=x.ign||{};AT=x.at||"";render()}).catch(()=>{});
function start(){if(!started){started=true;F.fs.collection(`${F.base}/disp`).get().then(s=>{DISP=s.docs.map(d=>d.data());render()}).catch(()=>{})}render()}
document.querySelectorAll('nav.tabs button[data-view="sezon"]').forEach(b=>b.addEventListener("click",start));
document.addEventListener("cp-ct",render);document.addEventListener("cp-route",strip);
document.addEventListener("click",e=>{if(e.target.closest("#calSezon"))window.__go("sezon")});
window.__sezon={calc,verifica};
if(!V.hidden)start();
})();
