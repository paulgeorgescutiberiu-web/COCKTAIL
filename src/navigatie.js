/* ---------- Navigarea (dec. 2026) ----------
   Regula: dacă ai avea un singur eveniment în săptămână, ai mai avea nevoie de ecranul ăsta? Da → Evenimentul. Nu → Săptămâna.
     Azi (ce fac acum) · Clienți (cine vine) · Săptămâna (ce e comun: evenimente, marfă, echipă) · Evenimentul (ce e doar al lui) · Bani · Mai mult
   Barmanii: Evenimentul · Rețetar · Disponibilitate · Mai mult (stoc, oferte). Fără cod pe săptămână: doar Disponibilitate.
   Taburile vechi rămân în pagină, ascunse. Un „loc” = un tab vechi + partea lui deschisă (ruta); loc() îl află, ACT îl deschide. */
(function(){
const F=window.CPFS||{};
if(/[?&]sapt\b/.test(location.search))return;            // pașii deschiși separat: fără navigare
const admin=!!F.isAdmin;
const G=admin?[
  {k:"azi",t:"Azi",v:[["azi","Azi"]]},
  {k:"clienti",t:"Clienți",v:[["contracte","Contracte și cereri"],["oferte","Oferte"]]},
  {k:"sapt",t:"Săptămâna",v:[["evl","Evenimente"],["marfa","Marfă"],["echipa","Echipa"]]},
  {k:"ev",t:"Evenimentul",v:[["ev","Evenimentul"]]},
  {k:"bani",t:"Bani",v:[["bani","Încasări"],["raport","Raport și barmani"]]},
  {k:"mai",t:"Mai mult",v:[["retete","Rețetar"],["postare","Postări"],["feedback","Feedback"],["date","Date și backup"]]},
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
const grpOf=l=>G.find(g=>g.v.some(x=>x[0]===l));
const apasa=v=>{const o=btn(v);if(o)o.click()};
const E=()=>window.__ev;
/* unde suntem acum: [locul, partea din Marfă] */
function loc(){const v=((tabs.querySelector('button[aria-selected="true"]')||{}).dataset||{}).view||"";
  if(!admin)return [v];
  if(v==="evenimente"){const r=E()?E().ruta():"ziua";return r==="ev"?["ev"]:["total","consum","prep"].includes(r)?["marfa",r]:r==="preturi"?["marfa","consum"]:["evl"]}
  if(v==="stoc"||v==="sapt")return ["marfa",v];
  if(v==="contracte"&&window.__ctMode&&window.__ctMode()==="firma")return ["date"];
  if(v==="echipa"&&window.__dispMode&&window.__dispMode()==="fb")return ["feedback"];
  return [v]}
function marfa(p){ls.set("cp-marfa",p);if(p==="stoc"||p==="sapt")apasa(p);else{apasa("evenimente");E().go(p)}}
const ACT={
  evl(){apasa("evenimente");E().go(E().ciorna()==="evl"?"nou":"ziua")},
  ev(id,m){apasa("evenimente");if(!id&&E().ciorna()==="ev"){E().go("nou");return}E().go(id||E().deschis()||E().apropiat()||"ziua",m)},
  marfa(){const p=ls.get("cp-marfa");marfa(MARFA.some(x=>x[0]===p)?p:"total")},
  contracte(){window.__ctData(false)},date(){window.__ctData(true)},
  echipa(){admin?window.__dispFb(false):apasa("echipa")},feedback(){window.__dispFb(true)}};
/* l = locul; „ev:e2:pasi” = evenimentul e2, la Pașii */
function mergi(l){const [k,id,m]=String(l).split(":");if(admin&&ACT[k])ACT[k](id,m);else apasa(k);paint()}
document.documentElement.classList.add("grp");
const nav=document.createElement("nav");nav.className="grpnav";nav.setAttribute("aria-label","Secțiuni");
nav.innerHTML=G.map(g=>`<button type="button" data-g="${g.k}">${g.t}</button>`).join("");
const sub=document.createElement("div");sub.className="subtabs";sub.hidden=true;
tabs.after(nav);nav.after(sub);
/* a doua linie, doar în Marfă + bifa părții deschise */
const mf=document.createElement("div");mf.className="marfa-n";mf.hidden=true;mf.innerHTML=`<div class="ev-seg marfa-s" role="tablist"></div><div id="marfaPas" class="sp-host"></div>`;
const main=document.querySelector("main");if(main)main.prepend(mf);
function paintMarfa(p){mf.hidden=!p;if(!p)return;
  mf.firstChild.innerHTML=MARFA.map(([k,t,w])=>`<button role="tab" type="button" data-mf="${k}" aria-selected="${k===p}">${t}${w&&window.__pasi&&window.__pasi.gata(w)?" ✓":""}</button>`).join("");
  const c=mf.querySelector('[aria-selected="true"]');if(c)mf.firstChild.scrollLeft=c.offsetLeft-mf.firstChild.clientWidth/2+c.clientWidth/2}
let ultim="",ultW=null;
function paint(){
  const [l,p]=loc(),g=grpOf(l);nav.querySelectorAll("[data-g]").forEach(b=>b.setAttribute("aria-current",g&&b.dataset.g===g.k?"page":"false"));
  const cu=nav.querySelector('[aria-current="page"]');if(cu&&ultim!==l)nav.scrollLeft=cu.offsetLeft-nav.clientWidth/2+cu.clientWidth/2;
  if(admin){paintMarfa(l==="marfa"?p:"");const w=(MARFA.find(x=>x[0]===p)||[])[2]||"";if(l==="marfa"&&ultW!==w&&window.__pasi){ultW=w;window.__pasi.marfa(w)}}
  ultim=l;
  if(!g||g.v.length<2){sub.hidden=true;sub.innerHTML="";return}
  sub.hidden=false;sub.innerHTML=g.v.map(([k,t])=>`<button type="button" data-sv="${k}"${k===l?' aria-current="page"':""}>${t}</button>`).join("");
  ls.set("cp-grp-"+g.k,l);
}
tabs.querySelectorAll("button[data-view]").forEach(b=>b.addEventListener("click",()=>{paint();if(b.dataset.view==="azi")setTimeout(aziHeading,0)}));
["cp-route","cp-ct-mod","cp-disp-render","cp-marfa"].forEach(n=>document.addEventListener(n,()=>{paint();if(n!=="cp-route"&&window.__evTitlu&&loc()[0]!=="azi")window.__evTitlu()}));
nav.addEventListener("click",e=>{const b=e.target.closest("[data-g]");if(!b)return;const g=G.find(x=>x.k===b.dataset.g);
  const last=ls.get("cp-grp-"+g.k);mergi(g.v.some(x=>x[0]===last)?last:g.v[0][0]);window.scrollTo({top:0})});
sub.addEventListener("click",e=>{const b=e.target.closest("[data-sv]");if(b)mergi(b.dataset.sv)});
mf.addEventListener("click",e=>{const b=e.target.closest("[data-mf]");if(b){marfa(b.dataset.mf);paint()}});
window.__go=l=>{mergi(l);window.scrollTo({top:0})};

/* ---------- Azi: tot ce e de făcut acum, într-o singură listă ---------- */
const V0=document.getElementById("v-azi");
/* Azi = restanțele, apoi lista De făcut și chatul (le desenează sapt.js în locurile lor) */
if(V0&&admin)V0.innerHTML=`<div id="aziL"></div><div id="aziChat" class="sp-host"></div><div id="aziSr" class="sp-host"></div>`;
const V=V0&&admin?V0.firstChild:null;
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function aziHeading(){const h=document.querySelector("h1");if(h)h.innerHTML=`Azi<span class="yr">${esc(new Date().toLocaleDateString("ro-RO",{weekday:"long",day:"numeric",month:"long"}))}</span>`}
/* acțiuni pe rând: „Încasat” scrie direct în contract; „Ascunde” ține minte (privat/azi, pe toate dispozitivele) */
let HID={},SRV={},LOC={},arata=false;   // LOC: ce ai ascuns/arătat pe acest dispozitiv, până confirmă serverul
const mix=()=>{HID={...SRV};Object.entries(LOC).forEach(([k,v])=>{if(v)HID[k]=v;else delete HID[k]})};
if(admin&&F.fs)F.fs.doc(`${F.base}/privat/azi`).onSnapshot(d=>{SRV=(d.exists&&d.data().h)||{};mix();renderAzi()},()=>{});
const hidden=k=>!arata&&!!HID[k];
const item=(o)=>`<div class="az-i${o.cls?" "+o.cls:""}"><div><b>${esc(o.t)}</b>${o.sub?`<small>${esc(o.sub)}</small>`:""}</div><div class="az-b">
  ${o.act?`<button class="btn primary" data-act="${o.act}" data-id="${esc(o.id)}">${esc(o.actLab)}</button>`:""}${o.wa?`<a class="btn" href="${esc(o.wa)}" target="_blank" rel="noopener">WhatsApp</a>`:""}${o.go?`<button class="btn" data-go="${esc(o.go)}">${esc(o.lab||"Deschide")}</button>`:""}${o.k?`<button class="btn az-x" data-hide="${esc(o.k)}" title="Nu mai arăta">${HID[o.k]?"Arată":"Ascunde"}</button>`:""}</div></div>`;
function renderAzi(){
  if(!V||V0.hidden)return;
  const C=window.CPCore;let R=null;try{R=window.__rez&&window.__rez.calc()}catch(e){}
  let T=null;try{T=window.__saptTodo&&window.__saptTodo()}catch(e){}
  const azi=C?C.iso(new Date()):"",wa=t=>t&&C?"https://wa.me/"+C.telWa(t):"";
  /* evenimentul din fișă care corespunde unui nume și unei zile din rezumat */
  const cuv=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>2);
  const gas=(nume,data)=>{const L=((T&&T.evs)||[]).filter(e=>e.date===data),W=cuv(nume);return L.find(e=>cuv(e.name+" "+e.loc).some(w=>W.includes(w)))||(L.length===1?L[0]:null)};
  const are=new Set();   // ce are deja rând al lui (nu se mai repetă la „Pregătirea evenimentelor”)
  let h="",n=0,ascunse=0;
  const sec=(t,L)=>{const vis=L.filter(o=>{if(o.k&&hidden(o.k)){ascunse++;return false}return true});if(vis.length){n+=vis.length;h+=`<h2 class="ev-h2">${t}</h2><div class="az-l">${vis.map(item).join("")}</div>`}};
  if(R){
    /* bani: întâi ce e întârziat, apoi avansurile pentru evenimentele apropiate */
    sec("Bani de încasat",[
      ...R.rest.map(r=>({t:"Diferența · "+r.nume,sub:(r.intarziat?"întârziată · ":"")+(r.scadenta?"scadentă "+C.dataScurta(r.scadenta):"eveniment "+C.dataScurta(r.data)),cls:r.intarziat?"az-u":"",act:"rest",id:r.id,actLab:"✓ Încasată",wa:wa(r.tel),k:"rest|"+r.id})),
      ...R.avans.map(a=>(are.add(a.id+":avans"),a.semnat||are.add(a.id+":contract"),{t:"Avans"+(a.suma?" "+a.suma:"")+" · "+a.nume,sub:"eveniment "+C.dataScurta(a.data)+(a.semnat?"":" · contract nesemnat"),cls:a.curand?"az-u":"",act:"avans",id:a.id,actLab:"✓ Încasat",wa:wa(a.tel),go:"contract:"+a.id,lab:"Contract",k:"avans|"+a.id}))]);
    sec("Cereri de ofertă",R.cereri.deFacut.map(c=>({t:c.nume,sub:c.eticheta,cls:c.nivel==="urgent"?"az-u":"",go:"contracte",lab:"Răspunde",k:"cerere|"+c.nume+"|"+(c.tel||"")+"|"+c.tip})));
    const ev=R.evenimente.filter(e=>!e.trecut);
    sec("Echipa",[
      ...R.echipaLipsa.filter(e=>!e.trecut).map(e=>{const x=e.inFisa?gas(e.nume,e.data):null;if(x)are.add(x.id+":echipa");
        return {t:e.inFisa?`${e.nume}: nu are echipă`:`${e.nume}: nu e în fișa săptămânii`,sub:C.ziSiData(e.data),cls:"az-u",go:x?`ev:${x.id}:fisa`:"evl",lab:x?"Fișa":"Evenimente",k:"echipa|"+e.nume+"|"+e.data}}),
      ...R.neconfirmati.filter(x=>x.data>=azi).map(x=>({t:x.nu?`${x.nume} nu poate la ${x.ev}`:`${x.nume} n-a confirmat ${x.ev}`,sub:C.ziSiData(x.data),cls:x.nu?"az-u":"",go:"echipa",lab:"Echipa",k:"conf|"+x.nume+"|"+x.ev+"|"+x.data}))]);
    if(R.stoc&&R.stoc.lipsa&&R.stoc.lipsa.length&&ev.length&&!(T&&!T.week.some(s=>s.k==="comanda"))){are.add("w:comanda");sec("Stoc",[{t:`${R.stoc.lipsa.length} ${R.stoc.lipsa.length===1?"articol nu ajunge":"articole nu ajung"} pentru evenimentele planificate`,sub:R.stoc.lipsa.slice(0,5).map(x=>x.label).join(", "),go:"stoc",lab:"Comanda",k:"stoc|"+R.sapt.de+"|"+R.stoc.lipsa.length}])}
  }
  if(T){
    /* doar evenimentele de azi încolo și doar ce nu are deja rând mai sus: cele trecute rămân la Bani, până marchezi diferența */
    const evs=T.evs.filter(e=>e.date>=azi).map(e=>({...e,lipsa:e.lipsa.filter(s=>!are.has(e.id+":"+s.k)&&!(e.ct&&are.has(e.ct+":"+s.k)))})).filter(e=>e.lipsa.length);
    const MF={comanda:"stoc",metro:"sapt",premix:"prep"};
    sec("Pregătirea evenimentelor",evs.map(e=>({t:e.name,sub:(e.date?e.date.split("-").reverse().slice(0,2).join(".")+" · lipsesc: ":"lipsesc: ")+e.lipsa.slice(0,4).map(s=>s.t).join(", ")+(e.lipsa.length>4?` și încă ${e.lipsa.length-4}`:""),go:`ev:${e.id}:pasi`,lab:"Pașii",k:"pasi|"+e.name+"|"+e.date+"|"+e.lipsa.length})));
    if(T.evs.some(e=>e.date>=azi))sec("Marfa săptămânii",T.week.filter(s=>!are.has("w:"+s.k)).map(s=>({t:s.t,go:"mf:"+MF[s.k],lab:"Deschide",k:"w|"+T.title+"|"+s.k})));
  }
  /* backup-ul în Google Drive (copia datelor în afara Firebase): o dată pe săptămână */
  let BKS=null;try{BKS=window.__bk&&window.__bk.stare()}catch(e){}
  if(BKS&&(BKS.zile==null||BKS.zile>=7))sec("Siguranța datelor",[{t:BKS.busy?"Se face backup-ul în Google Drive…":"Backup în Google Drive",sub:BKS.zile==null?"nu ai făcut încă niciunul":`ultimul acum ${BKS.zile} zile`,cls:BKS.zile==null||BKS.zile>=14?"az-u":"",act:BKS.busy?"":"bk",id:"bk",actLab:"Fă backup acum",k:"bk|"+(BKS.at||"")}]);
  if(!R&&!T)h=`<p class="ev-file">Se încarcă…</p>`;
  else if(!n)h=`<div class="ev-ok"><b>Nicio restanță.</b> Totul e la zi.</div>`+h;
  if(R&&R.viitoare.length)h+=`<p class="ev-file">Săptămâna viitoare: ${R.viitoare.map(v=>esc(v.nume)+" "+esc(C.dataScurta(v.data))).join(", ")}.</p>`;
  V.innerHTML=`<p class="ev-file az-top">Ce te așteaptă acum, fiecare lucru o singură dată. „Ascunde” scoate rândul de aici, pe toate dispozitivele.</p>`+h+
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
  const o=btn("azi");if(o)o.addEventListener("click",()=>{renderAzi();setTimeout(renderAzi,1500)});
  document.addEventListener("cp-sarcini",()=>renderAzi());
  document.addEventListener("cp-bk",()=>renderAzi());
  setInterval(renderAzi,30e3);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")renderAzi()})}

/* la pornire: administratorul începe cu „Azi”; ceilalți rămân unde erau */
if(admin&&btn("azi")){btn("azi").click();setTimeout(renderAzi,2500)}
else if(grpOf(loc()[0]))paint();else mergi(G[0].v[0][0]);
window.__aziRender=renderAzi;
})();
