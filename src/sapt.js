/* ---------- Săptămâna: pașii pentru evenimentele din fișa săptămânii, cu bife (doar administratorul) ----------
   Ce știe aplicația se bifează singur (contract, avans, meniu ales, echipă, comandă, retur, diferență, mulțumire).
   Restul (Metro, bar, transport, print, WhatsApp…) bifează Paul. Bifele stau în privat/sapt-<fișa săptămânii>.
   Se deschide și separat, ca aplicație: adresa aplicației cu ?sapt. */
(function(){
const V=document.getElementById("v-sapt"),F=window.CPFS;
if(!V||!F)return;
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const iso=d=>d?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`:"";
const ZI=["duminică","luni","marți","miercuri","joi","vineri","sâmbătă"],LUNA=["ian","feb","mar","apr","mai","iun","iul","aug","sep","oct","nov","dec"];
const zi=d=>d?`${ZI[d.getDay()]} ${d.getDate()} ${LUNA[d.getMonth()]}`:"";
const dsKey=f=>"d-"+String(f).replace(/[^A-Za-z0-9_\-.~:@+]/g,"-").slice(0,150);
const nrm=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase().replace(/[^A-Z0-9 ]+/g," ").split(/\s+/).filter(w=>w.length>2);
const num=v=>(Math.round(v*100)/100).toLocaleString("ro-RO",{maximumFractionDigits:2});

const WEEK=[
  {k:"comanda",t:"Comanda la furnizor trimisă",h:"Se bifează singur când copiezi sau descarci comanda din Stoc."},
  {k:"metro",t:"Aprovizionare Metro: fructe, ierburi, condimente",h:"Lista e mai jos, din fișele evenimentelor."},
  {k:"premix",t:"Premixuri preparate"},
  {k:"print",t:"Print: meniuri și QR pentru toate evenimentele"},
];
const EV=[
  {g:"Înainte",k:"contract",t:"Contract semnat și avans încasat"},
  {g:"Înainte",k:"meniu",t:"Meniul ales de client"},
  {g:"Înainte",k:"echipa",t:"Echipa stabilită"},
  {g:"Înainte",k:"bar",t:"Barul",in:"ce bar mobil"},
  {g:"Înainte",k:"transport",t:"Transport",in:"mașina, cine conduce, ora plecării"},
  {g:"Înainte",k:"print",t:"Meniuri și QR printate"},
  {g:"Înainte",k:"wa",t:"Grup WhatsApp creat"},
  {g:"Înainte",k:"fisa",t:"Fișa trimisă barmanilor"},
  {g:"Înainte",k:"marfa",t:"Marfa încărcată și verificată cu fișa"},
  {g:"După",k:"retur",t:"Returul numărat"},
  {g:"După",k:"consum",t:"Consumația trimisă clientului",only:c=>c&&(c.c5===true||/consum/i.test(c.pachetTip||""))},
  {g:"După",k:"rest",t:"Diferența încasată",only:c=>!c||!c.doarMeniu},
  {g:"După",k:"thx",t:"Mulțumire și recenzie"},
];

let VECHI=false,BODY=null,D=null,ds="",CT=[],ST={checks:{},txt:{}},RET={},subs=[],stSub=null,retSub=null,started=false,saving=null;
const stRef=()=>F.fs.doc(`${F.base}/privat/sapt-${ds}`);

function load(){
  try{const e=window.__cp.evd();D=e&&e.aoa?window.__cp.parseAOA(e.aoa,e.fileName):null;const nds=e&&e.fileName?dsKey(e.fileName):"";
    if(nds!==ds){ds=nds;if(stSub)stSub();if(retSub)retSub();stSub=retSub=null;ST={checks:{},txt:{}};RET={};CH.chat=null;
      if(ds){stSub=stRef().onSnapshot(s=>{if(!saving&&!CH.busy){ST=s.exists?{checks:{},txt:{},...s.data()}:{checks:{},txt:{}};render();paintChat()}},()=>{});
        retSub=F.fs.collection(`${F.base}/retur/${ds}/events`).onSnapshot(s=>{RET={};s.forEach(d=>{const x=d.data()||{};if(Object.keys(x).length)RET[d.id]=x});render()},()=>{})}}
  }catch(x){D=null}
}
function matchC(e){
  if(e.ct)return CT.find(c=>c.id===e.ct)||null;   // legătura fermă din fișă (COD CONTRACT)
  const d=iso(e.date||(D&&D.title&&D.title.date));if(!d)return null;
  const legate=new Set(D.events.filter(x=>x.ct).map(x=>x.ct));
  const same=CT.filter(c=>c.dataEv===d&&!legate.has(c.id));if(!same.length)return null;
  const en=nrm(e.name),hit=same.find(c=>nrm((c.locatie||"")+" "+(c.nume||"")).some(x=>en.includes(x)));if(hit)return hit;
  const sameDay=D.events.filter(x=>iso(x.date||(D.title&&D.title.date))===d).length;
  return same.length===1&&sameDay===1?same[0]:null;
}
/* ce știe aplicația singură: true = făcut; text = de ce nu încă; null = nu știe (bifezi tu) */
function auto(k,e,c){
  if(k==="contract"){if(!c)return null;if(c.doarMeniu)return {ok:true,why:"fără contract (doar meniu)"};
    const s=!!(c.signedId||c.signedAt),a=!!c.avansPlatit;return s&&a?{ok:true}:{ok:false,why:[s?"":"nesemnat",a?"":"avans neîncasat"].filter(Boolean).join(", ")}}
  if(k==="meniu"&&e.menu&&e.menu.length){
    // tot meniul (implicit în fișă) nu înseamnă că s-a ales ceva anume: atunci contează alegerea clientului din portal
    let R0=[];try{R0=JSON.parse(document.getElementById("recipes-data").textContent)}catch(x){}
    const N=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().trim(),have=new Set(e.menu.map(N)),gen=R0.filter(r=>r.sec!=="");
    if(!(gen.length&&gen.every(r=>have.has(N(r.name)))&&c))return {ok:true,why:`${e.menu.length} cocktailuri în fișă`}}
  if(k==="meniu"){if(!c)return null;const m=c.portalResp&&c.portalResp.menuIds;return m&&m.length?{ok:true,why:`${m.length} cocktailuri`}:{ok:false,why:c.portalTok?"portal trimis, încă nu a ales":"portalul nu e trimis"}}
  if(k==="echipa")return e.team.length?{ok:true,why:e.team.join(", ")}:{ok:false,why:"nu e trecută în fișă"};
  if(k==="retur")return RET[e.id]?{ok:true}:null;
  if(k==="rest"){if(!c)return null;return c.restPlatit?{ok:true}:null}
  if(k==="thx"){if(!c)return null;return c.thanksAt||c.thanksSkip?{ok:true}:null}
  return null;
}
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
  const a=o.auto;const on=a&&a.ok||done(key);const lock=a&&a.ok;
  return `<label class="sp-row${on?" ok":""}"><input type="checkbox" data-sk="${esc(key)}"${on?" checked":""}${lock?" disabled":""}>
    <span><b>${esc(t)}</b>${o.in?`<input class="sp-in" data-st="${esc(key)}" value="${esc(ST.txt[key]||"")}" placeholder="${esc(o.in)}">`:""}
    ${o.del?`<button class="sp-x" data-sdt="${esc(o.del)}" aria-label="Șterge">×</button>`:""}${a&&a.why?`<small class="${a.ok?"":"sp-no"}">${lock?"✓ din aplicație · ":""}${esc(a.why)}</small>`:lock?`<small>✓ din aplicație</small>`:o.h?`<small>${esc(o.h)}</small>`:""}</span></label>`;
}
/* ce a adăugat Paul (sau asistentul) în plus: de făcut și ce a intervenit */
function extra(ev,cnt){
  const T=(ST.todo||[]).filter(x=>(x.ev||null)===ev),N=(ST.note||[]).filter(x=>(x.ev||null)===ev);let h="";
  if(T.length){h+=`<p class="sp-g">De făcut în plus</p>`;T.forEach(x=>{const key="t:"+x.id;cnt(done(key));h+=row(key,x.t,{del:x.id})})}
  if(N.length)h+=`<p class="sp-g">Ce a intervenit</p>`+N.map(x=>`<p class="sp-note">${esc(x.t)}<small>${esc(when(x.at))}</small><button class="sp-x" data-sdn="${esc(x.id)}" aria-label="Șterge">×</button></p>`).join("");
  return h;
}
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
function render(force){
  if(!started)return;
  if(!force&&document.activeElement&&V.contains(document.activeElement)&&document.activeElement.matches(".sp-in,.sr-t,.sr-d"))return;
  const S=srHTML();
  if(!D){BODY.innerHTML=S+`<div class="ev-alert">Nu e încărcată fișa săptămânii. Fă-o sau încarc-o la <b>Evenimente</b>, apoi revino.</div>`;return}
  /* doar săptămâna curentă: evenimentele dinainte de lunea asta nu se mai arată (rămân la „Vezi fișa trecută”) */
  const W=window.__cpWeek,vechi=W&&!VECHI?D.events.filter(W.old):[];
  if(W&&!VECHI&&vechi.length===D.events.length){BODY.innerHTML=`<div class="sp-card"><h3>Săptămâna asta nu ai evenimente</h3><p class="ev-file">Fișa încărcată e de săptămâna trecută. Când pui evenimentele săptămânii (Evenimentul → Eveniment nou sau Preia din calendar), pașii apar aici.</p>
    <p><button class="btn" data-spv="1">Vezi pașii săptămânii trecute</button></p></div>`+S;return}
  const evs=D.events.filter(e=>!vechi.includes(e)).sort((a,b)=>(a.date||0)-(b.date||0));
  let tot=0,ok=0;const cnt=(on)=>{tot++;if(on)ok++};
  let h="";
  /* săptămâna */
  let w=`<div class="sp-card"><h3>Pentru toată săptămâna</h3>`;
  WEEK.forEach(s=>{const key="w:"+s.k;cnt(done(key));w+=row(key,s.t,{h:s.h})});
  w+=extra(null,cnt);
  const ML=metroList();
  if(ML.length)w+=`<details class="sp-metro"><summary>Lista pentru Metro (${ML.length})</summary><ul>${ML.map(x=>`<li>${esc(x.label)}: <b>${esc([x.q?num(x.q):"",...x.txt].filter(Boolean).join(" + "))}</b></li>`).join("")}</ul><button class="btn" data-sa="metro">Copiază lista</button></details>`;
  w+=`</div>`;
  /* evenimentele */
  let ev="";
  evs.forEach(e=>{const c=matchC(e);let rows="",g="",eo=0,et=0;
    EV.forEach(s=>{if(s.only&&!s.only(c))return;const key=e.id+":"+s.k,a=auto(s.k,e,c),on=a&&a.ok||done(key);cnt(on);et++;if(on)eo++;
      if(s.g!==g){g=s.g;rows+=`<p class="sp-g">${esc(g)}</p>`}rows+=row(key,s.t,{auto:a,in:s.in})});
    rows+=extra(e.id,on=>{cnt(on);et++;if(on)eo++});
    const open=ST.open?ST.open[e.id]!==false:true;
    ev+=`<details class="sp-card sp-ev"${open?" open":""} data-se="${esc(e.id)}"><summary><span><b>${esc(e.name)}</b><small>${esc([zi(e.date),e.persons?e.persons+" pers.":"",e.time||""].filter(Boolean).join(" · "))}${c?"":" · fără contract găsit"}</small></span>
      <span class="sp-pr${eo===et?" ok":""}">${eo}/${et}</span></summary>${rows}</details>`});
  const pct=tot?Math.round(ok/tot*100):0;
  h=(VECHI?`<p class="ev-file">Vezi și săptămâna trecută · <button class="ev-link" data-spv="1">ascunde-o</button></p>`:vechi.length?`<p class="ev-file">${vechi.length} ${vechi.length===1?"eveniment de săptămâna trecută e ascuns":"evenimente de săptămâna trecută sunt ascunse"} · <button class="ev-link" data-spv="1">arată-le</button></p>`:"")+`<div class="sp-top"><div><p class="ev-sub">Săptămâna</p><p class="ev-file">${esc(D.title&&D.title.big||"")} · ${evs.length} ${evs.length===1?"eveniment":"evenimente"}</p></div>
    <div class="sp-big"><b>${pct}%</b><small>${ok} din ${tot} pași</small></div></div><div class="sp-bar"><i style="width:${pct}%"></i></div>`+S+w+ev+
    (/[?&]sapt\b/.test(location.search)?"":`<p class="ev-file sp-sep">O poți deschide și separat, ca aplicație pe telefon: <a href="${esc(location.pathname+"?sapt"+location.hash)}" target="_blank" rel="noopener">deschide doar Săptămâna</a>, apoi „Adaugă pe ecranul principal”.</p>`);
  BODY.innerHTML=h;
}
function save(){clearTimeout(saving);saving=setTimeout(async()=>{try{await stRef().set({...ST,at:new Date().toISOString()})}catch(e){window.toast&&toast("Nu s-a salvat bifa. Verifică internetul.")}saving=null},400)}
V.addEventListener("change",e=>{const sr=e.target.dataset.srk;if(sr){srDone(sr,e.target.checked);render(true);return}
  const k=e.target.dataset.sk;if(k){ST.checks={...ST.checks,[k]:e.target.checked};save();render()}});
V.addEventListener("input",e=>{const k=e.target.dataset.st;if(k){ST.txt={...ST.txt,[k]:e.target.value};const has=!!e.target.value.trim();
  if(has!==done(k)){ST.checks={...ST.checks,[k]:has};const cb=e.target.closest(".sp-row").querySelector("[data-sk]");if(cb)cb.checked=has}save()}});
V.addEventListener("focusout",e=>{if(e.target.matches(".sp-in"))setTimeout(render,50)});
V.addEventListener("toggle",e=>{const d=e.target.closest&&e.target.closest("[data-se]");if(d&&e.target===d){ST.open={...(ST.open||{}),[d.dataset.se]:d.open};save()}},true);
V.addEventListener("click",e=>{if(e.target.closest("[data-spv]")){VECHI=!VECHI;render()}
  const c=e.target.closest("[data-src]");if(c){srCat=c.dataset.src;V.querySelectorAll("[data-src]").forEach(b=>{const on=b===c;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});return}
  const x=e.target.closest("[data-srx]");if(x){e.preventDefault();SR.items=SR.items.filter(y=>y.id!==x.dataset.srx);srSave();render(true)}});
V.addEventListener("submit",e=>{if(e.target.id!=="srF")return;e.preventDefault();const t=V.querySelector("#srT"),d=V.querySelector("#srD");
  if(!srAdd(t.value,srCat,d.value))return;render(true);const n=V.querySelector("#srT");if(n)n.focus()});
V.addEventListener("click",async e=>{
  const dt=e.target.closest("[data-sdt]"),dn=e.target.closest("[data-sdn]");
  if(dt||dn){e.preventDefault();if(dt){delTodo(dt.dataset.sdt)}else{ST.note=(ST.note||[]).filter(x=>x.id!==dn.dataset.sdn)}save();render();return}
  const b=e.target.closest("[data-sa]");if(!b)return;
  if(b.dataset.sa==="metro"){try{await navigator.clipboard.writeText(metroText());toast("Lista pentru Metro e copiată.")}catch(x){toast("Nu am putut copia.")}}});
/* comanda trimisă din Stoc bifează singură pasul săptămânii */
window.__saptMark=k=>{if(!ds)load();if(!ds)return;ST.checks={...ST.checks,["w:"+k]:true};save()};

/* ---------- Chat: îi spui ce ai făcut, ce mai e de făcut, ce a intervenit; ea bifează și notează ----------
   Gemini (serviciul AI al aplicației, ca la facturi), cu funcții doar pentru Săptămâna. Conversația stă în privat/sapt-<fișa>. */
const CH={busy:false,chat:null,model:null,live:"",status:""};
const rid=()=>Date.now().toString(36).slice(-5)+Math.random().toString(36).slice(2,5);
function delTodo(id){ST.todo=(ST.todo||[]).filter(x=>x.id!==id);const c={...ST.checks};delete c["t:"+id];ST.checks=c}
function evById(id){return D&&id?D.events.find(e=>e.id===id):null}
const srStare=()=>SR.items.map(x=>({id:"s:"+x.id,pas:x.t,categorie:x.cat,...(x.zi?{pana_la:x.zi}:{}),facut:!!x.done}));
function stare(){
  if(!D)return {saptamana:"",fara_fisa:"Nu e încărcată fișa săptămânii; merge doar lista De făcut (pregătire și depozit).",de_facut_pregatire_depozit:srStare()};
  const step=(id,t,a,extra)=>({id,pas:t,facut:!!(a&&a.ok)||done(id),...(a&&a.ok?{automat:true}:{}),...(a&&a.why?{detaliu:a.why}:{}),...(ST.txt[id]?{text:ST.txt[id]}:{}),...extra});
  const ex=ev=>({de_facut:(ST.todo||[]).filter(x=>(x.ev||null)===ev).map(x=>({id:"t:"+x.id,pas:x.t,facut:done("t:"+x.id)})),
    a_intervenit:(ST.note||[]).filter(x=>(x.ev||null)===ev).map(x=>({id:"n:"+x.id,text:x.t,cand:when(x.at)}))});
  return {saptamana:D.title&&D.title.big||"",de_facut_pregatire_depozit:srStare(),
    pentru_toata_saptamana:{pasi:WEEK.map(s=>step("w:"+s.k,s.t)),...ex(null)},
    evenimente:D.events.slice().sort((a,b)=>(a.date||0)-(b.date||0)).map(e=>{const c=matchC(e);
      return {eveniment_id:e.id,nume:e.name,zi:zi(e.date),ora:e.time||"",persoane:e.persons||"",echipa:e.team,contract_gasit:!!c,
        pasi:EV.filter(s=>!s.only||s.only(c)).map(s=>step(e.id+":"+s.k,s.t,auto(s.k,e,c),s.in?{se_completeaza_cu_text:s.in}:{})),...ex(e.id)}}),
    lista_metro:metroList().map(x=>`${x.label}: ${[x.q?num(x.q):"",...x.txt].filter(Boolean).join(" + ")}`)};
}
function lockedWhy(id){
  const m=/^(.+):([a-z]+)$/.exec(id);if(!m||m[1]==="w"||m[1]==="t")return null;const e=evById(m[1]);if(!e)return null;
  const a=auto(m[2],e,matchC(e));return a&&a.ok?"se bifează singur din aplicație":null;
}
const okId=id=>/^s:/.test(id)?SR.items.some(x=>"s:"+x.id===id):/^t:/.test(id)?(ST.todo||[]).some(x=>"t:"+x.id===id):/^w:/.test(id)?WEEK.some(s=>"w:"+s.k===id):(()=>{const m=/^(.+):([a-z]+)$/.exec(id);return !!(m&&evById(m[1])&&EV.some(s=>s.k===m[2]))})();
const TOOLS={
  stare,
  bifeaza({pasi,facut}){const L=[].concat(pasi||[]).map(String),ok=[],nu=[];const f=facut!==false;
    L.forEach(id=>{if(!okId(id)){nu.push({id,motiv:"nu există; cheamă stare pentru id-uri"});return}
      if(/^s:/.test(id)){srDone(id.slice(2),f);ok.push(id);return}
      const w=lockedWhy(id);if(w&&!f){nu.push({id,motiv:w+", nu se poate debifa de aici"});return}
      if(w){ok.push(id);return}
      ST.checks={...ST.checks,[id]:f};ok.push(id)});
    save();render();return {ok:true,bifate:f?ok:[],debifate:f?[]:ok,...(nu.length?{nereusite:nu}:{})}},
  completeaza({id,text}){if(!/:(bar|transport)$/.test(String(id))||!okId(id))return {eroare:"Doar pașii Bar și Transport se completează cu text."};
    const t=String(text||"").trim();ST.txt={...ST.txt,[id]:t};ST.checks={...ST.checks,[id]:!!t};save();render();return {ok:true}},
  adauga_de_facut({text,eveniment_id,categorie,pana_la}){const t=String(text||"").trim();if(!t)return {eroare:"Ce anume?"};
    if(!eveniment_id){const x=srAdd(t,categorie,/^\d{4}-\d{2}-\d{2}$/.test(String(pana_la||""))?pana_la:"");render();return {ok:true,id:"s:"+x.id,lista:"De făcut: pregătire și depozit"}}
    if(!evById(eveniment_id))return {eroare:"Nu găsesc evenimentul; cheamă stare."};
    const x={id:rid(),t,ev:eveniment_id||null,at:new Date().toISOString()};ST.todo=[...(ST.todo||[]),x];save();render();return {ok:true,id:"t:"+x.id}},
  noteaza({text,eveniment_id}){const t=String(text||"").trim();if(!t)return {eroare:"Ce să notez?"};
    if(eveniment_id&&!evById(eveniment_id))return {eroare:"Nu găsesc evenimentul; cheamă stare."};
    const x={id:rid(),t,ev:eveniment_id||null,at:new Date().toISOString()};ST.note=[...(ST.note||[]),x];save();render();return {ok:true,id:"n:"+x.id}},
  sterge({id}){id=String(id||"");if(/^s:/.test(id)){if(!okId(id))return {eroare:"Nu există."};SR.items=SR.items.filter(x=>"s:"+x.id!==id);srSave();render();return {ok:true}}
    if(/^t:/.test(id)){if(!okId(id))return {eroare:"Nu există."};delTodo(id.slice(2))}
    else if(/^n:/.test(id)){const n=(ST.note||[]).length;ST.note=(ST.note||[]).filter(x=>"n:"+x.id!==id);if(ST.note.length===n)return {eroare:"Nu există."}}
    else return {eroare:"Se pot șterge doar pașii adăugați în plus (s:… sau t:…) și notițele (n:…)."};save();render();return {ok:true}}
};
const P=(type,description,extra)=>({type,description,...extra});
const DECL=[
  {name:"stare",description:"Tot ce e în Săptămâna: pașii pe săptămână și pe fiecare eveniment (id, făcut sau nu, dacă e automat), ce e de făcut în plus, ce a intervenit, lista Metro. Cheam-o înainte să bifezi, ca să ai id-urile.",parameters:P("object","",{properties:{}})},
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
Ții lista de pași pentru evenimentele săptămânii (secțiunea Săptămâna din aplicație). Paul îți scrie ca unui coleg: ce a făcut, ce mai e de făcut, ce a intervenit.
Reguli:
- Răspunzi DOAR în română, scurt și direct (una-trei propoziții), fără markdown și fără emoji.
- Înainte să schimbi ceva, chemi stare ca să ai id-urile; nu inventa pași, evenimente sau date.
- „Am făcut / am trimis / am luat / e gata …” = bifeaza pașii potriviți (pot fi mai mulți, la mai multe evenimente). Dacă nu există un pas potrivit, adaugi unul cu adauga_de_facut și îl bifezi.
- „Trebuie să… / mai am de… / nu uita…” = adauga_de_facut: la evenimentul despre care e vorba; dacă nu ține de un eveniment anume (depozit, curățenie, cumpărături, pregătiri generale), fără eveniment_id, cu categoria potrivită și cu pana_la dacă Paul zice o zi.
- „A intervenit / s-a schimbat / clientul a zis / a apărut o problemă…” = noteaza la evenimentul respectiv; dacă din asta rezultă ceva de făcut, adaugi și pasul.
- Bar și Transport se completează cu text (completeaza).
- Pașii automați (contract, meniu, echipă, retur, diferență, mulțumire, comanda) se bifează singuri din aplicație; dacă Paul zice că i-a făcut dar nu sunt bifați, îi spui ce lipsește în aplicație (de ex. contractul nesemnat sau avansul nemarcat).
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
  V.prepend(CHAT);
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
/* pentru ecranul „Azi”: ce pași lipsesc la evenimentele din fișa săptămânii (înainte de eveniment: pașii „Înainte”; după: pașii „După”) */
window.__saptTodo=()=>{
  if(!F.isAdmin)return null;if(!started)start();load();if(!D)return null;
  const azi=iso(new Date()),out=[];
  D.events.slice().sort((a,b)=>(a.date||0)-(b.date||0)).forEach(e=>{const c=matchC(e),d=iso(e.date||(D.title&&D.title.date)),dupa=d&&d<azi;
    const lipsa=EV.filter(s=>(s.g==="După")===!!dupa&&(!s.only||s.only(c))).filter(s=>{const a=auto(s.k,e,c);return !(a&&a.ok)&&!done(e.id+":"+s.k)}).map(s=>s.t);
    if(lipsa.length)out.push({id:e.id,name:e.name,date:d,dupa:!!dupa,lipsa})});
  const week=WEEK.filter(s=>!done("w:"+s.k)).map(s=>s.t);
  return {evs:out,week,title:D.title&&D.title.big||""};
};
function start(){if(!F.isAdmin){V.innerHTML=`<p class="ev-file">Doar administratorul vede Săptămâna.</p>`;return}
  if(!started){started=true;buildChat();BODY=document.createElement("div");V.appendChild(BODY);subs.push(F.fs.collection(`${F.base}/contracte`).onSnapshot(s=>{CT=s.docs.map(d=>({...d.data(),id:d.id}));render()},()=>{}))}
  srStart();load();render();paintChat()}
document.querySelectorAll("nav.tabs button").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.view==="sapt")start()}));
window.__saptRefresh=()=>{if(started){load();render()}};
if(/[?&]sapt\b/.test(location.search)){document.documentElement.classList.add("only-sapt");const ml=document.querySelector('link[rel="manifest"]');if(ml)ml.href="saptamana.webmanifest";document.title="Săptămâna · Cocktail Philosophy";const at=document.querySelector('meta[name="apple-mobile-web-app-title"]');if(at)at.content="Săptămâna";const b=document.querySelector('nav.tabs button[data-view="sapt"]');if(b)setTimeout(()=>{b.click()},0)}
else if(store.get("tab","evenimente")==="sapt")start();
})();
