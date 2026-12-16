/* ---------- Pașii evenimentelor, marfa săptămânii, lista De făcut și chatul (doar administratorul) ----------
   Regula (dec. 2026): fiecare lucru se scrie într-un singur loc, iar pașii doar îl arată sau scriu acolo:
     contract, avans, diferență, mulțumire → contractul · echipa, meniul, transportul → fișa · marfa → bifele de la Încărcare · retur → Retur.
   Doar ce nu știe aplicația (bar, print, WhatsApp, fișa trimisă, Metro, premixuri) se ține aici: privat/sapt-<fișa săptămânii>.
   Unde se văd: în Calendar, dosarul evenimentului (#evPasi, pe etape) · Marfă (bifa fiecărei părți; Metro = #v-sapt) · sub Calendar (De făcut + chat).
   Cu ?sapt în adresă: toate la un loc, ca aplicație separată pe telefon. */
(function(){
const V=document.getElementById("v-sapt"),F=window.CPFS;
if(!V||!F)return;
const STAND=/[?&]sapt\b/.test(location.search);V.classList.add("sp-host");
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const iso=d=>d?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`:"";
const ZI=["duminică","luni","marți","miercuri","joi","vineri","sâmbătă"],LUNA=["ian","feb","mar","apr","mai","iun","iul","aug","sep","oct","nov","dec"];
const zi=d=>d?`${ZI[d.getDay()]} ${d.getDate()} ${LUNA[d.getMonth()]}`:"";
const dsKey=f=>"d-"+String(f).replace(/[^A-Za-z0-9_\-.~:@+]/g,"-").slice(0,150);
const nrm=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase().replace(/[^A-Z0-9 ]+/g," ").split(/\s+/).filter(w=>w.length>2);
const num=v=>(Math.round(v*100)/100).toLocaleString("ro-RO",{maximumFractionDigits:2});

const WEEK=[
  {k:"comanda",t:"Comanda la furnizor trimisă",h:"Se bifează singur când copiezi sau descarci comanda."},
  {k:"metro",t:"Cumpărat de la Metro",h:"Fructe, ierburi, condimente: din fișele evenimentelor."},
  {k:"premix",t:"Premixuri preparate"},
];
const cuCt=c=>!c||!c.doarMeniu;
/* etapele dosarului, în ordinea în care trece un client prin ele */
const ETAPE=["Cerere și ofertă","Contract și avans","Pregătire","Ziua evenimentului","Închidere"];
const ET={contract:2,avans:2,meniu:3,echipa:3,bar:3,transport:3,print:3,wa:3,cod:3,marfa:4,retur:5,consum:5,rest:5,thx:5};
const EV=[
  {g:"Înainte",k:"contract",t:"Contract semnat",only:cuCt},
  {g:"Înainte",k:"avans",t:"Avans încasat",only:c=>!!c&&!c.doarMeniu},
  {g:"Înainte",k:"meniu",t:"Meniul ales de client"},
  {g:"Înainte",k:"echipa",t:"Echipa stabilită"},
  {g:"Înainte",k:"bar",t:"Barul",in:"ce bar mobil"},
  {g:"Înainte",k:"transport",t:"Transport",in:"mașina, cine conduce, ora plecării"},
  {g:"Înainte",k:"print",t:"Meniuri și QR printate"},
  {g:"Înainte",k:"wa",t:"Grup WhatsApp creat"},
  {g:"Înainte",k:"cod",t:"Codul de acces trimis barmanilor"},
  {g:"Înainte",k:"marfa",t:"Marfa încărcată"},
  {g:"După",k:"retur",t:"Returul numărat"},
  {g:"După",k:"consum",t:"Consumația trimisă clientului",only:c=>c&&(c.c5===true||/consum/i.test(c.pachetTip||""))},
  {g:"După",k:"rest",t:"Diferența încasată",only:cuCt},
  {g:"După",k:"thx",t:"Mulțumire și recenzie"},
];

let VECHI=false,BODY=null,D=null,ds="",ST={checks:{},txt:{}},stSub=null,started=false,saving=null;
const stRef=()=>F.fs.doc(`${F.base}/privat/sapt-${ds}`);

function load(){
  try{const e=window.__cp.evd();D=e&&e.aoa?window.__cp.parseAOA(e.aoa,e.fileName):null;const nds=e&&e.fileName?dsKey(e.fileName):"";
    if(nds!==ds){ds=nds;if(stSub)stSub();stSub=null;ST={checks:{},txt:{}};CH.chat=null;
      if(ds){stSub=stRef().onSnapshot(s=>{if(!saving&&!CH.busy){ST=s.exists?{checks:{},txt:{},...s.data()}:{checks:{},txt:{}};vechiPrint();render();paintChat();document.dispatchEvent(new Event("cp-sarcini"))}},()=>{})}}
  }catch(x){D=null}
}
/* contractul evenimentului: aceeași potrivire ca peste tot în aplicație (qr.js) */
const matchC=e=>window.__qr&&window.__qr.match?window.__qr.match(e,D):null;
/* printul avea și o bifă pe toată săptămâna; rămâne doar cea de la fiecare eveniment */
function vechiPrint(){if(!ST.checks["w:print"]||!D)return;const c={...ST.checks};delete c["w:print"];D.events.forEach(e=>c[e.id+":print"]=true);ST.checks=c}
/* Starea unui pas: ok = făcut; why = detaliul; tick = se poate bifa de mână (și unde se scrie: scrie()); act = butonul spre locul unde se rezolvă */
function stat(k,e,c){
  const id=e.id+":"+k,man=why=>({ok:done(id),why,tick:true}),E=window.__ev;
  if(k==="contract"){if(!c)return {...man("niciun contract legat de fișă"),act:["fisa","Leagă contractul"]};
    const s=window.CPCore.semnat(c);return {ok:s,why:s?"":"nesemnat",act:["contract","Contractul"]}}
  if(k==="avans"||k==="rest"){if(!c)return man("");const on=!!c[k==="avans"?"avansPlatit":"restPlatit"];
    return {ok:on,tick:true,why:k==="avans"&&c.avans?`${c.avans} ${c.monedaAvans==="EURO"?"€":"lei"}`:"",sursa:"contract"}}
  if(k==="meniu"){
    // tot meniul (implicit în fișă) nu înseamnă că s-a ales ceva anume: atunci contează alegerea clientului din portal
    if(e.menu&&e.menu.length){let R0=[];try{R0=JSON.parse(document.getElementById("recipes-data").textContent)}catch(x){}
      const N=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().trim(),have=new Set(e.menu.map(N)),gen=R0.filter(r=>r.sec!=="");
      if(!(gen.length&&gen.every(r=>have.has(N(r.name)))&&c))return {ok:true,why:`${e.menu.length} cocktailuri în fișă`}}
    if(!c)return man("");const m=c.portalResp&&c.portalResp.menuIds;
    return m&&m.length?{ok:true,why:`${m.length} cocktailuri`}:{...man(c.portalTok?"portal trimis, încă nu a ales":"portalul nu e trimis"),act:["contract","Contractul"]}}
  if(k==="echipa")return e.team.length?{ok:true,why:e.team.join(", ")}:{ok:false,why:"nu e trecută în fișă",act:["fisa","Pune echipa"]};
  if(k==="transport"){const v=ST.txt[id];return {ok:!!e.transport,val:e.transport||v||"",why:!e.transport&&v?"scris doar aici; barmanii nu îl văd încă":"",act:!e.transport&&v?["transport","Pune-l în fișă"]:null}}
  if(k==="marfa"){const m=E?E.marfa(e.id):{n:0,ok:0};return {ok:m.n>0&&m.ok===m.n,why:m.n?`${m.ok} din ${m.n} articole bifate`:"fișa nu are cantități",act:["incarcare","Încărcare"]}}
  if(k==="retur"){const m=E?E.retur(e.id):{n:0,ok:0},t=m.n>0&&m.ok===m.n;
    return {ok:t||((m.ok>0||m.fara>0)&&done(id)),tick:(m.ok>0||m.fara>0)&&!t,why:m.n?`notat la ${m.ok} din ${m.n} articole`:"",act:["retur","Retur"]}}
  /* codul e unul pe săptămână: trimis o dată, e bifat la toate evenimentele. w:cod = codul trimis; dacă faci altul, pasul se redeschide */
  if(k==="cod"){const A=window.__acces&&window.__acces.stare()||{},v=ST.checks["w:cod"],trecut=iso(e.date||(D.title&&D.title.date))<iso(new Date());
    const ok=!!v&&(!!A.incarc||trecut||v===A.id);
    return {ok,tick:ok||!!A.id,why:A.id?`${A.id} · merge până ${A.pana}`:A.incarc||trecut?"":"codul săptămânii nu e făcut încă",act:trecut?null:["cod",A.id?"Copiază mesajul":"Fă codul și copiază mesajul"]}}
  if(k==="thx"){if(!c)return man("");return {ok:!!(c.thanksAt||c.thanksSkip),tick:true,why:"",sursa:"contract"}}
  return man("");
}
/* bifa se scrie acolo unde stă informația */
function scrie(k,e,on){const c=matchC(e),id=e.id+":"+k;
  if(k==="cod"){const A=window.__acces&&window.__acces.stare()||{};ST.checks={...ST.checks,"w:cod":on?A.id||false:false};save();return}
  if(c&&(k==="avans"||k==="rest"||k==="thx")){
    const v=k==="avans"?{avansPlatit:on}:k==="rest"?{restPlatit:on}:on?{thanksAt:new Date().toISOString()}:{thanksAt:null,thanksSkip:false};
    F.fs.doc(`${F.base}/contracte/${c.id}`).set(v,{merge:true}).catch(()=>window.toast&&toast("Nu s-a salvat în contract. Verifică internetul."));return}
  ST.checks={...ST.checks,[id]:on};save()}
const punTransport=(e,v)=>window.__ev.setMeta(e.col,"TRANSPORT",v).then(ok=>{if(ok){const t={...ST.txt};delete t[e.id+":transport"];ST.txt=t;save()}load();render(true);return ok});
const done=key=>!!ST.checks[key];
function metroList(){
  if(!D)return [];const out=[];
  D.items.forEach(it=>{if(it.cat!=="garnish")return;const L=String(it.excelLabel||it.label).toUpperCase();if(/GHEA/.test(L))return;
    let q=0,txt=[];D.events.forEach(e=>{const x=e.values[it.key];if(!x)return;if(typeof x.v==="number"&&x.v>0)q+=x.v;else if(x.v&&String(x.v).trim())txt.push(String(x.v).trim())});
    if(q>0||txt.length)out.push({label:it.label,q,txt})});
  return out;
}
function metroText(){const L=metroList();return `Metro – ${D&&D.title?D.title.big||"săptămâna":"săptămâna"}\n`+L.map(x=>`• ${x.label}: ${[x.q?num(x.q):"",...x.txt].filter(Boolean).join(" + ")}`).join("\n")}

function row(key,t,o={}){
  const a=o.st||{ok:done(key),tick:true},on=a.ok,lock=!a.tick;
  return `<label class="sp-row${on?" ok":""}"><input type="checkbox" data-sk="${esc(key)}"${on?" checked":""}${lock?" disabled":""}>
    <span><b>${esc(t)}</b>${o.in?`<input class="sp-in" data-st="${esc(key)}" value="${esc(a.val!=null?a.val:ST.txt[key]||"")}" placeholder="${esc(o.in)}">`:""}
    ${a.why?`<small class="${on?"":"sp-no"}">${esc(a.why)}</small>`:o.h?`<small class="${o.no?"sp-no":""}">${esc(o.h)}${o.leg||""}</small>`:""}</span>${o.btn||""}${o.del?`<button class="sp-x" data-sdt="${esc(o.del)}" aria-label="Șterge">×</button>`:""}${a.act&&!on&&(window.__go||a.act[0]==="transport")?`<button type="button" class="btn sp-act-b" data-sact="${a.act[0]}" data-e="${esc(key.slice(0,key.lastIndexOf(":")))}">${esc(a.act[1])}</button>`:""}</label>`;
}
/* ce a adăugat Paul (sau asistentul) în plus: de făcut și ce a intervenit */
const etDe=x=>ETAPE[x.et-1]?x.et:3;   // pașii fără etapă (cei vechi și cei de la asistent) stau la Pregătire
function extra(ev,cnt,nr){
  const T=(ST.todo||[]).filter(x=>(x.ev||null)===ev&&(!nr||etDe(x)===nr)),N=nr&&nr!==3?[]:(ST.note||[]).filter(x=>(x.ev||null)===ev);let h="";
  if(T.length){h+=`<p class="sp-g">${nr?"Adăugați de tine":"De făcut în plus"}</p>`;T.forEach(x=>{const key="t:"+x.id;cnt(done(key));h+=row(key,x.t,{del:x.id,...(ev?gtRand(x):{})})})}
  if(N.length)h+=`<p class="sp-g">Ce a intervenit</p>`+N.map(x=>`<p class="sp-note">${esc(x.t)}<small>${esc(when(x.at))}</small><button class="sp-x" data-sdn="${esc(x.id)}" aria-label="Șterge">×</button></p>`).join("");
  return h;
}
/* ---------- „+ Adaugă pas” la fiecare etapă, cu opțiunea de task în Google Calendar ----------
   Pasul stă în ST.todo: {id,t,ev,et}. Cu task: gz = ziua cerută, g = {id, s} (taskul din Google și dacă e trecut făcut acolo).
   Drumul e aplicație → Google: pasul bifat/debifat sau șters aici se schimbă și acolo; ce nu a apucat să plece rămâne la rând (g.s diferit de bifă, ST.gdel). */
let AD=null;const GT={mers:new Set(),err:{},sync:false};
function ziPas(e,nr){const azi=iso(new Date()),d=e.date||(D.title&&D.title.date);if(!d)return azi;
  const x=iso(new Date(d.getFullYear(),d.getMonth(),d.getDate()+(nr===4?0:nr===5?1:-1)));return x<azi?azi:x}
function adHTML(e,nr){
  if(!AD||AD.e!==e.id||AD.nr!==nr)return `<button type="button" class="btn ad-b" data-ad="${nr}" data-e="${esc(e.id)}">+ Adaugă pas</button>`;
  return `<form class="sr-f ad-f" data-adf="${nr}"><input class="sr-t" data-adt maxlength="160" autocomplete="off" value="${esc(AD.t)}" placeholder="${nr===4?"ex. de luat gheața la 14:00":"ce mai e de făcut"}" aria-label="Pasul nou">
    <label class="ad-g" data-gt><input type="checkbox" data-adg${AD.g?" checked":""}> Pune-l și în Google Calendar, ca task</label>
    <div class="sr-o">${AD.g?`<label class="sr-dl">pe <input type="date" class="sr-d" data-add value="${esc(AD.d)}" aria-label="Ziua taskului" required></label>`:""}<button type="button" class="btn ad-x" data-adx>Închide</button><button class="btn primary">Adaugă</button></div></form>`}
function gtRand(x){const on=done("t:"+x.id);
  if(x.g)return {h:`în Google Calendar, ${srZi(x.gz)}`};
  const b=t=>on?"":`<button type="button" class="btn sp-act-b" data-gt="${esc(x.id)}">${t}</button>`;
  if(GT.mers.has(x.id))return {h:"Se trimite în Google Calendar…"};
  if(!x.gz)return {btn:b("În Google Calendar")};
  const er=GT.err[x.id]||{};
  return {no:!on,h:on?"":"Nu a ajuns în Google Calendar. "+(er.msg||""),leg:!on&&er.link?` <a href="${esc(er.link)}" target="_blank" rel="noopener">Pornește Google Tasks</a>`:"",btn:b("Trimite din nou")}}
const schTodo=(id,v)=>{ST.todo=(ST.todo||[]).map(x=>x.id===id?{...x,...v}:x)};
/* trimite pasul ca task; se cheamă direct din apăsare, ca fereastra Google să nu fie blocată */
/* redesenare după un răspuns de la Google: cine scrie între timp alt pas nu-și pierde locul */
function redes(){const a=document.activeElement,pe=a&&a.matches("[data-adt]"),c=pe?a.selectionStart:0;render(true);
  if(pe){const n=document.querySelector("[data-adt]");if(n){n.focus();n.setSelectionRange(c,c)}}}
function gtPune(id){const x=(ST.todo||[]).find(y=>y.id===id),e=x&&evById(x.ev);if(!x||!e||x.g||GT.mers.has(id)||!window.__gtask)return;
  const z=x.gz||ziPas(e,etDe(x)),sapt=ds;if(!x.gz){schTodo(id,{gz:z});save()}
  GT.mers.add(id);delete GT.err[id];
  window.__gtask.pune({title:`${x.t} · ${e.name}`,notes:["Eveniment: "+e.name,[zi(e.date),e.time||""].filter(Boolean).join(", "),"Din aplicația Cocktail Philosophy, etapa „"+ETAPE[etDe(x)-1]+"”"].filter(Boolean).join("\n"),due:z+"T00:00:00.000Z"})
    .then(r=>{GT.mers.delete(id);
      if(ds!==sapt||!(ST.todo||[]).some(y=>y.id===id)){window.__gtask.sterge(r.id).catch(()=>{});return}   // șters între timp
      schTodo(id,{g:{id:r.id,s:false}});save();redes();window.toast&&toast("Taskul e în Google Calendar, "+srZi(z)+".");gtSync(false)})
    .catch(er=>{GT.mers.delete(id);GT.err[id]=er&&er.msg?er:{msg:"Verifică internetul."};redes()})}
/* duce în Google bifele și ștergerile; cere = poate deschide fereastra Google (doar dintr-o apăsare) */
async function gtSync(cere){
  const deF=()=>(ST.todo||[]).filter(x=>x.g&&!!x.g.s!==done("t:"+x.id)),A=window.__gtask;
  if(GT.sync||!A||!(deF().length||(ST.gdel||[]).length))return;GT.sync=true;const sapt=ds;
  try{await A.gata(cere);
    for(const x of deF()){const on=done("t:"+x.id);await A.bifa(x.g.id,on);if(ds!==sapt)return;schTodo(x.id,{g:{id:x.g.id,s:on}});save()}
    for(const id of [...(ST.gdel||[])]){await A.sterge(id);if(ds!==sapt)return;ST.gdel=(ST.gdel||[]).filter(y=>y!==id);save()}
  }catch(er){if(cere&&window.toast)toast("Salvat aici, dar nu și în Google Calendar. "+(er&&er.msg||"Verifică internetul."))}
  finally{GT.sync=false}}
document.addEventListener("submit",e=>{const f=e.target;if(!f.matches||!f.matches("[data-adf]")||!AD)return;e.preventDefault();
  const t=AD.t.trim(),ev=evById(AD.e);if(!t||!ev)return;
  const x={id:rid(),t,ev:ev.id,et:AD.nr,at:new Date().toISOString(),...(AD.g?{gz:AD.d||ziPas(ev,AD.nr)}:{})};
  ST.todo=[...(ST.todo||[]),x];AD.t="";save();if(x.gz)gtPune(x.id);render(true);const n=document.querySelector("[data-adt]");if(n)n.focus()});
document.addEventListener("input",e=>{if(!AD)return;if(e.target.matches("[data-adt]"))AD.t=e.target.value;else if(e.target.matches("[data-add]"))AD.d=e.target.value});

/* ---------- De făcut: pregătire și depozit ----------
   Listă permanentă, nu ține de fișa săptămânii: merge și în săptămânile fără evenimente. privat/sarcini = {items:[{id,t,cat,zi?,at,done?}]}.
   Cele făcute se văd la „Făcute” și dispar singure după 30 de zile. */
const CAT=[["pregatire","Pregătire"],["depozit","Depozit"],["altele","Altele"]];
let SR={items:[]},srSub=null,srCat="pregatire",srSaving=null;
const srRef=()=>F.fs.doc(`${F.base}/privat/sarcini`);
function srStart(){if(srSub||!F.isAdmin)return;srSub=srRef().onSnapshot(s=>{if(srSaving)return;SR=s.exists?{items:[],...s.data()}:{items:[]};render();document.dispatchEvent(new Event("cp-sarcini"))},()=>{})}
function srSave(){const lim=Date.now()-30*864e5;SR.items=SR.items.filter(x=>!x.done||new Date(x.done).getTime()>lim);document.dispatchEvent(new Event("cp-sarcini"));
  clearTimeout(srSaving);srSaving=setTimeout(async()=>{try{await srRef().set({items:SR.items,at:new Date().toISOString()})}catch(e){window.toast&&toast("Nu s-a salvat lista De făcut. Verifică internetul.")}srSaving=null},300)}
function srAdd(t,cat,z){t=String(t||"").trim().slice(0,160);if(!t)return null;const x={id:rid(),t,cat:CAT.some(c=>c[0]===cat)?cat:"altele",...(z?{zi:z}:{}),at:new Date().toISOString()};SR.items=[...SR.items,x];srSave();return x}
function srDone(id,on){SR.items=SR.items.map(x=>x.id===id?(on?{...x,done:new Date().toISOString()}:(({done,...y})=>y)(x)):x);srSave()}
const srOpen=()=>SR.items.filter(x=>!x.done).sort((a,b)=>(a.zi||"9999").localeCompare(b.zi||"9999")||String(a.at).localeCompare(String(b.at)));
const srZi=z=>{try{const[y,m,d]=z.split("-").map(Number);return zi(new Date(y,m-1,d))}catch(e){return z}};
function srRow(x,azi){const late=x.zi&&x.zi<azi&&!x.done;
  return `<label class="sp-row${x.done?" ok":""}"><input type="checkbox" data-srk="${esc(x.id)}"${x.done?" checked":""}><span><b>${esc(x.t)}</b>${x.zi?`<small class="${late?"sp-no":""}">${late?"întârziat · ":""}până ${esc(srZi(x.zi))}</small>`:""}</span><button class="sp-x" data-srx="${esc(x.id)}" aria-label="Șterge">×</button></label>`}
function srHTML(){
  const azi=iso(new Date()),O=srOpen(),Fc=SR.items.filter(x=>x.done).sort((a,b)=>String(b.done).localeCompare(String(a.done)));
  let h=`<div class="sp-card sp-sr"><h3>De făcut: pregătire și depozit</h3>
    <form class="sr-f" id="srF"><input class="sr-t" id="srT" maxlength="160" autocomplete="off" placeholder="ex. de spălat paharele din depozit" aria-label="Ce e de făcut">
    <div class="sr-o">${CAT.map(([k,t])=>`<button type="button" class="sr-c${k===srCat?" on":""}" data-src="${k}" aria-pressed="${k===srCat}">${t}</button>`).join("")}
    <label class="sr-dl">până la <input type="date" class="sr-d" id="srD" aria-label="Până când (opțional)" title="Până când (opțional)"></label><button class="btn primary">Adaugă</button></div></form>`;
  if(!O.length)h+=`<p class="ev-file">Nimic de făcut aici. Scrie mai sus ce ai de pregătit sau de rezolvat la depozit (data e opțională).</p>`;
  CAT.forEach(([k,t])=>{const L=O.filter(x=>x.cat===k);if(L.length)h+=`<p class="sp-g">${t}</p>`+L.map(x=>srRow(x,azi)).join("")});
  if(Fc.length)h+=`<details class="sp-metro"><summary>Făcute (${Fc.length})</summary>${Fc.map(x=>srRow(x,azi)).join("")}</details>`;
  return h+`</div>`;
}
window.__sarcini={list(){srStart();return srOpen()},done(id){srDone(id,true)}};

const when=a=>{try{const d=new Date(a);return `${ZI[d.getDay()]} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`}catch(e){return ""}};
/* pașii unui eveniment */
function pasi(e){const c=matchC(e);let h="",g="",ok=0,n=0;const et=ETAPE.map((t,i)=>({nr:i+1,t,h:"",ok:0,n:0}));
  const cnt=x=>on=>{n++;x.n++;if(on){ok++;x.ok++}};
  EV.forEach(s=>{if(s.only&&!s.only(c))return;const a=stat(s.k,e,c),x=et[ET[s.k]-1];cnt(x)(a.ok);
    if(s.g!==g){g=s.g;h+=`<p class="sp-g">${esc(g)}</p>`}const r=row(e.id+":"+s.k,s.t,{st:a,in:s.in});h+=r;x.h+=r});
  et.forEach(x=>{const ex=extra(e.id,cnt(x),x.nr);h+=ex;x.h+=ex});
  /* etapa la care e: prima neterminată; pregătirea rămasă nebifată nu ține pe loc un eveniment trecut */
  const azi=iso(new Date()),d=iso(e.date||(D.title&&D.title.date)),cur=d&&d<azi?et[4]:et.find(x=>x.n&&x.ok<x.n);
  return {h,ok,n,c,et,cur:cur&&cur.ok<cur.n?cur:null}}
/* dosarul: fiecare etapă pliabilă; cea curentă e deschisă, restul cum le-ai lăsat */
const DSC={};
const LEG=(e,w,t)=>`<button type="button" class="btn" data-sact="${w}" data-e="${esc(e.id)}">${t}</button>`;
function dosar(e){const p=pasi(e),c=p.c,o=DSC[e.id]||{};
  const of=c?[c.doarMeniu?"doar alegerea meniului":c.pachetTip||"",c.invitati?c.invitati+" invitați":"",c.pret?`${c.pret} ${c.moneda||""} ${c.unitate==="TOTAL"?"total":"/ persoană"}`:""].filter(Boolean).join(" · "):"";
  const leg={1:c?LEG(e,"contract","Contractul, portalul și notițele"):LEG(e,"fisa","Leagă contractul"),3:LEG(e,"fisav","Fișa evenimentului"),4:LEG(e,"incarcare","Încărcare"),5:LEG(e,"retur","Retur")};
  return p.et.map(x=>{const gata=x.nr===1?!!c&&x.ok===x.n:x.n>0&&x.ok===x.n,cur=p.cur===x,op=o[x.nr]!=null?o[x.nr]:cur;
    const b=x.nr===1&&!c?"fără contract":gata?"Gata":`${x.ok} din ${x.n}`;
    return `<details class="sp-card do-et${gata?" ok":""}${cur?" cur":""}" data-det="${x.nr}" data-e="${esc(e.id)}"${op?" open":""}><summary><b>${x.nr}. ${x.t}</b><span class="do-b">${b}</span></summary>
      ${x.nr===1?`<p class="ev-file">${c?esc([c.nume,of].filter(Boolean).join(" · ")):"Niciun contract legat de acest eveniment."}</p>`:(x.nr===3&&window.__cer&&c?window.__cer.html(e):"")+x.h}${adHTML(e,x.nr)}${leg[x.nr]&&!(x.nr>3&&!gata)?`<p class="do-l">${leg[x.nr]}</p>`:""}</details>`}).join("")}
const metroHTML=()=>{const L=metroList();return L.length?`<ul class="sp-ml">${L.map(x=>`<li><span>${esc(x.label)}</span><b>${esc([x.q?num(x.q):"",...x.txt].filter(Boolean).join(" + "))}</b></li>`).join("")}</ul><button class="btn" data-sa="metro">Copiază lista</button>`:`<p class="ev-file">În fișele evenimentelor nu sunt fructe, ierburi sau condimente.</p>`};
const weekRow=k=>{const s=WEEK.find(x=>x.k===k);return s?row("w:"+k,s.t,{h:s.h}):""};
/* scrie într-un loc din pagină, fără să întrerupă ce se scrie acolo */
function pune(el,h,force){if(!el)return;const a=document.activeElement;if(!force&&a&&el.contains(a)&&a.matches(".sp-in,.sr-t,.sr-d"))return;if(el.__h!==h||force){el.innerHTML=h;el.__h=h}}
let MARFA="";   // partea deschisă din Marfă (o spune navigarea)
function render(force){
  if(!started)return;
  if(STAND)return renderTot(force);
  pune(document.getElementById("aziSr"),srHTML()+(D&&(ST.note||[]).some(x=>!x.ev)||(ST.todo||[]).some(x=>!x.ev)?`<div class="sp-card"><h3>Săptămâna asta</h3>${extra(null,()=>{})}</div>`:""),force);
  pune(document.getElementById("marfaPas"),D?weekRow(MARFA):"",force);
  pune(BODY,D?`<div class="sp-card"><h3>Lista pentru Metro</h3><p class="ev-file">Suma din toate fișele săptămânii. Gheața nu e aici.</p>${metroHTML()}</div>`:`<div class="ev-alert">Nu e încărcată fișa săptămânii. Pune evenimentele în <b>Calendar</b>, apoi revino.</div>`,force);
  const p=document.getElementById("evPasi"),id=window.__ev&&window.__ev.deschis(),e=p&&D&&D.events.find(x=>x.id===id);if(e)pune(p,pasiHTML(e),force);
}
function pasiHTML(e){const p=pasi(e),pct=p.n?Math.round(p.ok/p.n*100):0;
  return `<div class="ev-progress"><div class="ev-pbar"><i style="width:${pct}%"></i></div><span class="ev-ptext">${p.ok} din ${p.n} pași</span></div>${dosar(e)}`}
window.__pasi={html(e){if(!started)start();else if(!D)load();const x=D&&D.events.find(y=>y.id===e.id);return x?pasiHTML(x):""},
  progres(e){if(!started)start();else if(!D)load();const x=D&&D.events.find(y=>y.id===e.id);if(!x)return null;const p=pasi(x);return {ok:p.ok,n:p.n,nr:p.cur?p.cur.nr:5,etapa:p.cur?p.cur.t:"",gata:!p.cur&&p.ok===p.n}},
  marfa(k){MARFA=k;if(!started)start();else render(true)},gata:k=>done("w:"+k)};
/* varianta separată (?sapt): chatul, lista De făcut, marfa și toate evenimentele, una sub alta */
function renderTot(force){
  if(!force&&document.activeElement&&V.contains(document.activeElement)&&document.activeElement.matches(".sp-in,.sr-t,.sr-d"))return;
  const S=srHTML();
  if(!D){BODY.innerHTML=S+`<div class="ev-alert">Nu e încărcată fișa săptămânii. Fă-o în aplicație, în <b>Calendar</b>, apoi revino.</div>`;return}
  const W=window.__cpWeek,vechi=W&&!VECHI?D.events.filter(W.old):[];
  if(W&&!VECHI&&vechi.length===D.events.length){BODY.innerHTML=`<div class="sp-card"><h3>Săptămâna asta nu ai evenimente</h3><p class="ev-file">Fișa încărcată e de săptămâna trecută. Când pui evenimentele săptămânii, pașii apar aici.</p>
    <p><button class="btn" data-spv="1">Vezi pașii săptămânii trecute</button></p></div>`+S;return}
  const evs=D.events.filter(e=>!vechi.includes(e)).sort((a,b)=>(a.date||0)-(b.date||0));
  let tot=0,ok=0;const cnt=on=>{tot++;if(on)ok++};
  let w=`<div class="sp-card"><h3>Marfa săptămânii</h3>`;WEEK.forEach(s=>{cnt(done("w:"+s.k));w+=weekRow(s.k)});w+=extra(null,cnt);
  if(metroList().length)w+=`<details class="sp-metro"><summary>Lista pentru Metro (${metroList().length})</summary>${metroHTML()}</details>`;
  w+=`</div>`;
  let ev="";evs.forEach(e=>{const p=pasi(e);tot+=p.n;ok+=p.ok;const open=ST.open?ST.open[e.id]!==false:true;
    ev+=`<details class="sp-card sp-ev"${open?" open":""} data-se="${esc(e.id)}"><summary><span><b>${esc(e.name)}</b><small>${esc([zi(e.date),e.persons?e.persons+" pers.":"",e.time||""].filter(Boolean).join(" · "))}</small></span>
      <span class="sp-pr${p.ok===p.n?" ok":""}">${p.ok}/${p.n}</span></summary>${p.h}</details>`});
  const pct=tot?Math.round(ok/tot*100):0;
  BODY.innerHTML=(VECHI?`<p class="ev-file">Vezi și săptămâna trecută · <button class="ev-link" data-spv="1">ascunde-o</button></p>`:vechi.length?`<p class="ev-file">${vechi.length} ${vechi.length===1?"eveniment de săptămâna trecută e ascuns":"evenimente de săptămâna trecută sunt ascunse"} · <button class="ev-link" data-spv="1">arată-le</button></p>`:"")+`<div class="sp-top"><div><p class="ev-sub">Săptămâna</p><p class="ev-file">${esc(D.title&&D.title.big||"")} · ${evs.length} ${evs.length===1?"eveniment":"evenimente"}</p></div>
    <div class="sp-big"><b>${pct}%</b><small>${ok} din ${tot} pași</small></div></div><div class="sp-bar"><i style="width:${pct}%"></i></div>`+S+w+ev;
}
function save(){clearTimeout(saving);saving=setTimeout(async()=>{try{await stRef().set({...ST,at:new Date().toISOString()})}catch(e){window.toast&&toast("Nu s-a salvat bifa. Verifică internetul.")}saving=null},400)}
/* ascultătorii merg în toate locurile unde apar pașii (.sp-host): Azi, Marfă, Evenimentul, aplicația separată */
const inH=e=>e.target&&e.target.closest&&e.target.closest(".sp-host");
const evKey=k=>{const i=k.lastIndexOf(":"),e=D&&D.events.find(x=>x.id===k.slice(0,i));return e?{e,k:k.slice(i+1)}:null};
document.addEventListener("change",e=>{if(!inH(e))return;if(e.target.matches("[data-adg]")&&AD){AD.g=e.target.checked;render(true);return}if(e.target.matches("[data-add],[data-adt]"))return;const sr=e.target.dataset.srk;if(sr){srDone(sr,e.target.checked);render(true);return}
  const st=e.target.dataset.st;if(st&&/:transport$/.test(st)){const x=evKey(st);if(x)punTransport(x.e,e.target.value);return}
  const k=e.target.dataset.sk;if(!k)return;const x=evKey(k);if(x&&k[0]!=="t"&&k[0]!=="w")scrie(x.k,x.e,e.target.checked);else{ST.checks={...ST.checks,[k]:e.target.checked};save();if(k[0]==="t")gtSync(true)}render();document.dispatchEvent(new Event("cp-marfa"))});
document.addEventListener("input",e=>{if(!inH(e))return;const k=e.target.dataset.st;if(k&&!/:transport$/.test(k)){ST.txt={...ST.txt,[k]:e.target.value};const has=!!e.target.value.trim();
  if(has!==done(k)){ST.checks={...ST.checks,[k]:has};const cb=e.target.closest(".sp-row").querySelector("[data-sk]");if(cb)cb.checked=has}save()}});
document.addEventListener("focusout",e=>{if(inH(e)&&e.target.matches(".sp-in"))setTimeout(render,50)});
document.addEventListener("toggle",e=>{const d=e.target;if(d.matches&&d.matches("[data-det]"))(DSC[d.dataset.e]=DSC[d.dataset.e]||{})[d.dataset.det]=d.open},true);
V.addEventListener("toggle",e=>{const d=e.target.closest&&e.target.closest("[data-se]");if(d&&e.target===d){ST.open={...(ST.open||{}),[d.dataset.se]:d.open};save()}},true);
document.addEventListener("submit",e=>{if(e.target.id!=="srF")return;e.preventDefault();const t=document.getElementById("srT"),d=document.getElementById("srD");
  if(!srAdd(t.value,srCat,d.value))return;render(true);const n=document.getElementById("srT");if(n)n.focus()});
document.addEventListener("click",async e=>{const H=inH(e);if(!H)return;
  if(e.target.closest("[data-spv]")){VECHI=!VECHI;render(true);return}
  const c=e.target.closest("[data-src]");if(c){srCat=c.dataset.src;H.querySelectorAll("[data-src]").forEach(b=>{const on=b===c;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});return}
  const x=e.target.closest("[data-srx]");if(x){e.preventDefault();SR.items=SR.items.filter(y=>y.id!==x.dataset.srx);srSave();render(true);return}
  const ac=e.target.closest("[data-sact]");if(ac){e.preventDefault();e.stopPropagation();const w=ac.dataset.sact,ev=D&&D.events.find(y=>y.id===ac.dataset.e);if(!ev)return;
    if(w==="transport"){ac.disabled=true;punTransport(ev,ST.txt[ev.id+":transport"]||"")}
    else if(w==="contract"){const c0=matchC(ev);if(c0&&window.__ctShow){window.__ctShow(c0.id);if(window.__inapoi)window.__inapoi(ev.id,ev.name)}}
    else if(w==="cod"){if(window.__acces)window.__acces.copiaza()}
    else if(w==="fisa")window.__ev.modifica(ev.id);
    else if(w==="fisav")window.__ev.go(ev.id,"fisa");
    else window.__ev.go(ev.id,w);
    return}
  const ad=e.target.closest("[data-ad]");if(ad){const ev=evById(ad.dataset.e),nr=+ad.dataset.ad;if(!ev)return;AD={e:ev.id,nr,t:"",g:!!(AD&&AD.g),d:ziPas(ev,nr)};render(true);const n=document.querySelector("[data-adt]");if(n)n.focus();return}
  if(e.target.closest("[data-adx]")){AD={g:AD&&AD.g};render(true);return}
  const gt=e.target.closest("button[data-gt]");if(gt){e.preventDefault();gtPune(gt.dataset.gt);render(true);return}
  const dt=e.target.closest("[data-sdt]"),dn=e.target.closest("[data-sdn]");
  if(dt||dn){e.preventDefault();if(dt){delTodo(dt.dataset.sdt);gtSync(true)}else{ST.note=(ST.note||[]).filter(x=>x.id!==dn.dataset.sdn)}save();render(true);return}
  const b=e.target.closest("[data-sa]");if(b&&b.dataset.sa==="metro"){try{await navigator.clipboard.writeText(metroText());toast("Lista pentru Metro e copiată.")}catch(x){toast("Nu am putut copia.")}}});
/* comanda trimisă din Stoc bifează singură pasul săptămânii */
window.__saptMark=k=>{if(!ds)load();if(!ds)return;ST.checks={...ST.checks,["w:"+k]:true};save();render();document.dispatchEvent(new Event("cp-marfa"))};

window.__saptCod=id=>{if(!ds)load();if(!ds)return;ST.checks={...ST.checks,"w:cod":id};save();render();document.dispatchEvent(new Event("cp-marfa"))};
document.addEventListener("cp-cod",()=>{render();document.dispatchEvent(new Event("cp-marfa"))});

/* ---------- Chat: îi spui ce ai făcut, ce mai e de făcut, ce a intervenit; ea bifează și notează ----------
   Gemini (serviciul AI al aplicației, ca la facturi), cu funcții doar pentru Săptămâna. Conversația stă în privat/sapt-<fișa>. */
const CH={busy:false,chat:null,model:null,live:"",status:""};
const rid=()=>Date.now().toString(36).slice(-5)+Math.random().toString(36).slice(2,5);
function delTodo(id){const x=(ST.todo||[]).find(y=>y.id===id);if(x&&x.g)ST.gdel=[...(ST.gdel||[]),x.g.id];ST.todo=(ST.todo||[]).filter(x=>x.id!==id);const c={...ST.checks};delete c["t:"+id];ST.checks=c}
function evById(id){return D&&id?D.events.find(e=>e.id===id):null}
const srStare=()=>SR.items.map(x=>({id:"s:"+x.id,pas:x.t,categorie:x.cat,...(x.zi?{pana_la:x.zi}:{}),facut:!!x.done}));
function stare(){
  if(!D)return {saptamana:"",fara_fisa:"Nu e încărcată fișa săptămânii; merge doar lista De făcut (pregătire și depozit).",de_facut_pregatire_depozit:srStare()};
  const step=(id,t,a,extra)=>({id,pas:t,facut:a?a.ok:done(id),...(a&&!a.tick?{automat:true}:{}),...(a&&a.why?{detaliu:a.why}:{}),...(a&&a.val?{text:a.val}:ST.txt[id]?{text:ST.txt[id]}:{}),...extra});
  const ex=ev=>({de_facut:(ST.todo||[]).filter(x=>(x.ev||null)===ev).map(x=>({id:"t:"+x.id,pas:x.t,facut:done("t:"+x.id)})),
    a_intervenit:(ST.note||[]).filter(x=>(x.ev||null)===ev).map(x=>({id:"n:"+x.id,text:x.t,cand:when(x.at)}))});
  return {saptamana:D.title&&D.title.big||"",de_facut_pregatire_depozit:srStare(),
    pentru_toata_saptamana:{pasi:WEEK.map(s=>step("w:"+s.k,s.t)),...ex(null)},
    evenimente:D.events.slice().sort((a,b)=>(a.date||0)-(b.date||0)).map(e=>{const c=matchC(e);
      return {eveniment_id:e.id,nume:e.name,zi:zi(e.date),ora:e.time||"",...(e.depozit?{prezentare_la_depozit:e.depozit}:{}),persoane:e.persons||"",echipa:e.team,contract_gasit:!!c,
        pasi:EV.filter(s=>!s.only||s.only(c)).map(s=>step(e.id+":"+s.k,s.t,stat(s.k,e,c),s.in?{se_completeaza_cu_text:s.in}:{})),...ex(e.id)}}),
    lista_metro:metroList().map(x=>`${x.label}: ${[x.q?num(x.q):"",...x.txt].filter(Boolean).join(" + ")}`)};
}
function lockedWhy(id){
  const x=/^[wts]:/.test(id)?null:evKey(id);if(!x)return null;const a=stat(x.k,x.e,matchC(x.e));
  return a.tick?null:{ok:a.ok,why:(a.why?a.why+"; ":"")+({contract:"se bifează singur când contractul e încărcat semnat",echipa:"se bifează singur din echipa trecută în fișă",meniu:"se bifează singur din meniul ales",transport:"se scrie cu completeaza",marfa:"se bifează singur din lista de la dosarul evenimentului → Încărcare",cod:"codul săptămânii nu e făcut; se face din Pregătire sau din Restul → Echipa",retur:"se bifează singur din returul notat la dosarul evenimentului → Retur"}[x.k]||"se bifează singur din aplicație")};
}
const okId=id=>/^s:/.test(id)?SR.items.some(x=>"s:"+x.id===id):/^t:/.test(id)?(ST.todo||[]).some(x=>"t:"+x.id===id):/^w:/.test(id)?WEEK.some(s=>"w:"+s.k===id):(()=>{const m=/^(.+):([a-z]+)$/.exec(id);return !!(m&&evById(m[1])&&EV.some(s=>s.k===m[2]))})();
const TOOLS={
  stare,
  bifeaza({pasi,facut}){const L=[].concat(pasi||[]).map(String),ok=[],nu=[];const f=facut!==false;
    L.forEach(id=>{if(!okId(id)){nu.push({id,motiv:"nu există; cheamă stare pentru id-uri"});return}
      if(/^s:/.test(id)){srDone(id.slice(2),f);ok.push(id);return}
      const w=lockedWhy(id);if(w){if(w.ok&&f)ok.push(id);else nu.push({id,motiv:w.why});return}
      const x=/^[wt]:/.test(id)?null:evKey(id);if(x)scrie(x.k,x.e,f);else ST.checks={...ST.checks,[id]:f};ok.push(id)});
    save();render();gtSync(false);return {ok:true,bifate:f?ok:[],debifate:f?[]:ok,...(nu.length?{nereusite:nu}:{})}},
  async completeaza({id,text}){if(!/:(bar|transport)$/.test(String(id))||!okId(id))return {eroare:"Doar pașii Bar și Transport se completează cu text."};
    const t=String(text||"").trim();
    if(/:transport$/.test(id))return await punTransport(evKey(id).e,t)?{ok:true,unde:"în fișa evenimentului, o văd și barmanii"}:{eroare:"Nu s-a salvat în fișă."};
    ST.txt={...ST.txt,[id]:t};ST.checks={...ST.checks,[id]:!!t};save();render();return {ok:true}},
  adauga_de_facut({text,eveniment_id,categorie,pana_la}){const t=String(text||"").trim();if(!t)return {eroare:"Ce anume?"};
    if(!eveniment_id){const x=srAdd(t,categorie,/^\d{4}-\d{2}-\d{2}$/.test(String(pana_la||""))?pana_la:"");render();return {ok:true,id:"s:"+x.id,lista:"De făcut: pregătire și depozit"}}
    if(!evById(eveniment_id))return {eroare:"Nu găsesc evenimentul; cheamă stare."};
    const x={id:rid(),t,ev:eveniment_id||null,at:new Date().toISOString()};ST.todo=[...(ST.todo||[]),x];save();render();return {ok:true,id:"t:"+x.id}},
  noteaza({text,eveniment_id}){const t=String(text||"").trim();if(!t)return {eroare:"Ce să notez?"};
    if(eveniment_id&&!evById(eveniment_id))return {eroare:"Nu găsesc evenimentul; cheamă stare."};
    const x={id:rid(),t,ev:eveniment_id||null,at:new Date().toISOString()};ST.note=[...(ST.note||[]),x];save();render();return {ok:true,id:"n:"+x.id}},
  sterge({id}){id=String(id||"");if(/^s:/.test(id)){if(!okId(id))return {eroare:"Nu există."};SR.items=SR.items.filter(x=>"s:"+x.id!==id);srSave();render();return {ok:true}}
    if(/^t:/.test(id)){if(!okId(id))return {eroare:"Nu există."};delTodo(id.slice(2));gtSync(false)}
    else if(/^n:/.test(id)){const n=(ST.note||[]).length;ST.note=(ST.note||[]).filter(x=>"n:"+x.id!==id);if(ST.note.length===n)return {eroare:"Nu există."}}
    else return {eroare:"Se pot șterge doar pașii adăugați în plus (s:… sau t:…) și notițele (n:…)."};save();render();return {ok:true}}
};
const P=(type,description,extra)=>({type,description,...extra});
const DECL=[
  {name:"stare",description:"Tot ce e de urmărit: pașii pe săptămână și pe fiecare eveniment (id, făcut sau nu, dacă e automat), ce e de făcut în plus, ce a intervenit, lista Metro. Cheam-o înainte să bifezi, ca să ai id-urile.",parameters:P("object","",{properties:{}})},
  {name:"bifeaza",description:"Bifează (facut=true) sau debifează (facut=false) unul sau mai mulți pași, după id-urile din stare.",
    parameters:P("object","",{properties:{pasi:P("array","id-urile pașilor",{items:P("string","")}),facut:P("boolean","true = făcut")},required:["pasi"]})},
  {name:"completeaza",description:"Scrie textul la pașii Bar sau Transport ai unui eveniment (id …:bar sau …:transport), de ex. „barul alb + 2 mese”, „Dacia, Andra conduce, plecăm 15:00”.",
    parameters:P("object","",{properties:{id:P("string",""),text:P("string","")},required:["id","text"]})},
  {name:"adauga_de_facut",description:"Adaugă un pas nou de făcut (cu bifă). Cu eveniment_id: la acel eveniment. Fără eveniment_id: în lista permanentă „De făcut: pregătire și depozit” (rămâne și săptămânile următoare până e făcut).",
    parameters:P("object","",{properties:{text:P("string","Ce e de făcut, scurt, ca pe o listă"),eveniment_id:P("string","opțional"),categorie:P("string","fără eveniment: pregatire, depozit sau altele",{enum:["pregatire","depozit","altele"]}),pana_la:P("string","opțional, data până când, AAAA-LL-ZZ")},required:["text"]})},
  {name:"noteaza",description:"Notează ceva ce a intervenit (o schimbare, o problemă, ce a cerut clientul), la un eveniment sau pentru toată săptămâna.",
    parameters:P("object","",{properties:{text:P("string",""),eveniment_id:P("string","opțional")},required:["text"]})},
  {name:"sterge",description:"Șterge un pas adăugat în plus (t:…) sau o notiță (n:…).",parameters:P("object","",{properties:{id:P("string","")},required:["id"]})}
];
function sys(){
  const z=new Date().toLocaleDateString("ro-RO",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  const hist=(ST.chat||[]).filter(m=>m.w!=="act").slice(-14).map(m=>(m.w==="eu"?"Paul: ":"Tu: ")+m.t).join("\n");
  return `Ești asistenta de săptămână a lui Paul, patronul Cocktail Philosophy (bar mobil de cocktailuri la evenimente, Sibiu). Azi e ${z}.
Ții pașii evenimentelor (dosarul fiecărui eveniment, din Calendar), marfa săptămânii și lista De făcut. Paul îți scrie ca unui coleg: ce a făcut, ce mai e de făcut, ce a intervenit.
Reguli:
- Răspunzi DOAR în română, scurt și direct (una-trei propoziții), fără markdown și fără emoji.
- Înainte să schimbi ceva, chemi stare ca să ai id-urile; nu inventa pași, evenimente sau date.
- „Am făcut / am trimis / am luat / e gata …” = bifeaza pașii potriviți (pot fi mai mulți, la mai multe evenimente). Dacă nu există un pas potrivit, adaugi unul cu adauga_de_facut și îl bifezi.
- „Trebuie să… / mai am de… / nu uita…” = adauga_de_facut: la evenimentul despre care e vorba; dacă nu ține de un eveniment anume (depozit, curățenie, cumpărături, pregătiri generale), fără eveniment_id, cu categoria potrivită și cu pana_la dacă Paul zice o zi.
- „A intervenit / s-a schimbat / clientul a zis / a apărut o problemă…” = noteaza la evenimentul respectiv; dacă din asta rezultă ceva de făcut, adaugi și pasul.
- Bar și Transport se completează cu text (completeaza).
- Pașii cu automat=true (contract, echipă, transport, marfă, retur) vin din aplicație; dacă Paul zice că i-a făcut dar nu sunt bifați, îi spui ce lipsește (vezi detaliu și motivul din nereusite). Avansul și diferența le bifezi doar dacă Paul spune clar că a primit banii: se scriu în contract.
- Dacă nu e clar despre care eveniment e vorba, întrebi scurt.
- „Ce mai am de făcut?” = din stare spui ce nu e făcut, întâi ce e mai aproape ca dată, grupat pe eveniment, apoi lista De făcut, scurt.
- După o schimbare confirmi într-o propoziție ce ai bifat sau notat.${hist?`

Conversația de până acum (continu-o):
${hist}`:""}`;
}
const badModel=e=>/not.?found|404|unsupported|is not available|invalid.*model/i.test(String(e&&e.message));
async function sendOnce(msg){
  const r=await CH.chat.sendMessageStream(msg);let txt="";
  for await(const ch of r.stream){let t="";try{t=ch.text()}catch(e){}if(t){txt+=t;CH.live=txt;paintChat()}}
  return await r.response;
}
async function ask(text){
  const X=window.__cpAI;if(!X||!X.ready())throw new Error("Chatul are nevoie de serviciul AI al aplicației (cel de la facturi), care nu e configurat.");
  let res;
  if(!CH.chat){const {aiM,ai}=await X.loadAI();let last;
    for(const m of (CH.model?[CH.model]:X.models)){
      CH.chat=aiM.getGenerativeModel(ai,{model:m,systemInstruction:sys(),tools:[{functionDeclarations:DECL}],generationConfig:{temperature:0.2}}).startChat();
      try{res=await sendOnce(text);CH.model=m;last=null;break}catch(e){CH.chat=null;last=e;if(!badModel(e))throw e}}
    if(last)throw last}
  else res=await sendOnce(text);
  for(let i=0;i<8;i++){
    const calls=res.functionCalls&&res.functionCalls();if(!calls||!calls.length)break;
    const parts=[];
    for(const c of calls){CH.status="Lucrez…";paintChat();let out;
      try{out=TOOLS[c.name]?await TOOLS[c.name](c.args||{}):{eroare:"Funcție necunoscută."}}catch(e){out={eroare:String(e&&e.message||e)}}
      parts.push({functionResponse:{name:c.name,response:out}})}
    CH.live="";res=await sendOnce(parts);
  }
  let t="";try{t=res.text()}catch(e){}return (t||CH.live||"").trim();
}
function pushMsg(w,t){ST.chat=[...(ST.chat||[]),{w,t,at:new Date().toISOString()}].slice(-60)}
async function chatSend(text){
  text=String(text||"").trim();if(!text||CH.busy)return;
  if(!D)load();
  pushMsg("eu",text);CH.busy=true;CH.live="";CH.status="Mă gândesc…";paintChat();
  try{const r=await ask(text);pushMsg("ea",r||"Gata.")}
  catch(e){console.warn(e);const X=window.__cpAI;pushMsg("act","Nu a mers: "+(X&&X.err?X.err(e):String(e&&e.message||e)).slice(0,200));CH.chat=null}
  CH.busy=false;CH.live="";CH.status="";save();paintChat();render();
}
let CHAT=null;
function buildChat(){
  CHAT=document.createElement("div");CHAT.className="sp-card sp-chat";
  CHAT.innerHTML=`<div class="sp-chat-h"><h3>Spune-mi ce ai făcut</h3><button class="sp-x sp-clr" data-sc="clr" title="Golește conversația">Golește</button></div>
    <div class="sp-log" id="spLog"></div>
    <form class="sp-form" id="spForm"><textarea id="spIn" rows="1" placeholder="ex. am luat fructele de la Metro; la nunta de sâmbătă vin 20 de oameni în plus"></textarea>
    <button type="button" class="sp-mic" id="spMic" aria-label="Vorbește" title="Vorbește">🎙️</button><button class="btn sp-go" id="spGo">Trimite</button></form>`;
  const AZ=document.getElementById("aziChat");if(STAND||!AZ)V.prepend(CHAT);
  else{const dt=document.createElement("details");dt.className="sp-chat-d";dt.innerHTML=`<summary>💬 Spune-mi ce ai făcut</summary>`;dt.appendChild(CHAT);AZ.appendChild(dt);dt.addEventListener("toggle",()=>{if(dt.open)paintChat()})}
  const inp=CHAT.querySelector("#spIn");
  const grow=()=>{inp.style.height="auto";inp.style.height=Math.min(inp.scrollHeight,140)+"px"};
  inp.addEventListener("input",grow);
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();CHAT.querySelector("#spForm").requestSubmit()}});
  CHAT.querySelector("#spForm").addEventListener("submit",e=>{e.preventDefault();const t=inp.value;inp.value="";grow();chatSend(t)});
  CHAT.querySelector("[data-sc=clr]").addEventListener("click",()=>{ST.chat=[];CH.chat=null;save();paintChat()});
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition,mic=CHAT.querySelector("#spMic");
  if(!SR)mic.hidden=true;
  else mic.addEventListener("click",()=>{if(CH.rec){try{CH.rec.stop()}catch(e){}return}
    const r=new SR();CH.rec=r;r.lang="ro-RO";r.interimResults=true;r.continuous=false;const base=inp.value?inp.value.trim()+" ":"";let fin="";
    r.onresult=e=>{let s="";for(let i=0;i<e.results.length;i++)s+=e.results[i][0].transcript;fin=s;inp.value=base+s;grow()};
    r.onend=()=>{CH.rec=null;mic.classList.remove("on");if(fin.trim()){const t=inp.value;inp.value="";grow();chatSend(t)}};
    r.onerror=()=>{};mic.classList.add("on");try{r.start()}catch(e){CH.rec=null;mic.classList.remove("on")}});
}
function paintChat(){
  if(!CHAT)return;const L=CHAT.querySelector("#spLog"),M=(ST.chat||[]).slice(-30);
  let h=M.map(m=>`<p class="sp-m sp-${m.w}">${esc(m.t)}</p>`).join("");
  if(CH.busy)h+=`<p class="sp-m sp-ea sp-wait">${esc(CH.live||CH.status||"…")}</p>`;
  if(!h)h=`<p class="sp-m sp-act">Scrie-mi sau spune-mi (🎙️) ce ai făcut, ce mai trebuie făcut sau ce a intervenit. Bifez și notez eu în listă.</p>`;
  L.innerHTML=h;L.scrollTop=L.scrollHeight;
  CHAT.querySelector("#spGo").disabled=CH.busy;
}
window.__saptChat=chatSend;
/* pentru Restanțe: ce pași lipsesc la evenimentele care urmează și ce a rămas la marfa săptămânii */
window.__saptTodo=()=>{
  if(!F.isAdmin)return null;if(!started)start();else load();if(!D)return null;
  const evs=D.events.slice().sort((a,b)=>(a.date||0)-(b.date||0)).map(e=>{const c=matchC(e),d=iso(e.date||(D.title&&D.title.date));
    return {id:e.id,name:e.name,date:d,ct:c&&c.id||null,loc:c?[c.locatie,c.nume].join(" "):"",
      lipsa:EV.filter(s=>s.g==="Înainte"&&(!s.only||s.only(c))).filter(s=>!stat(s.k,e,c).ok).map(s=>({k:s.k,t:s.t}))}});
  return {evs,week:WEEK.filter(s=>!done("w:"+s.k)),title:D.title&&D.title.big||""};
};
function start(){if(!F.isAdmin){V.innerHTML=`<p class="ev-file">Doar administratorul vede Săptămâna.</p>`;return}
  if(!started){started=true;buildChat();BODY=document.createElement("div");V.appendChild(BODY);document.addEventListener("cp-route",()=>{load();render()});}
  srStart();load();render();paintChat()}
document.querySelectorAll("nav.tabs button").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.view==="sapt")start()}));
window.__saptRefresh=()=>{if(started){load();render()}};
if(/[?&]sapt\b/.test(location.search)){document.documentElement.classList.add("only-sapt");const ml=document.querySelector('link[rel="manifest"]');if(ml)ml.href="saptamana.webmanifest";document.title="Săptămâna · Cocktail Philosophy";const at=document.querySelector('meta[name="apple-mobile-web-app-title"]');if(at)at.content="Săptămâna";const b=document.querySelector('nav.tabs button[data-view="sapt"]');if(b)setTimeout(()=>{b.click()},0)}
else if(store.get("tab","evenimente")==="sapt")start();
})();
