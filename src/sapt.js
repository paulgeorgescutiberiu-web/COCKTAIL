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

let D=null,ds="",CT=[],ST={checks:{},txt:{}},RET={},subs=[],stSub=null,retSub=null,started=false,saving=null;
const stRef=()=>F.fs.doc(`${F.base}/privat/sapt-${ds}`);

function load(){
  try{const e=window.__cp.evd();D=e&&e.aoa?window.__cp.parseAOA(e.aoa,e.fileName):null;const nds=e&&e.fileName?dsKey(e.fileName):"";
    if(nds!==ds){ds=nds;if(stSub)stSub();if(retSub)retSub();stSub=retSub=null;ST={checks:{},txt:{}};RET={};
      if(ds){stSub=stRef().onSnapshot(s=>{if(!saving){ST=s.exists?{checks:{},txt:{},...s.data()}:{checks:{},txt:{}};render()}},()=>{});
        retSub=F.fs.collection(`${F.base}/retur/${ds}/events`).onSnapshot(s=>{RET={};s.forEach(d=>{const x=d.data()||{};if(Object.keys(x).length)RET[d.id]=x});render()},()=>{})}}
  }catch(x){D=null}
}
function matchC(e){
  const d=iso(e.date||(D&&D.title&&D.title.date));if(!d)return null;
  const same=CT.filter(c=>c.dataEv===d);if(!same.length)return null;
  const en=nrm(e.name),hit=same.find(c=>nrm((c.locatie||"")+" "+(c.nume||"")).some(x=>en.includes(x)));if(hit)return hit;
  const sameDay=D.events.filter(x=>iso(x.date||(D.title&&D.title.date))===d).length;
  return same.length===1&&sameDay===1?same[0]:null;
}
/* ce știe aplicația singură: true = făcut; text = de ce nu încă; null = nu știe (bifezi tu) */
function auto(k,e,c){
  if(k==="contract"){if(!c)return null;if(c.doarMeniu)return {ok:true,why:"fără contract (doar meniu)"};
    const s=!!(c.signedId||c.signedAt),a=!!c.avansPlatit;return s&&a?{ok:true}:{ok:false,why:[s?"":"nesemnat",a?"":"avans neîncasat"].filter(Boolean).join(", ")}}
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
    ${a&&a.why?`<small class="${a.ok?"":"sp-no"}">${lock?"✓ din aplicație · ":""}${esc(a.why)}</small>`:lock?`<small>✓ din aplicație</small>`:o.h?`<small>${esc(o.h)}</small>`:""}</span></label>`;
}
function render(){
  if(!started)return;
  if(document.activeElement&&V.contains(document.activeElement)&&document.activeElement.matches(".sp-in"))return;
  if(!D){V.innerHTML=`<div class="ev-alert">Nu e încărcată fișa săptămânii. Fă-o sau încarc-o la <b>Evenimente</b>, apoi revino.</div>`;return}
  const evs=D.events.slice().sort((a,b)=>(a.date||0)-(b.date||0));
  let tot=0,ok=0;const cnt=(on)=>{tot++;if(on)ok++};
  let h="";
  /* săptămâna */
  let w=`<div class="sp-card"><h3>Pentru toată săptămâna</h3>`;
  WEEK.forEach(s=>{const key="w:"+s.k;cnt(done(key));w+=row(key,s.t,{h:s.h})});
  const ML=metroList();
  if(ML.length)w+=`<details class="sp-metro"><summary>Lista pentru Metro (${ML.length})</summary><ul>${ML.map(x=>`<li>${esc(x.label)}: <b>${esc([x.q?num(x.q):"",...x.txt].filter(Boolean).join(" + "))}</b></li>`).join("")}</ul><button class="btn" data-sa="metro">Copiază lista</button></details>`;
  w+=`</div>`;
  /* evenimentele */
  let ev="";
  evs.forEach(e=>{const c=matchC(e);let rows="",g="",eo=0,et=0;
    EV.forEach(s=>{if(s.only&&!s.only(c))return;const key=e.id+":"+s.k,a=auto(s.k,e,c),on=a&&a.ok||done(key);cnt(on);et++;if(on)eo++;
      if(s.g!==g){g=s.g;rows+=`<p class="sp-g">${esc(g)}</p>`}rows+=row(key,s.t,{auto:a,in:s.in})});
    const open=ST.open?ST.open[e.id]!==false:true;
    ev+=`<details class="sp-card sp-ev"${open?" open":""} data-se="${esc(e.id)}"><summary><span><b>${esc(e.name)}</b><small>${esc([zi(e.date),e.persons?e.persons+" pers.":"",e.time||""].filter(Boolean).join(" · "))}${c?"":" · fără contract găsit"}</small></span>
      <span class="sp-pr${eo===et?" ok":""}">${eo}/${et}</span></summary>${rows}</details>`});
  const pct=tot?Math.round(ok/tot*100):0;
  h=`<div class="sp-top"><div><p class="ev-sub">Săptămâna</p><p class="ev-file">${esc(D.title&&D.title.big||"")} · ${evs.length} ${evs.length===1?"eveniment":"evenimente"}</p></div>
    <div class="sp-big"><b>${pct}%</b><small>${ok} din ${tot} pași</small></div></div><div class="sp-bar"><i style="width:${pct}%"></i></div>`+w+ev+
    (/[?&]sapt\b/.test(location.search)?"":`<p class="ev-file sp-sep">O poți deschide și separat, ca aplicație pe telefon: <a href="${esc(location.pathname+"?sapt"+location.hash)}" target="_blank" rel="noopener">deschide doar Săptămâna</a>, apoi „Adaugă pe ecranul principal”.</p>`);
  V.innerHTML=h;
}
function save(){clearTimeout(saving);saving=setTimeout(async()=>{try{await stRef().set({...ST,at:new Date().toISOString()})}catch(e){window.toast&&toast("Nu s-a salvat bifa. Verifică internetul.")}saving=null},400)}
V.addEventListener("change",e=>{const k=e.target.dataset.sk;if(k){ST.checks={...ST.checks,[k]:e.target.checked};save();render()}});
V.addEventListener("input",e=>{const k=e.target.dataset.st;if(k){ST.txt={...ST.txt,[k]:e.target.value};const has=!!e.target.value.trim();
  if(has!==done(k)){ST.checks={...ST.checks,[k]:has};const cb=e.target.closest(".sp-row").querySelector("[data-sk]");if(cb)cb.checked=has}save()}});
V.addEventListener("focusout",e=>{if(e.target.matches(".sp-in"))setTimeout(render,50)});
V.addEventListener("toggle",e=>{const d=e.target.closest&&e.target.closest("[data-se]");if(d&&e.target===d){ST.open={...(ST.open||{}),[d.dataset.se]:d.open};save()}},true);
V.addEventListener("click",async e=>{const b=e.target.closest("[data-sa]");if(!b)return;
  if(b.dataset.sa==="metro"){try{await navigator.clipboard.writeText(metroText());toast("Lista pentru Metro e copiată.")}catch(x){toast("Nu am putut copia.")}}});
/* comanda trimisă din Stoc bifează singură pasul săptămânii */
window.__saptMark=k=>{if(!ds)load();if(!ds)return;ST.checks={...ST.checks,["w:"+k]:true};save()};
function start(){if(!F.isAdmin){V.innerHTML=`<p class="ev-file">Doar administratorul vede Săptămâna.</p>`;return}
  if(!started){started=true;subs.push(F.fs.collection(`${F.base}/contracte`).onSnapshot(s=>{CT=s.docs.map(d=>({...d.data(),id:d.id}));render()},()=>{}))}
  load();render()}
document.querySelectorAll("nav.tabs button").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.view==="sapt")start()}));
window.__saptRefresh=()=>{if(started){load();render()}};
if(/[?&]sapt\b/.test(location.search)){document.documentElement.classList.add("only-sapt");const b=document.querySelector('nav.tabs button[data-view="sapt"]');if(b)setTimeout(()=>{b.click()},0)}
else if(store.get("tab","evenimente")==="sapt")start();
})();
