/* ---------- Navigarea (dec. 2026) ----------
   Regula: totul stă pe o dată. Calendar = restanțele, evenimentele pe zile și De făcut; un eveniment deschis = dosarul lui, pe etape.
     Calendar · Cereri (cereri, contracte, oferte) · Marfă · Bani · Restul (echipa, rețetar, postări, feedback, date)
   Barmanii: Evenimentul · Rețetar · Disponibilitate · Mai mult (stoc, oferte). Fără cod pe săptămână: doar Disponibilitate.
   26 dec. 2026: administratorul pornește de pe Acasă (acasa.js: căutare, toate funcțiile, bara de jos); rândul de taburi de sus îi e ascuns.
   Taburile vechi rămân în pagină, ascunse. Un „loc” = un tab vechi + partea lui deschisă (ruta); loc() îl află, ACT îl deschide. */
(function(){
const F=window.CPFS||{};
if(/[?&]sapt\b/.test(location.search))return;            // pașii deschiși separat: fără navigare
const admin=!!F.isAdmin;
const G=admin?[
  {k:"cal",t:"Calendar",v:[["cal","Calendar"]]},
  {k:"cereri",t:"Cereri",v:[["contracte","Cereri și contracte"],["oferte","Oferte"],["recomandari","Recomandări"]]},
  {k:"marfa",t:"Marfă",v:[["marfa","Marfă"]]},
  {k:"bani",t:"Bani",v:[["bani","Încasări"],["raport","Raport și barmani"]]},
  {k:"rest",t:"Restul",v:[["echipa","Echipa"],["retete","Rețetar"],["postare","Postări"],["feedback","Feedback"],["date","Date și backup"]]},
  ...(window.__cadouTab?[window.__cadouTab]:[]),   // „După program” (src/cadou.js)
]:F.acces===false?[
  {k:"echipa",t:"Disponibilitate",v:[["echipa","Disponibilitate"]]},    // fără cod: doar disponibilitatea
]:[
  {k:"ev",t:"Evenimentul",v:[["evenimente","Fișa evenimentelor"]]},
  {k:"retete",t:"Rețetar",v:[["retete","Rețetar"]]},
  {k:"echipa",t:"Disponibilitate",v:[["echipa","Disponibilitate"]]},
  {k:"mai",t:"Mai mult",v:[["stoc","Stoc"],["oferte","Oferte"]]},
];
/* Marfă: drumul mărfii, în ordine; bifa fiecărei părți stă chiar pe ecranul ei */
const MARFA=[["total","Total"],["stoc","Stoc și comandă","comanda"],["sapt","Metro","metro"],["prep","Premixuri","premix"],["consum","Consum"]];
const tabs=document.querySelector("nav.tabs");if(!tabs)return;
const btn=v=>tabs.querySelector(`button[data-view="${v}"]`);
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const grpOf=l=>l==="sezon"?G[0]:G.find(g=>g.v.some(x=>x[0]===l));   // Sezonul se deschide din Calendar și ține de el
const apasa=v=>{const o=btn(v);if(o)o.click()};
const E=()=>window.__ev;
/* unde suntem acum: [locul, partea din Marfă] */
function loc(){if(window.__acasa&&window.__acasa.on())return ["acasa"];const v=((tabs.querySelector('button[aria-selected="true"]')||{}).dataset||{}).view||"";
  if(!admin)return [v];
  if(v==="evenimente"){const r=E()?E().ruta():"ziua";return r==="ev"?["cal","ev"]:["total","consum","prep"].includes(r)?["marfa",r]:r==="preturi"?["marfa","consum"]:["cal"]}
  if(v==="stoc"||v==="sapt")return ["marfa",v];
  if(v==="contracte"&&window.__ctMode&&window.__ctMode()==="firma")return ["date"];
  if(v==="echipa"&&window.__dispMode&&window.__dispMode()==="fb")return ["feedback"];
  return [v]}
function marfa(p){ls.set("cp-marfa",p);if(p==="stoc"||p==="sapt")apasa(p);else{apasa("evenimente");E().go(p)}}
let INAP=null;   // evenimentul din care s-a deschis contractul
const ACT={
  cal(){apasa("evenimente");E().go(E().ciorna()?"nou":"ziua")},   // o fișă începută și nesalvată te așteaptă aici
  ev(id,m){apasa("evenimente");E().go(id||E().apropiat()||"ziua",m)},
  marfa(x){if(x==="preturi"||MARFA.some(y=>y[0]===x)){x==="preturi"?(apasa("evenimente"),E().go(x)):marfa(x);return}const p=ls.get("cp-marfa");marfa(MARFA.some(x=>x[0]===p)?p:"total")},
  contracte(){window.__ctData(false)},date(){window.__ctData(true)},
  echipa(){admin?window.__dispFb(false):apasa("echipa")},feedback(){window.__dispFb(true)}};
/* l = locul; „ev:e2:pasi” = evenimentul e2, la Pașii */
ACT.evenimente=ACT.azi=ACT.evl=ACT.cal;   // numele vechi, din legături mai vechi
function mergi(l){INAP=null;const [k,id,m]=String(l).split(":");if(admin&&ACT[k])ACT[k](id,m);else apasa(k);paint()}
document.documentElement.classList.add("grp");
const nav=document.createElement("nav");nav.className="grpnav";nav.setAttribute("aria-label","Secțiuni");
nav.innerHTML=G.map(g=>`<button type="button" data-g="${g.k}">${g.t}</button>`).join("");
const sub=document.createElement("div");sub.className="subtabs";sub.hidden=true;
tabs.after(nav);nav.after(sub);
/* a doua linie, doar în Marfă + bifa părții deschise */
const mf=document.createElement("div");mf.className="marfa-n";mf.hidden=true;mf.innerHTML=`<div class="ev-seg marfa-s" role="tablist"></div><div id="marfaPas" class="sp-host"></div>`;
const main=document.querySelector("main");if(main)main.prepend(mf);
/* drumul înapoi: din dosar la Calendar, din contract la dosarul din care l-ai deschis */
const ina=document.createElement("button");ina.type="button";ina.className="ev-link nav-ina";ina.hidden=true;if(main)main.prepend(ina);
ina.addEventListener("click",()=>{const x=INAP;window.__go(x&&loc()[0]==="contracte"?`ev:${x.id}:pasi`:"cal")});
window.__inapoi=(id,nume)=>{INAP={id,nume};paint()};
/* în Calendar: restanțele deasupra listei; De făcut și chatul (le desenează sapt.js) sub evenimentele apropiate, înainte de Mai târziu */
const VE=document.getElementById("v-evenimente"),calSus=document.createElement("div"),calJos=document.createElement("div");
if(admin&&VE){calSus.innerHTML=`<details class="cal-l cal-rest" id="calRest"><summary></summary><div id="aziL"></div></details><button type="button" class="cal-l sez-b" id="calSezon"></button>`;
  calJos.innerHTML=`<div id="aziSr" class="sp-host"></div><div id="aziChat" class="sp-host"></div>`;VE.prepend(calSus);document.getElementById("evTarziu").before(calJos);
  /* sus rămân cele două butoane folosite mereu; restul, pliate */
  const B=VE.querySelector(".ev-btns"),d=document.createElement("details");d.className="cal-alte";d.innerHTML=`<summary>Alte acțiuni</summary><div></div>`;
  ["evUpload","evNec","evArh"].forEach(i=>{const x=document.getElementById(i);if(x)d.lastChild.append(x)});
  const q=document.createElement("button");q.type="button";q.className="btn";q.dataset.qrall="1";q.textContent="🔳 QR-urile pentru bar (PDF)";d.lastChild.append(q);if(B)B.append(d)}
const inCal=()=>{const l=loc();return l[0]==="cal"&&!l[1]&&!!E()&&E().ruta()==="ziua"};
function paintMarfa(p){mf.hidden=!p;if(!p)return;
  mf.firstChild.innerHTML=MARFA.map(([k,t,w])=>`<button role="tab" type="button" data-mf="${k}" aria-selected="${k===p}">${t}${w&&window.__pasi&&window.__pasi.gata(w)?" ✓":""}</button>`).join("");
  const c=mf.querySelector('[aria-selected="true"]');if(c)mf.firstChild.scrollLeft=c.offsetLeft-mf.firstChild.clientWidth/2+c.clientWidth/2}
let ultim="",ultW=null;
function paint(){
  const [l,p]=loc(),g=grpOf(l);nav.querySelectorAll("[data-g]").forEach(b=>b.setAttribute("aria-current",g&&b.dataset.g===g.k?"page":"false"));
  const cu=nav.querySelector('[aria-current="page"]');if(cu&&ultim!==l)nav.scrollLeft=cu.offsetLeft-nav.clientWidth/2+cu.clientWidth/2;
  if(admin){const on=inCal();calSus.hidden=calJos.hidden=!on;
    const ev=l==="cal"&&p==="ev"&&!E().ciorna(),ct=l==="contracte"&&INAP;ina.hidden=!ev&&!ct&&l!=="sezon";ina.textContent=ct?"‹ "+INAP.nume:"‹ Calendar";
    paintMarfa(l==="marfa"?p:"");const w=(MARFA.find(x=>x[0]===p)||[])[2]||"";if(l==="marfa"&&ultW!==w&&window.__pasi){ultW=w;window.__pasi.marfa(w)}}
  ultim=l;
  document.dispatchEvent(new Event("cp-loc"));
  if(!g||g.v.length<2||g.k==="rest"){   // „Restul”: ecranele lui n-au legătură între ele, se deschid de pe Acasă
    if(g)ls.set("cp-grp-"+g.k,l);sub.hidden=true;sub.innerHTML="";return}
  sub.hidden=false;sub.innerHTML=g.v.map(([k,t])=>`<button type="button" data-sv="${k}"${k===l?' aria-current="page"':""}>${t}</button>`).join("");
  ls.set("cp-grp-"+g.k,l);
}
tabs.querySelectorAll("button[data-view]").forEach(b=>b.addEventListener("click",()=>{paint();if(b.dataset.view==="evenimente"){renderAzi();setTimeout(renderAzi,1500)}}));
["cp-route","cp-ct-mod","cp-disp-render","cp-marfa","cp-acasa"].forEach(n=>document.addEventListener(n,()=>{paint();if(n==="cp-route"||n==="cp-acasa")renderAzi();if(n!=="cp-route"&&window.__evTitlu)window.__evTitlu()}));
nav.addEventListener("click",e=>{const b=e.target.closest("[data-g]");if(!b)return;const g=G.find(x=>x.k===b.dataset.g);
  const last=ls.get("cp-grp-"+g.k);mergi(g.v.some(x=>x[0]===last)?last:g.v[0][0]);window.scrollTo({top:0})});
sub.addEventListener("click",e=>{const b=e.target.closest("[data-sv]");if(b)mergi(b.dataset.sv)});
mf.addEventListener("click",e=>{const b=e.target.closest("[data-mf]");if(b){marfa(b.dataset.mf);paint()}});
window.__go=l=>{mergi(l);window.scrollTo({top:0})};

/* ---------- Restanțele: ce te așteaptă și nu se vede deja pe rândul unui eveniment ---------- */
const V=admin?document.getElementById("aziL"):null;
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/* acțiuni pe rând: „Încasat” scrie direct în contract; „Ascunde” ține minte (privat/azi, pe toate dispozitivele) */
let HID={},SRV={},LOC={},arata=false;   // LOC: ce ai ascuns/arătat pe acest dispozitiv, până confirmă serverul
const mix=()=>{HID={...SRV};Object.entries(LOC).forEach(([k,v])=>{if(v)HID[k]=v;else delete HID[k]})};
if(admin&&F.fs)F.fs.doc(`${F.base}/privat/azi`).onSnapshot(d=>{SRV=(d.exists&&d.data().h)||{};mix();renderAzi()},()=>{});
const hidden=k=>!arata&&!!HID[k];
const item=(o)=>`<div class="az-i${o.cls?" "+o.cls:""}"><div><b>${esc(o.t)}</b>${o.sub?`<small>${esc(o.sub)}</small>`:""}</div><div class="az-b">
  ${o.act?`<button class="btn primary" data-act="${o.act}" data-id="${esc(o.id)}">${esc(o.actLab)}</button>`:""}${o.wa?`<a class="btn" href="${esc(o.wa)}" target="_blank" rel="noopener">WhatsApp</a>`:""}${o.go?`<button class="btn" data-go="${esc(o.go)}">${esc(o.lab||"Deschide")}</button>`:""}${o.k?`<button class="btn az-x" data-hide="${esc(o.k)}" title="Nu mai arăta">${HID[o.k]?"Arată":"Ascunde"}</button>`:""}</div></div>`;
function renderAzi(){
  if(!V||!inCal()&&loc()[0]!=="acasa")return;
  const C=window.CPCore;let R=null;try{R=window.__rez&&window.__rez.calc()}catch(e){}
  let T=null;try{T=window.__saptTodo&&window.__saptTodo()}catch(e){}
  const azi=C?C.iso(new Date()):"",wa=t=>t&&C?"https://wa.me/"+C.telWa(t):"";
  let h="",n=0,ascunse=0,urg=false;const rez=[],SC={"Bani de încasat":"de încasat","Cereri de ofertă":"cereri","Echipa":"nu pot veni","Marfă":"la marfă","Siguranța datelor":"backup"};
  const sec=(t,L)=>{const vis=L.filter(o=>{if(o.k&&hidden(o.k)){ascunse++;return false}return true});if(vis.length){n+=vis.length;urg=urg||vis.some(o=>o.cls);rez.push(vis.length+" "+(SC[t]||t.toLowerCase()));h+=`<h2 class="ev-h2">${t}</h2><div class="az-l">${vis.map(item).join("")}</div>`}};
  if(R){
    /* bani: întâi ce e întârziat, apoi avansurile pentru evenimentele apropiate */
    sec("Bani de încasat",[
      ...R.rest.map(r=>({t:"Diferența · "+r.nume,sub:(r.intarziat?"întârziată · ":"")+(r.scadenta?"scadentă "+C.dataScurta(r.scadenta):"eveniment "+C.dataScurta(r.data)),cls:r.intarziat?"az-u":"",act:"rest",id:r.id,actLab:"✓ Încasată",wa:wa(r.tel),k:"rest|"+r.id})),
      ...R.avans.map(a=>({t:"Avans"+(a.suma?" "+a.suma:"")+" · "+a.nume,sub:"eveniment "+C.dataScurta(a.data)+(a.semnat?"":" · contract nesemnat"),cls:a.curand?"az-u":"",act:"avans",id:a.id,actLab:"✓ Încasat",wa:wa(a.tel),go:"contract:"+a.id,lab:"Contract",k:"avans|"+a.id}))]);
    sec("Cereri de ofertă",R.cereri.deFacut.map(c=>({t:c.nume,sub:c.eticheta,cls:c.nivel==="urgent"?"az-u":"",go:"contracte",lab:"Răspunde",k:"cerere|"+c.nume+"|"+(c.tel||"")+"|"+c.tip})));
    /* cine lipsește din echipă se vede pe rândul evenimentului; aici doar cine a răspuns că nu poate (cine n-a confirmat încă nu mai apare: cerut de Paul, 16 dec. 2026) */
    sec("Echipa",R.neconfirmati.filter(x=>x.nu&&x.data>=azi).map(x=>({t:`${x.nume} nu poate la ${x.ev}`,sub:C.ziSiData(x.data),cls:"az-u",go:"echipa",lab:"Echipa",k:"conf|"+x.nume+"|"+x.ev+"|"+x.data})));
  }
  if(T&&T.evs.some(e=>e.date>=azi)){
    const MF={comanda:"stoc",metro:"sapt",premix:"prep"},lp=R&&R.stoc&&R.stoc.lipsa||[];
    sec("Marfă",T.week.map(s=>s.k==="comanda"&&lp.length?{t:`${lp.length} ${lp.length===1?"articol nu ajunge":"articole nu ajung"} pentru evenimentele planificate`,sub:lp.slice(0,5).map(x=>x.label).join(", "),go:"mf:stoc",lab:"Comanda",k:"stoc|"+R.sapt.de+"|"+lp.length}
      :{t:s.t,go:"mf:"+MF[s.k],lab:"Deschide",k:"w|"+T.title+"|"+s.k}));
  }
  /* backup-ul în Google Drive (copia datelor în afara Firebase): o dată pe săptămână */
  let BKS=null;try{BKS=window.__bk&&window.__bk.stare()}catch(e){}
  if(BKS&&(BKS.zile==null||BKS.zile>=7))sec("Siguranța datelor",[{t:BKS.busy?"Se face backup-ul în Google Drive…":"Backup în Google Drive",sub:BKS.zile==null?"nu ai făcut încă niciunul":`ultimul acum ${BKS.zile} zile`,cls:BKS.zile==null||BKS.zile>=14?"az-u":"",act:BKS.busy?"":"bk",id:"bk",actLab:"Fă backup acum",k:"bk|"+(BKS.at||"")}]);
  if(!R&&!T)h=`<p class="ev-file">Se încarcă…</p>`;
  const box=document.getElementById("calRest");box.classList.toggle("urg",urg);
  box.firstElementChild.innerHTML=!R&&!T?`<b>Se încarcă…</b>`:n?`<b>${n} ${n===1?"restanță":"restanțe"}</b><span>${esc(rez.join(" · "))}</span>`:`<b>Nicio restanță</b><span>totul e la zi</span>`;
  document.dispatchEvent(new Event("cp-restante"));
  V.innerHTML=`<p class="ev-file az-top">Ce te așteaptă acum. Ce lipsește la un eveniment se vede pe rândul lui. „Ascunde” scoate rândul de aici, pe toate dispozitivele.</p>`+h+
    (ascunse||arata?`<p class="ev-file az-f"><button class="btn" data-arata="1">${arata?"Ascunde din nou rândurile ascunse":`Arată și rândurile ascunse (${ascunse})`}</button></p>`:"");
}
async function aziAct(b){
  const id=b.dataset.id,k=b.dataset.act;b.disabled=true;
  if(k==="bk"){try{window.__bk.run()}catch(e){}setTimeout(renderAzi,200);return}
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
    if(e.target.closest("[data-arata]")){arata=!arata;renderAzi();return}const b=e.target.closest("[data-go]");if(!b)return;const g=b.dataset.go;if(g.startsWith("contract:"))window.__ctShow(g.slice(9));else if(g.startsWith("mf:")){marfa(g.slice(3));paint();window.scrollTo({top:0})}else window.__go(g)});
  document.addEventListener("cp-sarcini",()=>renderAzi());
  document.addEventListener("cp-bk",()=>renderAzi());
  setInterval(renderAzi,30e3);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")renderAzi()})}

/* la pornire: administratorul începe cu Calendarul; ceilalți rămân unde erau */
if(admin){mergi("cal");setTimeout(renderAzi,2500)}
else if(grpOf(loc()[0]))paint();else mergi(G[0].v[0][0]);
window.__aziRender=renderAzi;
})();
