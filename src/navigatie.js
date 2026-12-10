/* ---------- Navigarea pe fluxul de lucru (dec. 2026) ----------
   În loc de 10 taburi, grupuri care urmează drumul unui client:
     Azi · Clienți (contracte, cereri, oferte) · Săptămâna (pași, stoc, echipă) · Evenimentul (fișa zilei) · Bani (încasări, raport) · Mai mult (rețetar, postări)
   Barmanii: Evenimentul · Rețetar · Disponibilitate · Mai mult (stoc, oferte). Fără cod pe săptămână: doar Disponibilitate.
   Taburile vechi rămân în pagină, ascunse: grupurile doar le apasă, așa că tot ce era legat de ele merge la fel. */
(function(){
const F=window.CPFS||{};
if(/[?&]sapt\b/.test(location.search))return;            // Săptămâna deschisă separat: fără navigare
const admin=!!F.isAdmin;
const G=admin?[
  {k:"azi",t:"Azi",v:[["azi","Azi"]]},
  {k:"clienti",t:"Clienți",v:[["contracte","Contracte și cereri"],["oferte","Oferte"]]},
  {k:"sapt",t:"Săptămâna",v:[["sapt","Pașii"],["stoc","Stoc și comandă"],["echipa","Echipa"]]},
  {k:"ev",t:"Evenimentul",v:[["evenimente","Fișa evenimentelor"]]},
  {k:"bani",t:"Bani",v:[["bani","Încasări"],["raport","Raport și barmani"]]},
  {k:"mai",t:"Mai mult",v:[["retete","Rețetar"],["postare","Postări"]]},
]:F.acces===false?[
  {k:"echipa",t:"Disponibilitate",v:[["echipa","Disponibilitate"]]},    // fără cod: doar disponibilitatea
]:[
  {k:"ev",t:"Evenimentul",v:[["evenimente","Fișa evenimentelor"]]},
  {k:"retete",t:"Rețetar",v:[["retete","Rețetar"]]},
  {k:"echipa",t:"Disponibilitate",v:[["echipa","Disponibilitate"]]},
  {k:"mai",t:"Mai mult",v:[["stoc","Stoc"],["oferte","Oferte"]]},
];
const tabs=document.querySelector("nav.tabs");if(!tabs)return;
const btn=v=>tabs.querySelector(`button[data-view="${v}"]`);
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const grpOf=v=>G.find(g=>g.v.some(x=>x[0]===v));
document.documentElement.classList.add("grp");
const nav=document.createElement("nav");nav.className="grpnav";nav.setAttribute("aria-label","Secțiuni");
nav.innerHTML=G.map(g=>`<button type="button" data-g="${g.k}">${g.t}</button>`).join("");
const sub=document.createElement("div");sub.className="subtabs";sub.hidden=true;
tabs.after(nav);nav.after(sub);
function paint(v){
  const g=grpOf(v);nav.querySelectorAll("[data-g]").forEach(b=>b.setAttribute("aria-current",g&&b.dataset.g===g.k?"page":"false"));
  if(!g||g.v.length<2){sub.hidden=true;sub.innerHTML="";return}
  sub.hidden=false;sub.innerHTML=g.v.filter(x=>btn(x[0])).map(([k,t])=>`<button type="button" data-sv="${k}"${k===v?' aria-current="page"':""}>${t}</button>`).join("");
  if(g)ls.set("cp-grp-"+g.k,v);
}
tabs.querySelectorAll("button[data-view]").forEach(b=>b.addEventListener("click",()=>{paint(b.dataset.view);if(b.dataset.view==="azi")setTimeout(aziHeading,0)}));
nav.addEventListener("click",e=>{const b=e.target.closest("[data-g]");if(!b)return;const g=G.find(x=>x.k===b.dataset.g);
  const last=ls.get("cp-grp-"+g.k),v=g.v.some(x=>x[0]===last)?last:g.v[0][0];const o=btn(v);if(o)o.click()});
sub.addEventListener("click",e=>{const b=e.target.closest("[data-sv]");if(!b)return;const o=btn(b.dataset.sv);if(o)o.click()});
window.__go=v=>{const o=btn(v);if(o){o.click();window.scrollTo({top:0})}};

/* ---------- Azi: tot ce e de făcut acum, într-o singură listă ---------- */
const V=document.getElementById("v-azi");
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function aziHeading(){const h=document.querySelector("h1");if(h)h.innerHTML=`Azi<span class="yr">${esc(new Date().toLocaleDateString("ro-RO",{weekday:"long",day:"numeric",month:"long"}))}</span>`}
/* acțiuni pe rând: „Încasat” scrie direct în contract; „Ascunde” ține minte (privat/azi, pe toate dispozitivele) */
let HID={},SRV={},LOC={},arata=false;   // LOC: ce ai ascuns/arătat pe acest dispozitiv, până confirmă serverul
const mix=()=>{HID={...SRV};Object.entries(LOC).forEach(([k,v])=>{if(v)HID[k]=v;else delete HID[k]})};
if(admin&&F.fs)F.fs.doc(`${F.base}/privat/azi`).onSnapshot(d=>{SRV=(d.exists&&d.data().h)||{};mix();renderAzi()},()=>{});
const hidden=k=>!arata&&!!HID[k];
const item=(o)=>`<div class="az-i${o.cls?" "+o.cls:""}"><div><b>${esc(o.t)}</b>${o.sub?`<small>${esc(o.sub)}</small>`:""}</div><div class="az-b">
  ${o.act?`<button class="btn primary" data-act="${o.act}" data-id="${esc(o.id)}">${esc(o.actLab)}</button>`:""}${o.go?`<button class="btn" data-go="${o.go}">${esc(o.lab||"Deschide")}</button>`:""}${o.k?`<button class="btn az-x" data-hide="${esc(o.k)}" title="Nu mai arăta">${HID[o.k]?"Arată":"Ascunde"}</button>`:""}</div></div>`;
function renderAzi(){
  if(!V||V.hidden)return;
  const C=window.CPCore;let R=null;try{R=window.__rez&&window.__rez.calc()}catch(e){}
  let T=null;try{T=window.__saptTodo&&window.__saptTodo()}catch(e){}
  const azi=C?C.iso(new Date()):"";
  let h="",n=0,ascunse=0;
  const sec=(t,L)=>{const vis=L.filter(o=>{if(o.k&&hidden(o.k)){ascunse++;return false}return true});if(vis.length){n+=vis.length;h+=`<h2 class="ev-h2">${t}</h2><div class="az-l">${vis.map(item).join("")}</div>`}};
  if(R){
    /* bani: întâi ce e întârziat, apoi avansurile pentru evenimentele apropiate */
    sec("Bani de încasat",[
      ...R.rest.map(r=>({t:"Diferența · "+r.nume,sub:(r.intarziat?"întârziată · ":"")+(r.scadenta?"scadentă "+C.dataScurta(r.scadenta):"eveniment "+C.dataScurta(r.data)),cls:r.intarziat?"az-u":"",act:"rest",id:r.id,actLab:"✓ Încasată",go:"bani",lab:"Bani",k:"rest|"+r.id})),
      ...R.avans.map(a=>({t:"Avans"+(a.suma?" "+a.suma:"")+" · "+a.nume,sub:"eveniment "+C.dataScurta(a.data)+(a.semnat?"":" · contract nesemnat"),cls:a.curand?"az-u":"",act:"avans",id:a.id,actLab:"✓ Încasat",go:"contracte",lab:"Contract",k:"avans|"+a.id}))]);
    sec("Cereri de ofertă",R.cereri.deFacut.map(c=>({t:c.nume,sub:c.eticheta,cls:c.nivel==="urgent"?"az-u":"",go:"contracte",lab:"Răspunde",k:"cerere|"+c.nume+"|"+(c.tel||"")+"|"+c.tip})));
    const ev=R.evenimente.filter(e=>!e.trecut);
    sec("Echipa",[
      ...R.echipaLipsa.filter(e=>!e.trecut).map(e=>({t:`${e.nume}: nu are echipă în fișă`,sub:C.ziSiData(e.data),cls:"az-u",go:"evenimente",lab:"Fișa",k:"echipa|"+e.nume+"|"+e.data})),
      ...R.neconfirmati.filter(x=>x.data>=azi).map(x=>({t:x.nu?`${x.nume} nu poate la ${x.ev}`:`${x.nume} n-a confirmat ${x.ev}`,sub:C.ziSiData(x.data),cls:x.nu?"az-u":"",go:"echipa",lab:"Echipa",k:"conf|"+x.nume+"|"+x.ev+"|"+x.data}))]);
    if(R.stoc&&R.stoc.lipsa&&R.stoc.lipsa.length&&ev.length)sec("Stoc",[{t:`${R.stoc.lipsa.length} ${R.stoc.lipsa.length===1?"articol nu ajunge":"articole nu ajung"} pentru evenimentele planificate`,sub:R.stoc.lipsa.slice(0,5).map(x=>x.label).join(", "),go:"stoc",lab:"Comanda",k:"stoc|"+R.sapt.de+"|"+R.stoc.lipsa.length}]);
  }
  if(T){
    /* doar evenimentele de azi încolo: cele trecute nu mai apar aici (diferența lor rămâne la Bani, până o marchezi încasată) */
    sec("Pregătirea evenimentelor",[
      ...T.evs.filter(e=>!e.dupa&&e.date>=azi).map(e=>({t:e.name,sub:(e.date?e.date.split("-").reverse().slice(0,2).join(".")+" · lipsesc: ":"lipsesc: ")+e.lipsa.slice(0,4).join(", ")+(e.lipsa.length>4?` și încă ${e.lipsa.length-4}`:""),go:"sapt",lab:"Pașii",k:"pasi|"+e.name+"|"+e.date+"|"+e.lipsa.length})),
      ...(T.evs.some(e=>!e.dupa&&e.date>=azi)&&T.week.length?[{t:"Pentru toată săptămâna",sub:T.week.join(", "),go:"sapt",lab:"Pașii",k:"sapt|"+T.title+"|"+T.week.length}]:[])]);
  }
  /* lista permanentă De făcut (pregătire și depozit, din Săptămâna): întâi ce e întârziat sau are dată apropiată */
  let SRL=[];try{SRL=window.__sarcini?window.__sarcini.list():[]}catch(e){}
  if(SRL.length){const CL={pregatire:"pregătire",depozit:"depozit",altele:""},z=d=>d.split("-").reverse().slice(0,2).join(".");
    sec("De făcut",SRL.map(x=>({t:x.t,sub:[CL[x.cat]||"",x.zi?(x.zi<azi?"întârziat · ":"")+"până "+z(x.zi):""].filter(Boolean).join(" · "),cls:x.zi&&x.zi<=azi?"az-u":"",act:"sr",id:x.id,actLab:"✓ Făcut",go:"sapt",lab:"Lista",k:"sr|"+x.id})))}
  /* backup-ul în Google Drive (copia datelor în afara Firebase): o dată pe săptămână */
  let BKS=null;try{BKS=window.__bk&&window.__bk.stare()}catch(e){}
  if(BKS&&(BKS.zile==null||BKS.zile>=7))sec("Siguranța datelor",[{t:BKS.busy?"Se face backup-ul în Google Drive…":"Backup în Google Drive",sub:BKS.zile==null?"nu ai făcut încă niciunul":`ultimul acum ${BKS.zile} zile`,cls:BKS.zile==null||BKS.zile>=14?"az-u":"",act:BKS.busy?"":"bk",id:"bk",actLab:"Fă backup acum",go:"contracte",lab:"Clienți",k:"bk|"+(BKS.at||"")}]);
  if(!R&&!T)h=`<p class="ev-file">Se încarcă…</p>`;
  else if(!n)h=`<div class="ev-ok"><b>Nimic de făcut acum.</b> Totul e la zi.</div>`+h;
  V.innerHTML=`<p class="ev-file az-top">Ce e de făcut acum. „✓ Încasat” se salvează direct în contract; „Ascunde” scoate rândul de aici, pe toate dispozitivele.</p>`+h+
    (ascunse||arata?`<p class="ev-file az-f"><button class="btn" data-arata="1">${arata?"Ascunde din nou rândurile ascunse":`Arată și rândurile ascunse (${ascunse})`}</button></p>`:"");
}
async function aziAct(b){
  const id=b.dataset.id,k=b.dataset.act;b.disabled=true;
  if(k==="bk"){try{window.__bk.run()}catch(e){}setTimeout(renderAzi,200);return}
  if(k==="sr"){try{window.__sarcini.done(id);if(typeof toast==="function")toast("Bifat ca făcut.")}catch(e){}setTimeout(renderAzi,200);return}
  try{await F.fs.doc(`${F.base}/contracte/${id}`).set(k==="avans"?{avansPlatit:true}:{restPlatit:true},{merge:true});
    if(typeof toast==="function")toast(k==="avans"?"Avansul e marcat încasat.":"Diferența e marcată încasată.")}
  catch(e){b.disabled=false;if(typeof toast==="function")toast("Nu am putut salva. Verifică internetul.")}
  setTimeout(renderAzi,400);
}
async function aziHide(k){
  const on=!HID[k];LOC[k]=on?new Date().toISOString():null;mix();renderAzi();
  try{const FV=firebase.firestore.FieldValue;await F.fs.doc(`${F.base}/privat/azi`).set({h:{[k]:on?HID[k]:(FV?FV.delete():null)}},{merge:true})}catch(e){}
}
if(V){V.addEventListener("click",e=>{const a=e.target.closest("[data-act]");if(a){aziAct(a);return}const x=e.target.closest("[data-hide]");if(x){aziHide(x.dataset.hide);return}
    if(e.target.closest("[data-arata]")){arata=!arata;renderAzi();return}const b=e.target.closest("[data-go]");if(b)window.__go(b.dataset.go)});
  const o=btn("azi");if(o)o.addEventListener("click",()=>{renderAzi();setTimeout(renderAzi,1500)});
  document.addEventListener("cp-sarcini",()=>renderAzi());
  document.addEventListener("cp-bk",()=>renderAzi());
  setInterval(renderAzi,30e3);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")renderAzi()})}

/* la pornire: administratorul începe cu „Azi”; ceilalți rămân unde erau */
const cur=(document.querySelector('nav.tabs button[aria-selected="true"]')||{}).dataset||{};
if(admin&&btn("azi")){btn("azi").click();setTimeout(renderAzi,2500)}
else{const g=grpOf(cur.view);if(g)paint(cur.view);else{const o=btn(G[0].v[0][0]);if(o)o.click()}}
window.__aziRender=renderAzi;
})();
