
(function(){
const HEAD = '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>Cocktail Philosophy · Rețetar și evenimente</title>\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Anton&family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600;700&display=swap" rel="stylesheet">\n<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"><\/script>\n';
const shell = document.getElementById("shell");
document.body.insertBefore(shell.content.cloneNode(true), shell);

let R = JSON.parse(document.getElementById("recipes-data").textContent);
let EVD = (()=>{try{return JSON.parse(document.getElementById("events-data").textContent)}catch(e){return null}})();
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const store = {
  get(k,d){try{const v=localStorage.getItem("cp-"+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem("cp-"+k,JSON.stringify(v))}catch(e){}}
};
const sess = {
  get(k){try{return sessionStorage.getItem("cp-"+k)}catch(e){return null}},
  set(k,v){try{v==null?sessionStorage.removeItem("cp-"+k):sessionStorage.setItem("cp-"+k,v)}catch(e){}}
};
const UNITS = ["ml","buc","wedges","pepenași","felii","top","stropi","după gust"];
const NOQ = ["top","stropi","după gust"];
const KINDS = {spirit:"Spirtoase",premix:"Premixuri",juice:"Sucuri",fruit:"Fructe",other:"Altele"};
const fmt = n => (Math.round(n*10)/10).toLocaleString("ro-RO");
const cap = s => s.charAt(0).toUpperCase()+s.slice(1);
function qty(i,n){
  if(i.q===null || NOQ.includes(i.u)) return cap(i.u||"după gust");
  const v=i.q*n;
  if(i.u==="ml") return fmt(v)+" ml";
  if(i.u==="buc") return (v===0.5?"½":fmt(v))+" buc";
  return fmt(v)+" "+i.u;
}
function stepHTML(s){const m=String(s).match(/^([^:]{1,24}):\s*(.*)$/);return m?`<strong>${esc(m[1])}:</strong> ${esc(m[2])}`:esc(s)}
function glassHTML(g){
  if(g==="glob") return `<div class="glass"><svg><use href="#g-glob"/></svg>Pahar glob</div>`;
  if(g==="jar") return `<div class="glass"><svg><use href="#g-jar"/></svg>Pahar borcănaș</div>`;
  if(g==="both") return `<div class="glass"><svg><use href="#g-glob"/></svg><svg><use href="#g-jar"/></svg>Glob sau borcănaș</div>`;
  return "";
}
const nameHTML = r => esc(r.name)+(r.zero?` <span class="zero">0%</span>`:"");
let toastT;
function toast(msg){const t=$("#toast");t.textContent=msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,4200)}

/* ---------- Saving ---------- */
let art = undefined, readOnly = false;
const artReady = (async()=>{
  try{ if(!window.claude || !window.claude.use) return null; return await window.claude.use("artifact"); }catch(e){ return null; }
})();
artReady.then(async a=>{
  art=a;
  if(!a){
    const local=store.get("recipes",null);
    if(Array.isArray(local)){R=local;refreshAll()}
    $("#localNotice").hidden=false;
    return;
  }
  try{
    const u=await window.claude.use("user");
    if(u && (await u.canEdit())===false) setReadOnly();
  }catch(e){}
});
function setReadOnly(){readOnly=true;document.body.classList.add("readonly")}
function buildHTML(list,ev){
  const json=JSON.stringify(list).replace(/</g,"\\u003c");
  const evj=JSON.stringify(ev===undefined?EVD:ev).replace(/</g,"\\u003c");
  return "<!DOCTYPE html>\n<html lang=\"ro\">\n<head>\n"+HEAD+
    "<style id=\"css\">"+document.getElementById("css").textContent+"</style>\n</head>\n<body>\n"+
    "<template id=\"shell\">"+shell.innerHTML+"</template>\n"+
    "<script id=\"recipes-data\" type=\"application/json\">"+json+"<\/script>\n"+
    "<script id=\"events-data\" type=\"application/json\">"+evj+"<\/script>\n"+
    "<script id=\"app\">"+document.getElementById("app").textContent+"<\/script>\n</body>\n</html>\n";
}
async function persist(next, openId, okMsg){
  const a = await artReady;
  if(!a){
    R=next;store.set("recipes",R);refreshAll();
    if(openId) openRecipe(openId); else closeSheet();
    toast(okMsg+" (doar în acest browser)");
    return true;
  }
  const attempt = () => a.publish(buildHTML(next));
  sess.set("open",openId||"");sess.set("okmsg",okMsg);
  try{ await attempt(); }
  catch(e){
    let code=e&&e.code;
    if(code==="upstream_error"){ await new Promise(r=>setTimeout(r,800+Math.random()*900)); try{await attempt();code=null}catch(e2){code=e2&&e2.code||"upstream_error"} }
    if(code){
      sess.set("open",null);sess.set("okmsg",null);
      if(code==="conflict") toast("Altcineva a salvat o versiune mai nouă. Pagina se reîncarcă; refă modificarea după aceea.");
      else if(["not_writer","not_granted","consent_required","capability_disabled","capability_removed","not_declared"].includes(code)){setReadOnly();toast("Poți vedea rețetele, dar nu ai drept să le modifici.");closeSheet()}
      else if(code==="rate_limited") toast("Prea multe salvări într-un timp scurt. Încearcă din nou peste un minut.");
      else if(code==="too_large") toast("Rețetarul a depășit dimensiunea maximă și nu a fost salvat.");
      else toast("Salvarea nu a reușit. Încearcă din nou.");
      return false;
    }
  }
  R=next;refreshAll();
  return true;
}

/* ---------- Tabs & theme ---------- */
document.querySelectorAll("nav.tabs button").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll("nav.tabs button").forEach(x=>x.setAttribute("aria-selected",x===b));
  document.querySelectorAll(".view").forEach(v=>v.hidden=v.id!=="v-"+b.dataset.view);
  store.set("tab",b.dataset.view);
}));
{const t=store.get("tab","evenimente");const b=document.querySelector(`nav.tabs button[data-view="${t}"]`);if(b)b.click();}
const themes=[null,"light","dark"],tlabel={null:"Temă: auto",light:"Temă: luminoasă",dark:"Temă: întunecată"};
let theme=store.get("theme",null);
function applyTheme(){theme?document.documentElement.setAttribute("data-theme",theme):document.documentElement.removeAttribute("data-theme");$("#themeBtn").textContent=tlabel[theme]}
$("#themeBtn").onclick=()=>{theme=themes[(themes.indexOf(theme)+1)%3];store.set("theme",theme);applyTheme()};
applyTheme();

/* ---------- List ---------- */
let filter="all";
function renderList(){
  const q=$("#q").value.trim().toLowerCase();
  const items=R.filter(r=>filter==="all"||(filter==="zero")===!!r.zero)
    .filter(r=>!q||[r.name,r.base,r.tech,...r.ing.map(i=>i.n)].join(" ").toLowerCase().includes(q));
  $("#list").innerHTML=items.length?items.map(r=>{
    const pm=r.ing.find(i=>i.k==="premix");
    return `<li><button class="row" type="button" data-id="${esc(r.id)}">
      <span class="rname">${nameHTML(r)}</span>
      <span class="rmeta">${[r.base,pm&&pm.n].filter(Boolean).map(esc).join(" · ")}</span>
      <span class="rtech">${r.tech?`<span class="chip tech">${esc(r.tech)}</span>`:""}${r.zero?'<span class="chip nz">Zero-proof</span>':""}</span>
    </button></li>`}).join(""):`<li class="empty">Niciun cocktail nu se potrivește căutării.</li>`;
}
$("#q").addEventListener("input",renderList);
document.querySelectorAll(".seg button").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.f;document.querySelectorAll(".seg button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderList()}));
$("#list").addEventListener("click",e=>{const b=e.target.closest(".row");if(b)openRecipe(b.dataset.id,b)});
$("#newBtn").addEventListener("click",e=>{lastFocus=e.currentTarget;openEditor(null)});

/* ---------- Detail ---------- */
let current=null,servings=1,lastFocus=null;
function showSheet(){$("#sheet").hidden=false;document.body.style.overflow="hidden";$("#panel").scrollTop=0}
function closeSheet(){$("#sheet").hidden=true;document.body.style.overflow="";if(lastFocus&&document.contains(lastFocus))lastFocus.focus()}
function openRecipe(id,from){const r=R.find(x=>x.id===id);if(!r)return;current=r;servings=1;if(from)lastFocus=from;renderDetail();showSheet();$("#panel .close").focus()}
function renderDetail(){
  const r=current;
  $("#panel").className="panel"+(r.zero?" nz":"");
  $("#panel").innerHTML=`
    <div class="phead"><h2 class="pname display" id="pname">${nameHTML(r)}</h2>
      <div class="pactions"><button class="btn edit-only" type="button" data-act="edit">Editează</button><button class="close" type="button" aria-label="Închide" data-act="close">×</button></div></div>
    ${glassHTML(r.glass)}
    <div class="servings"><span>Porții</span>
      <div class="stepper"><button type="button" data-d="-1" aria-label="Mai puține porții">−</button><output>${servings}</output><button type="button" data-d="1" aria-label="Mai multe porții">+</button></div></div>
    <div class="cols">
      <section class="box ing"><h3>Ingrediente</h3><div class="in"><ul class="ings">
        ${r.ing.map(i=>`<li><span class="q">${esc(qty(i,servings))}</span><span>${esc(i.n)}</span></li>`).join("")}
      </ul></div></section>
      <section class="box met"><h3>Metodă de preparare</h3><div class="in">
        ${r.tech?`<p class="techline">Tehnică: <b>${esc(r.tech)}</b></p>`:""}
        <ol class="steps">${r.steps.map(s=>`<li>${stepHTML(s)}</li>`).join("")}</ol></div></section>
      <section class="box gar"><h3>Garnish</h3><div class="in">${r.garnish.map(g=>`<p>${esc(g)}</p>`).join("")}</div></section>
    </div>`;
}

/* ---------- Editor ---------- */
let editing=null;
const opt=(v,l,sel)=>`<option value="${esc(v)}"${v===sel?" selected":""}>${esc(l)}</option>`;
function ingRow(i){
  i=i||{q:null,u:"ml",n:"",k:"juice"};const noq=NOQ.includes(i.u);
  return `<div class="erow ing-row">
    <input class="f-q" type="number" min="0" step="any" inputmode="decimal" aria-label="Cantitate" value="${i.q===null||noq?"":i.q}"${noq?" disabled":""}>
    <select class="f-u" aria-label="Unitate">${UNITS.map(u=>opt(u,u,i.u)).join("")}</select>
    <input class="f-n" type="text" aria-label="Ingredient" placeholder="Ingredient" value="${esc(i.n)}">
    <select class="f-k" aria-label="Categorie în necesar">${Object.entries(KINDS).map(([k,l])=>opt(k,l,i.k||"other")).join("")}</select>
    <button class="x" type="button" data-act="rm" aria-label="Elimină">×</button></div>`;
}
const txtRow=(v,ph)=>`<div class="erow txt-row"><input type="text" value="${esc(v||"")}" placeholder="${esc(ph)}" aria-label="${esc(ph)}"><button class="x" type="button" data-act="rm" aria-label="Elimină">×</button></div>`;
function openEditor(r){
  editing=r?r.id:null;
  r=r||{name:"",zero:false,base:"",glass:"",tech:"",ing:[],steps:[],garnish:[]};
  $("#panel").className="panel";
  $("#panel").innerHTML=`<div class="editor">
    <div class="phead"><h2 class="display" id="pname">${editing?"Editează rețeta":"Rețetă nouă"}</h2>
      <button class="close" type="button" aria-label="Închide" data-act="cancel">×</button></div>
    <p class="err" id="ferr"></p>
    <div class="fgrid">
      <label class="field">Nume<input type="text" id="f-name" value="${esc(r.name)}"></label>
      <label class="field">Bază<input type="text" id="f-base" value="${esc(r.base)}" placeholder="ex. Gin"></label>
      <label class="field">Tehnică<input type="text" id="f-tech" value="${esc(r.tech)}" placeholder="ex. Shake"></label>
      <label class="field">Pahar<select id="f-glass">${opt("","Nespecificat",r.glass||"")}${opt("glob","Glob",r.glass)}${opt("jar","Borcănaș",r.glass)}${opt("both","Glob sau borcănaș",r.glass)}</select></label>
      <label class="check" style="align-self:end;padding-bottom:10px"><input type="checkbox" id="f-zero"${r.zero?" checked":""}> Fără alcool (0%)</label>
    </div>
    <fieldset class="fset"><legend>Ingrediente</legend>
      <p class="hint">„Top”, „stropi” și „după gust” nu au cantitate.</p>
      <div id="f-ing">${r.ing.map(ingRow).join("")}</div>
      <button class="add" type="button" data-act="add-ing">Adaugă ingredient</button></fieldset>
    <fieldset class="fset"><legend>Pași de preparare</legend>
      <p class="hint">Scrie „Muddle: …” ca prima parte să apară îngroșată.</p>
      <div id="f-steps">${r.steps.map(s=>txtRow(s,"Pas")).join("")}</div>
      <button class="add" type="button" data-act="add-step">Adaugă pas</button></fieldset>
    <fieldset class="fset"><legend>Pe meniul clienților</legend>
      <p class="hint">Apare pe site, în portalul clientului și pe pagina de la bar.</p>
      <div class="fgrid">
        <label class="field">Secțiune<select id="f-sec">${(sv=>opt("","Nu apare pe meniu",sv)+opt("sig","Signature",sv)+opt("cls","Classics",sv)+opt("zero","Zero-proof signature",sv))(r.sec??(r.zero?"zero":"cls"))}</select></label>
        <label class="field">Gust<input type="text" id="f-gust" value="${esc(r.gust||"")}" placeholder="ex. floral · fructat"></label>
      </div>
      <label class="field">Ingrediente pe meniu<input type="text" id="f-ingm" value="${esc(r.ingM||"")}" placeholder="ex. gin, lychee, lămâie, sirop de soc"></label>
      <label class="field">Descriere scurtă<input type="text" id="f-desc" value="${esc(r.desc||"")}" placeholder="ex. Flori de soc și lychee, ușor acrișor."></label></fieldset>
    <fieldset class="fset"><legend>Garnish</legend>
      <div id="f-gar">${r.garnish.map(g=>txtRow(g,"Garnish")).join("")}</div>
      <button class="add" type="button" data-act="add-gar">Adaugă garnish</button></fieldset>
    <div class="ebar">
      <div class="grp">${editing?`<button class="btn danger" type="button" data-act="del">Șterge rețeta</button>`:""}</div>
      <div class="grp"><button class="btn" type="button" data-act="cancel">Renunță</button><button class="btn primary" type="button" data-act="save">Salvează</button></div>
    </div></div>`;
  if(!r.ing.length) $("#f-ing").insertAdjacentHTML("beforeend",ingRow());
  if(!r.steps.length) $("#f-steps").insertAdjacentHTML("beforeend",txtRow("","Pas"));
  if(!r.garnish.length) $("#f-gar").insertAdjacentHTML("beforeend",txtRow("","Garnish"));
  showSheet();$("#f-name").focus();
}
function slug(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"reteta"}
function readForm(){
  const name=$("#f-name").value.trim();
  if(!name) return {error:"Scrie numele cocktailului."};
  const ing=[...document.querySelectorAll("#f-ing .ing-row")].map(row=>{
    const u=row.querySelector(".f-u").value,n=row.querySelector(".f-n").value.trim(),k=row.querySelector(".f-k").value;
    const raw=row.querySelector(".f-q").value.replace(",",".");const q=NOQ.includes(u)||raw===""?null:parseFloat(raw);
    return {q:Number.isFinite(q)?q:null,u:q===null&&!NOQ.includes(u)?"după gust":u,n,k};
  }).filter(i=>i.n);
  if(!ing.length) return {error:"Adaugă cel puțin un ingredient."};
  const texts=sel=>[...document.querySelectorAll(sel+" input")].map(x=>x.value.trim()).filter(Boolean);
  let id=editing;
  if(!id){id=slug(name);let n=2,b=id;while(R.some(r=>r.id===id))id=b+"-"+n++;}
  return {rec:{id,name,zero:$("#f-zero").checked,base:$("#f-base").value.trim(),glass:$("#f-glass").value,tech:$("#f-tech").value.trim(),ing,steps:texts("#f-steps"),garnish:texts("#f-gar"),
    sec:$("#f-sec").value,gust:$("#f-gust").value.trim(),ingM:$("#f-ingm").value.trim(),desc:$("#f-desc").value.trim()}};
}
async function withBusy(btn,fn){const all=[...document.querySelectorAll("#panel .ebar .btn")];all.forEach(b=>b.disabled=true);const t=btn.textContent;btn.textContent="Se salvează…";try{await fn()}finally{if(document.contains(btn)){all.forEach(b=>b.disabled=false);btn.textContent=t}}}

$("#panel").addEventListener("click",async e=>{
  const d=e.target.closest("[data-d]");
  if(d){servings=Math.max(1,Math.min(50,servings+ +d.dataset.d));renderDetail();return}
  const b=e.target.closest("[data-act]");if(!b)return;
  const act=b.dataset.act;
  if(act==="close")return closeSheet();
  if(act==="edit")return openEditor(current);
  if(act==="cancel"){const id=editing;editing=null;return id&&R.find(r=>r.id===id)?openRecipe(id):closeSheet()}
  if(act==="rm"){b.closest(".erow").remove();return}
  if(act==="add-ing"){$("#f-ing").insertAdjacentHTML("beforeend",ingRow());$("#f-ing .ing-row:last-child .f-q").focus();return}
  if(act==="add-step"){$("#f-steps").insertAdjacentHTML("beforeend",txtRow("","Pas"));$("#f-steps .erow:last-child input").focus();return}
  if(act==="add-gar"){$("#f-gar").insertAdjacentHTML("beforeend",txtRow("","Garnish"));$("#f-gar .erow:last-child input").focus();return}
  if(act==="save"){
    const f=readForm();if(f.error){$("#ferr").textContent=f.error;$("#panel").scrollTop=0;return}
    const next=editing?R.map(r=>r.id===editing?f.rec:r):[...R,f.rec];
    await withBusy(b,async()=>{const ok=await persist(next,f.rec.id,"Rețeta a fost salvată.");if(ok&&!$("#sheet").hidden&&R.some(r=>r.id===f.rec.id)){editing=null;openRecipe(f.rec.id)}});
    return;
  }
  if(act==="del"){
    if(!b.classList.contains("armed")){b.classList.add("armed");b.textContent="Confirmă ștergerea";setTimeout(()=>{if(document.contains(b)){b.classList.remove("armed");b.textContent="Șterge rețeta"}},4000);return}
    const id=editing;
    await withBusy(b,async()=>{const ok=await persist(R.filter(r=>r.id!==id),"","Rețeta a fost ștearsă.");if(ok){editing=null;closeSheet()}});
  }
});
$("#panel").addEventListener("change",e=>{
  if(e.target.classList.contains("f-u")){const q=e.target.closest(".ing-row").querySelector(".f-q");const no=NOQ.includes(e.target.value);q.disabled=no;if(no)q.value=""}
});
$("#sheet").addEventListener("click",e=>{if(e.target.id==="sheet"&&!editing&&!document.querySelector("#panel .editor"))closeSheet()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#sheet").hidden&&!document.querySelector("#panel .editor"))closeSheet()});

function refreshAll(){renderList();if(window.__evRefresh)window.__evRefresh()}
refreshAll();

/* ---------- Evenimente (din Excelul centralizator) ---------- */
(function(){
const CATS=[{id:"echip",name:"Echipament bar"},{id:"scule",name:"Scule și consumabile"},{id:"garnish",name:"Gheață, fructe, ierburi și condimente"},
  {id:"premix",name:"Premixuri cocktail"},{id:"soft",name:"Soft și mixere"},{id:"alcool",name:"Alcool"},{id:"altele",name:"Altele"}];
const QTY_CATS=["garnish","premix","soft","alcool","altele"];
const KNOWN={
  "BAR":["Bar","echip"],"MASA":["Masă","echip"],"MOCHETA":["Mochetă","echip"],"SORTURI":["Șorțuri","echip"],"MENIURI":["Meniuri","echip"],
  "CUVE BAR":["Cuve bar","echip"],"PAHARE":["Pahare","echip"],"VASE GARNISH":["Vase garnish","echip"],"STICLE":["Sticle","echip"],
  "TORT SHOTS":["Tort shots","echip"],"LEDURI":["Leduri","echip"],"SERPISORI":["Șerpișori","echip"],"LADITE LEMN":["Lădițe lemn","echip"],
  "FRAPIERA":["Frapieră","echip"],"SERVETELE":["Șervețele","echip"],"COS SI SACI G":["Coș și saci gunoi","echip"],"LAVETE":["Lavete","echip"],
  "SPEED RAIL":["Speed rail","echip"],"RECLAMA LUM":["Reclamă luminoasă","echip"],
  "PAIE":["Paie","scule"],"MANUSI":["Mănuși","scule"],"TINURI":["Tinuri","scule"],"STRAINER":["Strainer","scule"],"LINGURITE":["Lingurițe","scule"],
  "PENSETA":["Pensetă","scule"],"PALNIE":["Pâlnie","scule"],"JIGGER":["Jigger","scule"],"SQUEEZER":["Squeezer","scule"],"CUTIT":["Cuțit","scule"],
  "SCAFA":["Scafă","scule"],"CARPATOR":["Carpator","scule"],"POURERE":["Pourere","scule"],"MUDLER":["Mudler","scule"],
  "CAPACE BORC":["Capace borc","scule"],"PEELER":["Peeler","scule"],"SHAKER XXL":["Shaker XXL","scule"],
  "GHEATA":["Gheață","garnish"],"LADA LIME":["Ladă lime","garnish"],"PORTO BUC":["Portocale (buc)","garnish"],"GREF":["Grapefruit","garnish"],
  "CIMBRISOR":["Cimbrișor","garnish"],"ROZMARIN":["Rozmarin","garnish"],"MENTA":["Mentă","garnish"],"DESHIDRATATE":["Deshidratate","garnish"],
  "FLORI COMES":["Flori comestibile","garnish"],"BITTER ANGOSTURA":["Bitter Angostura","garnish"],"CONDIMENT TAJIN":["Condiment Tajin","garnish"],
  "HARMONY":["Harmony","premix"],"PORNSTAR":["Pornstar","premix"],"ERASMUS":["Erasmus","premix"],"HUGO":["Hugo","premix"],"PLATON":["Platon","premix"],
  "WHISKEY SOUR":["Whiskey Sour","premix"],"NEGRONI":["Negroni","premix"],"PALOMA":["Paloma","premix"],
  "ALOE 1,5L":["Aloe 1,5 L","soft"],"SAN PELEGRIN":["San Pellegrino","soft"],"KINLEY 1,5":["Kinley 1,5 L","soft"],"COLA 1 L":["Cola 1 L","soft"],
  "CRANBERRY":["Cranberry","soft"],"ORANGE":["Orange","soft"],"MAR VERDE":["Măr verde","soft"],"APA MINERALA":["Apă minerală","soft"],
  "FRESH LAMAIE":["Fresh lămâie","soft"],
  "VODKA 1L":["Vodka 1 L","alcool"],"ROM 1L":["Rom 1 L","alcool"],"GIN":["Gin","alcool"],"PROSECCO":["Prosecco","alcool"],"APEROL":["Aperol","alcool"],
  "JAMESON":["Jameson","alcool"],"AMARETTO":["Amaretto","alcool"]
};
const MONTHS=["ianuarie","februarie","martie","aprilie","mai","iunie","iulie","august","septembrie","octombrie","noiembrie","decembrie"];
const DAYS=["Duminică","Luni","Marți","Miercuri","Joi","Vineri","Sâmbătă"];
const norm=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/\s+/g," ").trim();
const capL=s=>{s=String(s).trim();return s?s.charAt(0).toUpperCase()+s.slice(1).toLowerCase():s};
const num=n=>String(Math.round(n*100)/100).replace(".",",");
const blank=v=>v===null||v===undefined||String(v).trim()==="";
const titleName=s=>String(s).trim().split(/\s+/).map(capL).join(" ");
function fmtTime(v){
  if(blank(v))return null;
  if(typeof v==="number"){
    if(v<1){const m=Math.round(v*1440);return `${String(Math.floor(m/60)).padStart(2,"0")}:${String(m%60).padStart(2,"0")}`}
    const [h,m="00"]=v.toFixed(2).split(".");return `${h.padStart(2,"0")}:${m}`;
  }
  const s=String(v).trim(),m=s.match(/^(\d{1,2})\s*[.:,h]\s*(\d{1,2})/);
  if(m)return `${m[1].padStart(2,"0")}:${m[2].padEnd(2,"0")}`;
  const h=s.match(/^(\d{1,2})$/);if(h)return `${h[1].padStart(2,"0")}:00`;
  return s;
}
function parseTitle(fileName){
  const base=String(fileName||"").replace(/\.[^.]+$/,"").replace(/[_\-]+/g," ").trim();
  const m=norm(base).match(/(\d{1,2}) ([0A-Z]+) (\d{4})/);
  if(m){const mn=m[2].replace(/^0/,"O"),mi=MONTHS.findIndex(x=>norm(x)===mn);
    if(mi>=0){const d=new Date(+m[3],mi,+m[1]);return {big:`${+m[1]} ${MONTHS[mi]}`,day:DAYS[d.getDay()],date:d}}}
  return {big:base||"Evenimente",day:""};
}
function parseDate(v,ref){
  if(blank(v))return null;
  const Y=ref?ref.getFullYear():new Date().getFullYear();
  if(typeof v==="number"){if(v>20000&&v<80000){const d=new Date(Math.round((v-25569)*864e5));return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())}return null}
  if(v instanceof Date)return new Date(v.getFullYear(),v.getMonth(),v.getDate());
  const s=norm(v);
  let m=s.match(/(\d{1,2})\s*[.\/\-]\s*(\d{1,2})(?:\s*[.\/\-]\s*(\d{2,4}))?/);
  if(m){let y=m[3]?+m[3]:Y;if(y<100)y+=2000;const d=new Date(y,+m[2]-1,+m[1]);return isNaN(d)?null:d}
  m=s.match(/(\d{1,2})\s*([0A-Z]{3,})(?:\s*(\d{4}))?/);
  if(m){const t=m[2].replace(/^0/,"O"),mi=MONTHS.findIndex(x=>norm(x).startsWith(t.slice(0,3)));if(mi>=0)return new Date(m[3]?+m[3]:Y,mi,+m[1])}
  const wd=DAYS.findIndex(x=>s.startsWith(norm(x).slice(0,3)));
  if(wd>=0&&ref){for(let k=-3;k<=3;k++){const d=new Date(ref.getFullYear(),ref.getMonth(),ref.getDate()+k);if(d.getDay()===wd)return d}}
  return null;
}
const dKey=d=>d?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`:"";
const dLong=d=>d?`${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`:"";
const dShort=d=>d?`${DAYS[d.getDay()].slice(0,3)} ${d.getDate()}.${String(d.getMonth()+1).padStart(2,"0")}`:"";
function parseAOA(aoa,fileName){
  const header=aoa[0]||[];let totalCol=-1;const events=[];
  for(let c=1;c<header.length;c++){
    if(blank(header[c]))continue;
    if(norm(header[c])==="TOTAL"){totalCol=c;continue}
    events.push({col:c,id:"e"+c,name:titleName(header[c]),date:null,dateRaw:null,persons:null,time:null,depozit:null,team:[],transport:"",paul:[],notesRaw:[],values:{},textQty:[]});
  }
  if(!events.length)throw new Error("Nu am găsit evenimente. Numele evenimentelor trebuie să fie pe primul rând, începând cu coloana B.");
  events.forEach((e,i)=>e.c=`--c${i%8}`);
  const items=[];let inNotes=false,hasDate=false;const ttl=parseTitle(fileName);
  for(let r=1;r<aoa.length;r++){
    const row=aoa[r]||[],label=row[0],L=norm(label);
    if(blank(label)){if(inNotes)events.forEach(e=>{if(!blank(row[e.col]))e.notesRaw.push(String(row[e.col]).trim())});continue}
    inNotes=false;
    if(L.startsWith("NR PERSOANE")||L==="PERSOANE"){events.forEach(e=>{const v=row[e.col];if(!blank(v))e.persons=typeof v==="number"?v:(parseFloat(String(v).replace(",","."))||String(v))});continue}
    if(L==="DATA"||L.startsWith("DATA ")||L==="ZIUA"||L==="DATA EVENIMENT"){hasDate=true;events.forEach(e=>{const v=row[e.col];if(!blank(v)){e.dateRaw=v;e.date=parseDate(v,ttl.date)}});continue}
    if(L==="ORA"||L.startsWith("ORA ")){events.forEach(e=>e.time=fmtTime(row[e.col]));continue}
    if(L.startsWith("PREZENTARE DEPOZIT")){events.forEach(e=>{if(!blank(row[e.col]))e.depozit=fmtTime(row[e.col])});continue}   // gol = nu ne vedem la depozit
    if(L.startsWith("ECHIPA")){events.forEach(e=>{if(!blank(row[e.col]))e.team=String(row[e.col]).split(/[\s,;\/+]+/).filter(Boolean).map(capL)});continue}
    if(L.startsWith("TRANSPORT")){events.forEach(e=>{if(!blank(row[e.col])){const t=String(row[e.col]).trim();e.transport=t===t.toUpperCase()?capL(t):t}});continue}
    if(L.startsWith("COD CONTRACT")){events.forEach(e=>{if(!blank(row[e.col]))e.ct=String(row[e.col]).trim()});continue}
    if(L.startsWith("PUNE PAUL")){events.forEach(e=>{if(!blank(row[e.col]))e.paul=String(row[e.col]).split("|").map(norm).filter(Boolean)});continue}   // marfa pe care o pune Paul, nu barmanii
    if(L.startsWith("MENIU SERII")){events.forEach(e=>{if(!blank(row[e.col]))e.menu=String(row[e.col]).split(/\s*[,;]\s*/).map(s=>s.trim()).filter(Boolean)});continue}
    if(L.startsWith("MENTIUNI")){inNotes=true;events.forEach(e=>{if(!blank(row[e.col]))e.notesRaw.push(String(row[e.col]).trim())});continue}
    const known=KNOWN[L],key="i"+r+"_"+L.replace(/[^A-Z0-9]/g,"");
    const it={key,excelLabel:L,label:known?known[0]:capL(label),cat:known?known[1]:"altele",excelTotal:totalCol>=0?row[totalCol]:null};
    items.push(it);
    events.forEach(e=>{
      let v=row[e.col];if(blank(v))return;
      if(typeof v==="number"){e.values[key]={v};return}
      v=String(v).trim();
      const m=v.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
      if(QTY_CATS.includes(it.cat)&&m){e.values[key]={v:parseFloat(m[1].replace(",",".")),note:m[2]?capL(m[2]):""};if(m[2])e.textQty.push({it,raw:v})}
      else if(/^\d+(?:[.,]\d+)?$/.test(v))e.values[key]={v:parseFloat(v.replace(",","."))};
      else e.values[key]={v:capL(v)};
    });
  }
  events.forEach(e=>{e.notes=e.notesRaw.length?e.notesRaw.join(" ").replace(/\s+/g," ").split(/\s(?=-)/).map(s=>{s=s.replace(/^-\s*/,"−");return s.charAt(0).toUpperCase()+s.slice(1)}):[]});
  if(!hasDate&&ttl.date)events.forEach(e=>e.date=ttl.date);
  const days=[...new Set(events.map(e=>dKey(e.date)).filter(Boolean))].sort();
  return {fileName,events,items,totalCol,title:ttl,hasDate,days};
}
function buildChecks(D){
  const out=[],who={};
  D.events.forEach(e=>e.team.forEach(n=>{const k=norm(n)+"|"+dKey(e.date);(who[k]=who[k]||{n,ev:[]}).ev.push(e)}));
  Object.values(who).filter(x=>x.ev.length>1).forEach(x=>out.push(`<b>${esc(x.n)}</b> e trecut în echipă la ${x.ev.map(e=>esc(e.name)+(e.time?` (${esc(e.time)})`:"")).join(" și la ")}${x.ev[0].date&&D.days.length>1?`, ambele ${esc(dLong(x.ev[0].date).toLowerCase())}`:""}.`));
  if(D.hasDate){const nd=D.events.filter(e=>!e.date&&blank(e.dateRaw));if(nd.length)out.push(`Fără dată: ${nd.map(e=>`<b>${esc(e.name)}</b>`).join(", ")}.`);
    D.events.filter(e=>!e.date&&!blank(e.dateRaw)).forEach(e=>out.push(`La <b>${esc(e.name)}</b> nu am înțeles data „${esc(e.dateRaw)}”. Scrie-o ca 10.10.2026.`))}
  /* ora, persoanele, echipa și transportul lipsă se văd pe rândul evenimentului (evLipsa), nu se repetă aici */
  for(let i=0;i<D.events.length;i++)for(let j=i+1;j<D.events.length;j++){const a=D.events[i],b=D.events[j];
    if(a.persons&&a.persons===b.persons&&a.time===b.time&&dKey(a.date)===dKey(b.date)&&!(/\bBAR \d+$/i.test(a.name)&&/\bBAR \d+$/i.test(b.name)))out.push(`<b>${esc(a.name)}</b> și <b>${esc(b.name)}</b> au aceleași persoane și aceeași oră (${esc(a.persons)}${a.time?", "+esc(a.time):""}). Verifică dacă sunt evenimente diferite.`)}
  D.events.forEach(e=>e.textQty.forEach(t=>out.push(`La <b>${esc(e.name)}</b>, ${esc(t.it.label)} e scris „${esc(t.raw)}”. Am socotit ${num(e.values[t.it.key].v)}.`)));
  if(D.totalCol>=0)D.items.forEach(it=>{
    const ns=D.events.map(e=>e.values[it.key]).filter(x=>x&&typeof x.v==="number");if(!ns.length)return;
    const sum=ns.reduce((s,x)=>s+x.v,0),ex=it.excelTotal;
    if(blank(ex))out.push(`În Excel lipsește totalul la <b>${esc(it.label)}</b> (ar trebui ${num(sum)}).`);
    else if(typeof ex==="number"&&Math.abs(ex-sum)>0.001)out.push(`În Excel totalul la <b>${esc(it.label)}</b> e ${num(ex)}, dar suma reală e ${num(sum)}.`);
  });
  return out;
}

let D=null,CHECKS=[],route=store.get("evroute","ziua");
/* Săptămâna curentă (de luni): o fișă cu toate evenimentele înainte de lunea asta e „trecută” și nu se mai arată implicit;
   rămâne la un buton distanță („Vezi fișa trecută”) și în „Săptămâni anterioare” */
let SHOW_OLD=false;
const weekStart=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return dKey(d)};
const evDay=e=>dKey(e.date||(D&&D.title&&D.title.date))||"";
const evOld=e=>{const k=evDay(e);return !!k&&k<weekStart()};
const fisaVeche=()=>!!(D&&D.events.length&&D.events.every(evOld));
window.__cpWeek={start:weekStart,old:evOld,stale:fisaVeche,showOld:()=>SHOW_OLD};
/* Bife: comune pentru echipă (db) când pagina rulează publicată, altfel locale */
let DB=null,UAPI=null,UID=null,canWrite=null,shared={},unsub=null,names={},dsSub=null;
const dsKey=()=>"d-"+String(D.fileName).replace(/[^A-Za-z0-9_\-.~:@+]/g,"-").slice(0,150);
const colRef=()=>DB.collection(`checks/${dsKey()}/events`);
const ck=(ev,it)=>`ev:${D.fileName}:${ev}:${it}`;
const isChecked=(ev,it)=>DB?!!(shared[ev]&&shared[ev][it]):store.get(ck(ev,it),false)===true;
const whoInfo=(ev,it)=>DB&&shared[ev]&&shared[ev][it]||null;
function setLocal(ev,it,v){try{v?localStorage.setItem("cp-"+ck(ev,it),"true"):localStorage.removeItem("cp-"+ck(ev,it))}catch(e){}}
/* Ce s-a modificat pe acest telefon și serverul încă n-a confirmat.
   Se aplică peste ce vine de la server, ca bifele să nu „dispară” cât timp așteaptă. */
let SY={ops:{},seq:0,n:0,shown:false,okT:0};
function syOp(key,op){op.seq=++SY.seq;(SY.ops[key]=SY.ops[key]||[]).push(op);SY.n++;syncUI();return op}
function syDone(key,op){const L=SY.ops[key];if(!L)return;const i=L.indexOf(op);if(i<0)return;L.splice(i,1);if(!L.length)delete SY.ops[key];SY.n--;syncUI()}
function syOverlayChecks(next){Object.keys(SY.ops).forEach(k=>{if(k.startsWith("r:"))return;SY.ops[k].forEach(o=>{if(o.t==="reset")next[k]={};else{next[k]=next[k]||{};if(o.val)next[k][o.it]=o.val;else delete next[k][o.it]}})})}
function syOverlayRet(next){Object.keys(SY.ops).forEach(k=>{if(!k.startsWith("r:"))return;const ev=k.slice(2);SY.ops[k].forEach(o=>{const r=next[ev]=next[ev]||{items:{}};r.items=r.items||{};if(o.t==="ret")r.items[o.k]=o.v;else if(o.t==="note")r.note=o.txt;else if(o.t==="loss"){r.loss=r.loss||{};r.loss[o.k]=o.obj||null}else if(o.t==="extra"){r.extra=r.extra||{};r.extra[o.k]=o.obj||null}})})}
function syncUI(){
  let b=document.getElementById("syncBar");
  if(!b){b=document.createElement("div");b.id="syncBar";b.setAttribute("role","status");b.setAttribute("aria-live","polite");document.body.appendChild(b)}
  const off=navigator.onLine===false,n=SY.n;
  clearTimeout(SY.wait);
  const cate=`${n} ${n===1?"modificare":"modificări"}`,tel=window.__peTelefon===true;
  if(off){b.className="sy-off";b.innerHTML=`<b>Fără internet.</b> ${!n?"Poți lucra mai departe. ":tel?`Salvat pe telefon: ${cate}. `:`${cate} așteaptă să fie trimise. `}${tel?(n?"Se trimit când revine semnalul. Dacă închizi aplicația, deschide-o din nou când ai semnal.":""):"Nu închide și nu reîncărca aplicația până revine semnalul."}`;SY.shown=true;return}
  if(n){
    if(SY.shown){b.className="sy-wait";b.innerHTML=`${tel?"Salvat pe telefon. ":""}${cate} ${n===1?"se trimite":"se trimit"} la echipă…`;return}
    SY.wait=setTimeout(()=>{SY.shown=true;syncUI()},2000);return}
  if(SY.err){SY.shown=SY.err=false;b.className="sy-off";b.innerHTML="<b>O modificare nu s-a salvat.</b> Verifică ultimul câmp și scrie-l din nou.";clearTimeout(SY.okT);SY.okT=setTimeout(()=>{if(!SY.n&&navigator.onLine!==false)b.className=""},9000);return}
  if(SY.shown){SY.shown=false;b.className="sy-ok";b.textContent="Sincronizat ✓ Modificările au ajuns la echipă.";clearTimeout(SY.okT);SY.okT=setTimeout(()=>{if(!SY.n&&navigator.onLine!==false)b.className=""},2500);return}
  if(b.className==="sy-wait")b.className="";
}
window.addEventListener("online",syncUI);window.addEventListener("offline",syncUI);
window.addEventListener("beforeunload",e=>{if(SY.n&&window.__peTelefon!==true){e.preventDefault();e.returnValue=""}});
/* Fiecare scriere pleacă imediat, fără să aștepte confirmarea celei dinainte: fără internet confirmarea nu vine,
   iar ce nu a ajuns la Firebase se pierde la închiderea aplicației. Ordinea o ține Firebase. */
async function queueWrite(ev,fn,op){
  if(op)syOp(ev,op);
  const ok=()=>{if(op)syDone(ev,op)};
  try{await fn();ok()}catch(e){
    if(e&&e.code==="unavailable"){await new Promise(r=>setTimeout(r,700+Math.random()*800));try{await fn();ok();return}catch(e2){e=e2}}
    SY.err=true;
    if(e&&(e.code==="invalid_argument"||e.code==="not_granted")){canWrite=false;toast("Nu ai drept să bifezi pentru echipă.")}
    else if(e&&e.code==="quota_exceeded")toast("Spațiul pentru bife e plin. Anunță-l pe Paul.");
    else toast("Modificarea nu s-a salvat. Încearcă din nou.");
    ok();subscribe();
  }
}
function setChecked(ev,it,v){
  if(!DB){setLocal(ev,it,v);return}
  const val=v?{by:UID||"",at:new Date().toISOString()}:null;
  (shared[ev]=shared[ev]||{})[it]=val;
  queueWrite(ev,()=>colRef().doc(ev).update({items:{[it]:val}}),{t:"set",it,val});
}
function checkAll(ev,keys){
  if(!DB){keys.forEach(k=>setLocal(ev,k,true));return}
  const val={by:UID||"",at:new Date().toISOString()},add={};keys.forEach(k=>{if(!(shared[ev]&&shared[ev][k]))add[k]=val});
  if(!Object.keys(add).length)return;Object.assign(shared[ev]=shared[ev]||{},add);
  const ops=Object.keys(add).map(it=>({t:"set",it,val})),last=ops.pop();ops.forEach(o=>syOp(ev,o));
  queueWrite(ev,async()=>{const ref=colRef().doc(ev);
    await ref.update({items:add});
    ops.forEach(o=>syDone(ev,o))},last);
}
function resetEvent(ev,keys){
  if(!DB){keys.forEach(k=>setLocal(ev,k,false));return}
  shared[ev]={};
  queueWrite(ev,async()=>{await colRef().doc(ev).set({items:{}})},{t:"reset"});
}
async function resolveNames(){
  if(!UAPI)return;
  const ids=new Set();Object.values(shared).forEach(m=>Object.values(m||{}).forEach(x=>{if(x&&x.by&&!(x.by in names))ids.add(x.by)}));
  if(!ids.size)return;
  try{const ps=await UAPI.profiles([...ids]);let changed=false;
    ids.forEach(id=>{const p=ps&&ps[id];names[id]=p?(p.isMe?"tine":(p.name||"")):"";changed=true});
    if(changed)rerender()}catch(e){}
}
function subscribe(){
  if(!DB||!D)return;
  subscribeRetur();
  if(unsub&&dsSub===dsKey())return;
  if(unsub){unsub();unsub=null}
  shared={};dsSub=dsKey();
  unsub=colRef().onSnapshot(snap=>{
    const next={};
    snap.docs.forEach(d=>{if(d.exists){next[d.id]=Object.assign({},(d.data()||{}).items||{})}});
    syOverlayChecks(next);shared=next;rerender();resolveNames();
  },err=>{unsub=null;DB=null;toast("Bifele comune nu sunt disponibile acum. Se salvează doar pe acest dispozitiv.");rerender()});
}
function rerender(){if((!D&&!evAdm())||(EN&&route==="nou"))return;const a=document.activeElement;if(a&&a.matches&&a.matches("#evView .ev-rin, #evView .ev-rnote, #evView .ev-xin, #evView .sp-in, #evView .mp-in")){pendingRender=true;return}pendingRender=false;const y=window.scrollY;render();window.scrollTo(0,y)}
function whoText(x){
  if(!x)return"";
  const t=x.at?new Date(x.at):null;
  const hm=t&&!isNaN(t)?`${String(t.getHours()).padStart(2,"0")}:${String(t.getMinutes()).padStart(2,"0")}`:"";
  const n=x.by?names[x.by]:"";
  return `Bifat${n?" de "+n:""}${hm?", "+hm:""}`;
}
const recipeFor=label=>{const n=norm(label);return R.find(r=>norm(r.name)===n)};

/* ---------- Retur și consum ---------- */
let returns={},unsubR=null,dsSubR=null,evMode=store.get("evmode","fisa"),pendingRender=false;
const retRef=()=>DB.collection(`retur/${dsKey()}/events`);
const lkR=ev=>`retur:${D.fileName}:${ev}`;
function retFor(ev){const r=DB?returns[ev]:store.get(lkR(ev),null);return r&&typeof r==="object"?r:{items:{}}}
/* returul notat înainte să fie trecută cantitatea în fișă stă în extra; când Paul o trece, se folosește singur */
function retVal(ev,k){const r=retFor(ev),x=r.items||{},y=(r.extra||{})[k];return typeof x[k]==="number"?x[k]:y&&typeof y.retur==="number"?y.retur:null}
function retSaveLocal(ev,r){store.set(lkR(ev),r)}
function setReturn(ev,k,v){
  const y=(retFor(ev).extra||{})[k];if(y&&typeof y.retur==="number")setExtra(ev,k,null);
  const meta={by:UID||"",at:new Date().toISOString()};
  if(!DB){const r=retFor(ev);r.items=r.items||{};r.items[k]=v;Object.assign(r,meta);retSaveLocal(ev,r);return}
  const r=returns[ev]=returns[ev]||{items:{}};r.items=r.items||{};r.items[k]=v;Object.assign(r,meta);
  queueWrite("r:"+ev,()=>retRef().doc(ev).update({items:{[k]:v},by:meta.by,at:meta.at}),{t:"ret",k,v});
}
function retExtra(ev){const x=retFor(ev).extra;const o={};if(x&&typeof x==="object")Object.entries(x).forEach(([k,v])=>{if(v&&typeof v==="object")o[k]=v});return o}
function setExtra(ev,k,obj){
  const meta={by:UID||"",at:new Date().toISOString()};
  if(!DB){const r=retFor(ev);r.extra=r.extra||{};if(obj)r.extra[k]=obj;else delete r.extra[k];Object.assign(r,meta);retSaveLocal(ev,r);return}
  const r=returns[ev]=returns[ev]||{items:{}};r.extra=r.extra||{};if(obj)r.extra[k]=obj;else delete r.extra[k];Object.assign(r,meta);
  queueWrite("r:"+ev,()=>retRef().doc(ev).update({extra:{[k]:obj||null},by:meta.by,at:meta.at}),{t:"extra",k,obj});
}
/* pierdere: cât din ce nu s-a întors a fost spart, pierdut etc.; rămâne în consum până hotărăște Paul cine o plătește */
function retLoss(ev,k){const x=(retFor(ev).loss||{})[k];return x&&x.n>0?x:null}
function setLoss(ev,k,obj){const meta={by:UID||"",at:new Date().toISOString()},r=DB?(returns[ev]=returns[ev]||{items:{}}):retFor(ev);
  r.loss=r.loss||{};if(obj)r.loss[k]=obj;else delete r.loss[k];Object.assign(r,meta);if(!DB){retSaveLocal(ev,r);return}
  queueWrite("r:"+ev,()=>retRef().doc(ev).update({loss:{[k]:obj||null},by:meta.by,at:meta.at}),{t:"loss",k,obj})}
let PIERD=null;   // {ev,k,t}: rândul la care scrii acum o pierdere
const PIERD_T=["Spart","Vărsat","Lipsă"];
function setRetNote(ev,txt){
  const meta={by:UID||"",at:new Date().toISOString()};
  if(!DB){const r=retFor(ev);r.note=txt;Object.assign(r,meta);retSaveLocal(ev,r);return}
  const r=returns[ev]=returns[ev]||{items:{}};r.note=txt;Object.assign(r,meta);
  queueWrite("r:"+ev,()=>retRef().doc(ev).update({note:txt,by:meta.by,at:meta.at}),{t:"note",txt});
}
function subscribeRetur(){
  if(!DB||!D)return;
  if(unsubR&&dsSubR===dsKey())return;
  if(unsubR){unsubR();unsubR=null}
  returns={};dsSubR=dsKey();
  unsubR=retRef().onSnapshot(snap=>{
    const next={};
    snap.docs.forEach(d=>{if(d.exists){const x=d.data()||{};next[d.id]={items:Object.assign({},x.items||{}),extra:Object.assign({},x.extra||{}),loss:Object.assign({},x.loss||{}),note:x.note||"",by:x.by||"",at:x.at||""}}});
    syOverlayRet(next);returns=next;rerender();resolveNames();
  },err=>{unsubR=null;toast("Returul comun nu e disponibil acum.")});
}
function lastEdit(x){
  if(!x||!x.at)return"";
  const t=new Date(x.at);if(isNaN(t))return"";
  const p=n=>String(n).padStart(2,"0");
  const n=x.by?names[x.by]:"";
  return `Ultima modificare${n?" de "+n:""}, ${p(t.getDate())}.${p(t.getMonth()+1)} la ${p(t.getHours())}:${p(t.getMinutes())}.`;
}
/* luat în plus peste cantitatea din fișă: extra[articol]={plus:n} */
function retPlus(ev,k){const x=(retFor(ev).extra||{})[k];return x&&typeof x.plus==="number"&&x.plus>0?x.plus:0}
const inFisa=(e,k)=>{const x=e.values[k];return !!x&&typeof x.v==="number"&&x.v>0};
let RET_F=null;   // {ev,keys}: „doar nenumărate”; lista e înghețată la apăsare, ca rândurile să nu sară cât scrii
function retRows(e){
  return CATS.filter(c=>QTY_CATS.includes(c.id)).map(c=>({name:c.name,rows:D.items.filter(it=>it.cat===c.id)
    .map(it=>({it,x:e.values[it.key]})).filter(p=>p.x&&typeof p.x.v==="number"&&p.x.v>0).map(p=>{const plus=retPlus(e.id,p.it.key);return plus?{it:p.it,x:{...p.x,v:p.x.v+plus,plus}}:p})})).filter(g=>g.rows.length);
}
function retStats(e){const all=retRows(e).flatMap(g=>g.rows);return {all,filled:all.filter(p=>retVal(e.id,p.it.key)!=null).length}}
function segHTML(){
  const m=evModeNow();
  return `<div class="ev-seg" role="tablist">${evModes().map(([k,t])=>`<button role="tab" data-mode="${k}" aria-selected="${m===k}">${t}</button>`).join("")}</div>`;
}
/* Evenimentul: administratorul are Dosarul (etapele, de la cerere la recenzie), apoi Fișa, Încărcare, Retur; barmanii nu au Dosarul */
const evAdm=()=>!!(window.CPFS&&window.CPFS.isAdmin);
const evModes=()=>[...(evAdm()?[["pasi","Dosarul"]]:[]),["fisa","Fișa"],["incarcare","Încărcare"],["retur",evAdm()?"Retur":"Retur și consum"]];
const evModeNow=()=>evModes().some(x=>x[0]===evMode)?evMode:"fisa";
/* ce au de încărcat barmanii: marfa cu o cantitate (fără ce pune Paul) și tot echipamentul și sculele, chiar dacă rândul e gol în fișă;
   „nu” și 0 scot articolul. Marfa fără cantitate se vede și se poate bifa, dar nu se numără. La evenimentele trecute, rândurile goale nu redeschid dosarul. */
const incEch=it=>!QTY_CATS.includes(it.cat),incPaul=(e,it)=>!incEch(it)&&e.paul.includes(it.excelLabel);
const incNu=(e,it)=>{const x=e.values[it.key];return !!x&&typeof x.v!=="number"&&["NU","-"].includes(norm(x.v))};
const deIncarcat=e=>D.items.filter(it=>{const x=e.values[it.key];if(incPaul(e,it))return false;if(!x)return incEch(it)&&(evDay(e)||"9999")>=dKey(new Date());return !(typeof x.v==="number"?x.v<=0:["NU","0","-"].includes(norm(x.v)))});
const loadStats=e=>{const L=deIncarcat(e);return {n:L.length,ok:L.filter(it=>isChecked(e.id,it.key)).length}};
const evLipsa=e=>[!e.time&&"fără oră",!e.persons&&"fără nr. persoane",!e.team.length&&"fără echipă",!e.transport&&"fără transport"].filter(Boolean);
function consHTML(sent,rv){
  if(rv==null)return `<small>Consum</small><b>—</b>`;
  return `<small>Consum</small><b>${num(sent-rv)}</b>`;
}
function retActiuni(e,it,x,rv){const k=it.key,L=retLoss(e.id,k),P=PIERD&&PIERD.ev===e.id&&PIERD.k===k;
  if(P)return `<div class="rt-p"><b>Cât s-a pierdut din cele care nu s-au întors?</b><input class="ev-xin rt-n" inputmode="decimal" id="rtN" value="${L?num(L.n):""}" aria-label="Cantitate pierdută">${PIERD_T.map(t=>`<button type="button" data-pt="${t}">${t}</button>`).join("")}<button type="button" data-pt="">${L?"Șterge":"Renunță"}</button></div>`;
  const fr=rv!=null&&["alcool","premix"].includes(it.cat)?[["¼",.25],["½",.5],["¾",.75]].map(([t,f])=>`<button type="button" data-rfr="${f}" data-rk="${k}" aria-label="${t} dintr-o sticlă începută">+${t}</button>`).join(""):"";
  return `<span class="rt-q">${rv==null?`<button type="button" data-rq="${x.v}" data-rk="${k}">Totul returnat</button><button type="button" data-rq="0" data-rk="${k}">Consumat integral</button>`:fr}<button type="button" class="${L?"plin":""}" data-rp="${k}">${L?`${esc(L.t)}: ${num(L.n)}`:"Pierdere"}</button></span>`}
function viewRetur(e){
  const G=retRows(e),{all,filled}=retStats(e),r=retFor(e.id),ro=DB&&canWrite===false;
  let h=`<div class="ev-progress"><div class="ev-pbar"><i id="evRetBar" style="width:${all.length?filled/all.length*100:0}%"></i></div><span class="ev-ptext" id="evRetCount">Retur notat la ${filled} din ${all.length}</span></div>
    <p class="ev-mode">Scrie cât s-a întors din fiecare articol. Consumul se calculează singur: trimis minus retur. Lasă gol ce nu ați numărat. Puteți scrie returul și la ce nu are cantitate în fișă. ${esc(lastEdit(r))}</p>`;
  if(ro)h+=`<p class="ev-mode">Poți vedea returul, dar nu îl poți modifica.</p>`;
  if(!ro&&(filled<all.length||RET_F&&RET_F.ev===e.id))h+=`<p class="rt-f"><button class="btn" data-retf="1">${RET_F&&RET_F.ev===e.id?"Arată toate articolele":`Arată doar cele nenumărate (${all.length-filled})`}</button></p>`;
  if(filled||!all.length&&retFara(e).length)h+=retIssuesHTML(e,false).replace(/<div class="cx-btns">[\s\S]*?<\/div><\/div>$/,"</div>");
  const filtru=!!(RET_F&&RET_F.ev===e.id);   // „doar cele nenumărate” = doar marfa cu cantitate
  CATS.filter(c=>QTY_CATS.includes(c.id)).forEach(c=>{const g=G.find(x=>x.name===c.name)||{name:c.name,rows:[]},gl=filtru?[]:D.items.filter(it=>it.cat===c.id&&!inFisa(e,it.key));
    const R0=RET_F&&RET_F.ev===e.id?g.rows.filter(p=>RET_F.keys.has(p.it.key)):g.rows,gol=g.rows.filter(p=>retVal(e.id,p.it.key)==null);if(!R0.length&&!gl.length)return;
    h+=`<h2 class="ev-h2">${g.name}</h2><div class="ev-list">`;
    R0.forEach(({it,x})=>{
      const rv=retVal(e.id,it.key),over=rv!=null&&rv>x.v;
      h+=`<div class="ev-ret ${rv!=null?"has":""} ${over?"over":""}"><div class="lbl">${esc(it.label)}<small>Trimis ${num(x.v)}${x.note?" "+esc(x.note):""}${x.plus?` (cu ${num(x.plus)} luat în plus)`:""}</small>${over?`<small class="warn">Retur mai mare decât ce s-a trimis</small>`:""}</div>
        <input class="ev-rin" type="text" inputmode="decimal" autocomplete="off" data-k="${it.key}" data-sent="${x.v}" value="${rv==null?"":esc(num(rv))}" placeholder="retur" aria-label="Retur ${esc(it.label)}" ${ro?"disabled":""}>
        <div class="cons">${consHTML(x.v,rv)}</div>${ro?"":retActiuni(e,it,x,rv)}</div>`;
    });
    h+=gl.map(it=>retRandGol(e,it,ro)).join("")+`</div>`;
    if(!ro&&gol.length>1)h+=`<button class="btn rt-rest" data-rrest="${esc(gol.map(p=>p.it.key).join("|"))}">Restul (${gol.length}) s-au consumat în întregime</button>`;
  });
  if(!G.length)h+=`<div class="ev-ok">Fișa nu are încă nicio cantitate. Scrieți totuși ce s-a întors: se păstrează, iar consumul se calculează când trece Paul ce s-a dus (sau scrieți voi la „dus”).</div>`;
  h+=extraHTML(e,ro)+(filtru?"":retEchHTML(e,ro));
  h+=`<h2 class="ev-h2">Observații</h2><textarea class="ev-rnote" id="evRetNote" rows="3" placeholder="Spargeri, lipsuri, sticle deschise, orice altceva" ${ro?"disabled":""}>${esc(r.note||"")}</textarea>`;
  return h;
}
/* Toate pozițiile la Retur (16 dec. 2026): marfa fără cantitate în fișă are „luat / întors” chiar în categoria ei (extra[articol]={luat,retur}, intră în consum),
   iar echipamentul și sculele au doar bifa „s-a întors” (extra[articol]={ok:true}, fără consum). Nu intră în „Retur notat la X din Y”. */
/* retur notat la marfă fără cantitate dusă, nici în fișă, nici aici */
const retFara=e=>{const X=retExtra(e.id);return D.items.filter(it=>QTY_CATS.includes(it.cat)&&!inFisa(e,it.key)&&X[it.key]&&typeof X[it.key].retur==="number"&&!(X[it.key].luat>0)).map(it=>({l:it.label,r:X[it.key].retur}))};
const RET_FARA="retur notat; consumul iese când e trecut și cât s-a dus";
function retRandGol(e,it,ro){const k=it.key,x=retExtra(e.id)[k]||{},nv=v=>typeof v==="number"?num(v):"",are=x.luat!=null||x.retur!=null,over=typeof x.luat==="number"&&typeof x.retur==="number"&&x.retur>x.luat,bif=isChecked(e.id,k);
  return `<div class="ev-ret ev-xrow ${are?"has":""} ${over?"over":""}" data-xk="${esc(k)}"><div class="lbl">${esc(it.label)}<small>${x.luat==null&&x.retur!=null?RET_FARA:bif?"bifat la încărcare, fără cantitate în fișă":"fără cantitate în fișă"}</small>${over?`<small class="warn">Întors mai mult decât s-a luat</small>`:""}</div>
      <label class="xf"><small>întors</small><input class="ev-xin" data-f="retur" type="text" inputmode="decimal" autocomplete="off" value="${nv(x.retur)}" aria-label="Întors ${esc(it.label)}" ${ro?"disabled":""}></label>
      <label class="xf"><small>dus</small><input class="ev-xin" data-f="luat" type="text" inputmode="decimal" autocomplete="off" value="${nv(x.luat)}" aria-label="Dus ${esc(it.label)}" ${ro?"disabled":""}></label>
      <div class="cons">${typeof x.luat==="number"?consHTML(x.luat,typeof x.retur==="number"?x.retur:0):`<small>Consum</small><b>—</b>`}</div>
      ${ro||!are?"":`<button class="ev-xdel" data-xdel="${esc(k)}" aria-label="Șterge ${esc(it.label)}">✕</button>`}</div>`}
function retEchHTML(e,ro){const X=retExtra(e.id),ok=it=>!!(X[it.key]&&X[it.key].ok);let h="";
  CATS.filter(c=>!QTY_CATS.includes(c.id)).forEach(c=>{const L=D.items.filter(it=>it.cat===c.id&&(!incNu(e,it)||ok(it)||isChecked(e.id,it.key)));if(!L.length)return;const n=L.filter(ok).length;
    h+=`<h2 class="ev-h2">${c.name} <span class="cnt ${n===L.length?"all":""}">${n===L.length?"toate s-au întors ✓":`${n} din ${L.length} s-au întors`}</span></h2><div class="ev-list">${L.map(it=>{const x=e.values[it.key];
      return `<div class="ev-item"><label><input type="checkbox" data-eb="${esc(it.key)}" ${ok(it)?"checked":""} ${ro?"disabled":""}><span class="lbl">${esc(it.label)}</span></label><span class="qv ${x&&typeof x.v!=="number"?"txt":""}">${x?esc(typeof x.v==="number"?num(x.v):x.v):""}</span></div>`}).join("")}</div>`;
    if(!ro&&L.length-n>1)h+=`<button class="btn rt-rest" data-ebt="${esc(L.filter(it=>!ok(it)).map(it=>it.key).join("|"))}">${n?`Și restul (${L.length-n}) s-au întors`:"Toate s-au întors"}</button>`});
  return h}
/* Luat în plus: peste cantitatea din fișă */
const XADD={};
function extraCand(e){return D.items.filter(it=>QTY_CATS.includes(it.cat)&&inFisa(e,it.key))}
function extraHTML(e,ro){
  const C=extraCand(e);if(!C.length)return "";
  const X=retExtra(e.id),add=XADD[e.id]=XADD[e.id]||[],keys=[...new Set([...Object.keys(X).filter(k=>typeof X[k].plus==="number"),...add])].filter(k=>C.some(it=>it.key===k));
  const lab=k=>(C.find(it=>it.key===k)||{}).label||k,nv=v=>typeof v==="number"?num(v):"";
  let h=`<h2 class="ev-h2">Luat în plus</h2>
    <p class="ev-mode">Ce ați luat peste cantitatea din fișă. Scrie doar câte ați luat în plus; ce s-a întors se numără la rândul lui, sus.</p>`;
  if(keys.length)h+=`<div class="ev-list">`+keys.map(k=>{const x=X[k]||{};
    if(inFisa(e,k))return `<div class="ev-ret ev-xrow ev-xp ${x.plus?"has":""}" data-xk="${esc(k)}" data-plus="1"><div class="lbl">${esc(lab(k))}<small>peste cele ${num(e.values[k].v)} din fișă</small></div>
      <label class="xf"><small>în plus</small><input class="ev-xin" data-f="plus" type="text" inputmode="decimal" autocomplete="off" value="${nv(x.plus)}" aria-label="În plus ${esc(lab(k))}" ${ro?"disabled":""}></label>
      ${ro?"":`<button class="ev-xdel" data-xdel="${esc(k)}" aria-label="Scoate ${esc(lab(k))}">✕</button>`}</div>`;
    return ""}).join("")+`</div>`;
  if(!ro){const left=C.filter(it=>!keys.includes(it.key));
    if(left.length)h+=`<select class="ev-xadd" aria-label="Adaugă articol luat în plus"><option value="">+ Adaugă un articol luat în plus…</option>${CATS.filter(c=>QTY_CATS.includes(c.id)).map(c=>{const L=left.filter(it=>it.cat===c.id);return L.length?`<optgroup label="${esc(c.name)}">${L.map(it=>`<option value="${esc(it.key)}">${esc(it.label)}</option>`).join("")}</optgroup>`:""}).join("")}</select>`}
  return h;
}
function pagerHTML(prev,next){
  if(evAdm())return "";   // administratorul alege evenimentul din rândul de sus
  return `<div class="ev-pager">${prev?`<button data-r="${prev.id}"><small>Anterior</small><b>${esc(prev.name)}</b></button>`:"<span></span>"}${next?`<button data-r="${next.id}"><small>Următor</small><b>${esc(next.name)}</b></button>`:"<span></span>"}</div>`;
}
function viewConsum(){
  let h=`<div class="ev-timeline">`;
  D.events.forEach(e=>{const {all,filled}=retStats(e);
    h+=`<button class="ev-trow" data-rr="${e.id}" style="--c:var(${e.c})"><div class="ev-time ${e.time?"":"none"}">${esc(e.time||"—")}</div><div class="ev-bar"></div>
      <div><div class="ev-name">${esc(e.name)}</div><div class="ev-meta">${e.persons?esc(e.persons)+" persoane, ":""}retur notat la ${filled} din ${all.length}</div>
      ${!filled&&all.length?`<span class="ev-flag">retur nenotat</span>`:""}${(()=>{if(!filled)return "";const I=retIssues(e);return (I.over.length?`<span class="ev-flag">${I.over.length} cu retur mai mare decât trimis</span> `:"")+(I.miss.length?`<span class="ev-flag">${I.miss.length} fără retur</span>`:"")})()}${retFor(e.id).note?`<div class="ev-meta">Observații: ${esc(retFor(e.id).note)}</div>`:""}</div></button>`});
  h+=`</div>`;
  let any=false;
  CATS.filter(c=>QTY_CATS.includes(c.id)).forEach(c=>{
    let rows="";
    D.items.filter(it=>it.cat===c.id).forEach(it=>{
      const parts=D.events.map(e=>{const x0=e.values[it.key],x=inFisa(e,it.key)?{...x0,v:x0.v+retPlus(e.id,it.key)}:x0;if(!x||typeof x.v!=="number"||!(x.v>0)){const xe=retExtra(e.id)[it.key];return xe&&typeof xe.luat==="number"&&xe.luat>0?{e,sent:xe.luat,cons:Math.max(0,xe.luat-(typeof xe.retur==="number"?xe.retur:0)),plus:true}:null}const rv=retVal(e.id,it.key);return rv==null?null:{e,sent:x.v,cons:x.v-rv}}).filter(Boolean);
      if(!parts.length)return;any=true;
      const tot=parts.reduce((s,p)=>s+p.cons,0),sent=parts.reduce((s,p)=>s+p.sent,0),pos=parts.filter(p=>p.cons>0),pt=pos.reduce((s,p)=>s+p.cons,0);
      rows+=`<div class="ev-trow2"><div>${esc(it.label)}<div class="ev-bd">${sent?Math.round(tot/sent*100)+"% din ce s-a trimis":""}</div></div><div class="n">${num(tot)}</div>
        ${pt>0?`<div class="ev-stack">${pos.map(p=>`<span style="--c:var(${p.e.c});width:${p.cons/pt*100}%" title="${esc(p.e.name)}: ${num(p.cons)}"></span>`).join("")}</div>`:""}
        <div class="ev-bd">${parts.map(p=>`${esc(p.e.name)} ${num(p.cons)} din ${num(p.sent)}${p.plus?" (luat în plus)":""}`).join(", ")}</div></div>`;
    });
    if(rows)h+=`<h2 class="ev-h2">${c.name}</h2><div class="ev-list">${rows}</div>`;
  });
  if(!any)h+=`<h2 class="ev-h2">Consum</h2><div class="ev-ok">Nu s-a notat încă niciun retur. Deschide un eveniment și alege „${evAdm()?"Retur":"Retur și consum"}”.</div>`;
  else h=`<p class="ev-mode" style="margin:0 0 12px">Consumul apare doar la articolele la care s-a notat returul.</p>`+h;
  return h+cxButtons();
}
function updateRetRow(inp,v){
  const row=inp.closest(".ev-ret"),sent=parseFloat(inp.dataset.sent);
  row.querySelector(".cons").innerHTML=consHTML(sent,v);
  const over=v!=null&&v>sent;row.classList.toggle("has",v!=null);row.classList.toggle("over",over);
  let w=row.querySelector(".lbl small.warn");
  if(over&&!w){w=document.createElement("small");w.className="warn";w.textContent="Retur mai mare decât ce s-a trimis";row.querySelector(".lbl").appendChild(w)}
  else if(!over&&w)w.remove();
}
function parseRet(s){s=String(s).trim().replace(",",".");if(s==="")return null;const n=Number(s);return isFinite(n)&&n>=0?n:NaN}

/* ecranele de marfă ale întregii săptămâni (la administrator stau la Marfă) */
const MARFA_R=["total","consum","prep","preturi"];
function heading(){
  const h=document.querySelector("h1");if(!h||document.documentElement.classList.contains("only-sapt")&&store.get("tab","evenimente")!=="sapt")return;
  const tb=store.get("tab","evenimente");if(tb==="stoc"){h.innerHTML=evAdm()?`Marfă<span class="yr">stoc și comandă</span>`:`Stoc<span class="yr">depozit</span>`;return}if(tb==="contracte"&&window.__ctMode&&window.__ctMode()==="firma"){h.innerHTML=`Date<span class="yr">firma și backup</span>`;return}if(tb==="echipa"&&evAdm()&&window.__dispMode&&window.__dispMode()==="fb"){h.innerHTML=`Feedback<span class="yr">de la invitați</span>`;return}if(tb==="oferte"){h.innerHTML=`Oferte<span class="yr">și meniu</span>`;return}if(tb==="contracte"){h.innerHTML=`Contracte<span class="yr">clienți</span>`;return}if(tb==="sapt"){h.innerHTML=/[?&]sapt\b/.test(location.search)?`Săptămâna<span class="yr">pașii până la eveniment</span>`:`Marfă<span class="yr">lista pentru Metro</span>`;return}if(tb==="bani"){h.innerHTML=`Bani<span class="yr">încasări și cheltuieli</span>`;return}if(tb==="raport"){h.innerHTML=`Raport<span class="yr">lunar</span>`;return}if(tb==="echipa"){h.innerHTML=window.CPFS&&window.CPFS.acces===false?`Disponibilitate<span class="yr">când poți lucra</span>`:`Echipa<span class="yr">și feedback</span>`;return}if(tb==="postare"){h.innerHTML=`Postează<span class="yr">Instagram · Facebook · TikTok</span>`;return}
  if(tb==="evenimente"&&evAdm()){const e=D&&D.events.find(x=>x.id===route);
    if((e&&!(fisaVeche()&&!SHOW_OLD))||(EN&&EN.col!=null)){h.innerHTML=`Evenimentul<span class="yr">${esc(e&&e.date?dShort(e.date):"")}</span>`;return}
    h.innerHTML=MARFA_R.includes(route)?`Marfă<span class="yr">${route==="consum"||route==="preturi"?"consumul săptămânii":route==="prep"?"premixuri":"total pe săptămână"}</span>`:`Calendar<span class="yr">${esc(new Date().toLocaleDateString("ro-RO",{weekday:"long",day:"numeric",month:"long"}))}</span>`;return}
  if(tb==="evenimente"&&!D){h.innerHTML=`Evenimente`;return}
  h.innerHTML=tb==="evenimente"&&D?`Evenimente<span class="yr">${esc(D.title.big)}</span>`:`Rețetar<span class="yr">2026</span>`;
}
function loadData(){
  try{D=parseAOA(EVD.aoa,EVD.fileName)}catch(e){D=null}
  CHECKS=D?buildChecks(D):[];
  if(D){
    const pers=D.events.reduce((s,e)=>s+(typeof e.persons==="number"?e.persons:0),0);
    $("#evSub").textContent=`${D.days.length>1?(()=>{const ds=D.events.map(e=>e.date).filter(Boolean).sort((a,b)=>a-b),a=ds[0],b=ds[ds.length-1];return `${DAYS[a.getDay()]} ${a.getDate()}${a.getMonth()!==b.getMonth()?" "+MONTHS[a.getMonth()]:""} – ${DAYS[b.getDay()]} ${b.getDate()} ${MONTHS[b.getMonth()]}, `})():D.days.length===1&&D.hasDate?dLong(D.events.find(e=>e.date).date)+", ":D.title.day?D.title.day+", ":""}${D.events.length} ${D.events.length===1?"eveniment":"evenimente"}${pers?`, ${pers} persoane în total`:""}`;
    $("#evFile").textContent=D.fileName;
    if(!["ziua","total","consum","preturi","nou","arh","prep","cal","nec"].includes(route)&&!D.events.some(e=>e.id===route))route="ziua";
    subscribe();
  }else{$("#evSub").textContent="Niciun eveniment încărcat";$("#evFile").textContent=""}
  heading();
}
let GO_M=false;   // evenimentul deschis din listă pornește la Dosar (barmanii: la Fișa); altfel doar când cere cineva anume altă parte
function showErr(msg){$("#evAlert").textContent=msg||"";$("#evAlert").hidden=!msg}
function go(r){if(D&&D.events.some(e=>e.id===r)&&!D.events.some(e=>e.id===route)&&!GO_M)evMode=evAdm()?"pasi":"fisa";GO_M=false;route=r;store.set("evroute",r);render();const t=$("#evTabs");if(t)t.scrollIntoView({block:"start"})}

/* administratorul: în dosarul deschis se vede doar alegerea evenimentului; lista e Calendarul, marfa e la Marfă. Barmanii au toate taburile aici. */
function renderTabs(){
  if(evAdm()){const T=$("#evTabs"),on=D.events.some(e=>e.id===route)&&D.events.length>1;
    T.innerHTML=on?D.events.filter(e=>SHOW_OLD||!evOld(e)||e.id===route).sort((a,b)=>(dKey(a.date)+(a.time||"99")).localeCompare(dKey(b.date)+(b.time||"99"))).map(e=>`<button class="ev-tab" data-r="${e.id}" style="--c:var(${e.c})" aria-current="${route===e.id}"><span class="dot"></span>${esc(e.name)}${D.days.length>1&&e.date?` <small>${esc(dShort(e.date))}</small>`:e.time?` <small>${esc(e.time)}</small>`:""}</button>`).join(""):"";
    const c=T.querySelector('[aria-current="true"]');if(c)T.scrollLeft=c.offsetLeft-T.clientWidth/2+c.clientWidth/2;return}
  let h=`<button class="ev-tab" data-r="ziua" aria-current="${route==="ziua"}">Ziua</button>`;
  D.events.forEach(e=>{h+=`<button class="ev-tab" data-r="${e.id}" style="--c:var(${e.c})" aria-current="${route===e.id}"><span class="dot"></span>${esc(e.name)}${(D.days.length>1&&e.date)||e.time?` <small>${D.days.length>1&&e.date?esc(dShort(e.date))+(e.time?" · ":""):""}${e.time?esc(e.time):""}</small>`:""}</button>`});
  h+=`<button class="ev-tab" data-r="total" aria-current="${route==="total"}">Total marfă</button>`;
  h+=`<button class="ev-tab" data-r="consum" aria-current="${route==="consum"}">Consum</button><button class="ev-tab" data-r="prep" aria-current="${route==="prep"}">Preparare</button>`;
  $("#evTabs").innerHTML=h;
  const cur=$("#evTabs [aria-current=\"true\"]");if(cur)$("#evTabs").scrollLeft=cur.offsetLeft-$("#evTabs").clientWidth/2+cur.clientWidth/2;
}
function viewGol(){
  const last=D.events.map(evDay).filter(Boolean).sort().pop();
  return `<div class="ev-card ev-gol"><h2 class="ev-h2">Săptămâna asta nu ai evenimente în fișă</h2>
    <p class="ev-file">Fișa încărcată acum e de săptămâna trecută${last?` (ultimul eveniment: ${esc(last.split("-").reverse().join("."))})`:""}. Ce s-a terminat nu mai apare aici; o găsești oricând mai jos.</p>
    <p class="ev-gol-b"><span class="edit-only"><button class="btn primary" type="button" data-gol="nou">+ Eveniment nou</button> <button class="btn" type="button" data-gol="cal">Preia din calendar</button> </span><button class="btn" type="button" data-gol="old">Vezi fișa trecută</button> <button class="btn" type="button" data-gol="arh">Săptămâni anterioare</button></p>
    <p class="ev-help ro-only">Când Paul pune fișa săptămânii, apare aici singură.</p></div>`;
}
function viewZiua(){
  const pend=window.__qr&&window.__qr.pendHTML?window.__qr.pendHTML():"";
  const vechi=SHOW_OLD?[]:D.events.filter(evOld);
  const s=[...D.events].filter(e=>!vechi.includes(e)).sort((a,b)=>{const x=(dKey(a.date)||"9999")+(a.time||"99"),y=(dKey(b.date)||"9999")+(b.time||"99");return x<y?-1:x>y?1:0});
  const multi=D.days.length>1;let h=pend,lastDay=null;
  if(vechi.length)h+=`<div class="ev-alert ev-curat"><b>${vechi.length} ${vechi.length===1?"eveniment de săptămâna trecută e încă în fișă":"evenimente de săptămâna trecută sunt încă în fișă"}</b> (ascunse aici, dar intră în totaluri și în zile). <span class="edit-only"><button class="btn primary" type="button" data-gol="curat">Începe săptămâna curat</button> </span><button class="ev-link" type="button" data-gol="old">arată-le</button></div>`;
  if(SHOW_OLD&&D.events.some(evOld))h+=`<p class="ev-file">Vezi și evenimentele trecute · <button class="ev-link" type="button" data-gol="ascunde">ascunde-le</button></p>`;
  if(!multi)h+=`<div class="ev-timeline">`;
  s.forEach(e=>{
    if(multi&&dKey(e.date)!==lastDay){if(lastDay!==null)h+=`</div>`;lastDay=dKey(e.date);h+=`<h2 class="ev-h2 ev-day">${esc(e.date?dLong(e.date):"Fără dată")}</h2><div class="ev-timeline">`}
    const miss=evLipsa(e),pas=evAdm()&&window.__pasi?window.__pasi.progres(e):null,ls=loadStats(e);
    const meta=[e.depozit&&"la depozit "+e.depozit,e.persons?e.persons+" persoane":"",e.team.join(", "),e.transport].filter(Boolean).map(esc).join(", ");
    h+=`<button class="ev-trow" data-r="${e.id}" style="--c:var(${e.c})"><div class="ev-time ${e.time?"":"none"}">${esc(e.time||"oră necunoscută")}</div><div class="ev-bar"></div>
      <div><div class="ev-name">${esc(e.name)}</div><div class="ev-meta">${meta}</div>${miss.length?`<span class="ev-flag">${miss.join(", ")}</span> `:""}${window.__cer&&window.__cer.are(e)?`<span class="ev-flag">cereri de la client</span>`:""}${pas?`<div class="ev-meta"><b>${pas.ok} din ${pas.n} pași făcuți</b></div>`:""}${ls.ok?`<div class="ev-meta">Încărcate ${ls.ok} din ${ls.n} articole</div>`:""}${(()=>{const st=retStats(e);return st.filled?`<div class="ev-meta">Retur notat la ${st.filled} din ${st.all.length}</div>`:""})()}</div></button>`;
  });
  h+=`</div><p class="edit-only" style="margin:12px 0 0"><button class="btn" type="button" data-qrall="1">🔳 QR-urile pentru bar, toate evenimentele (PDF)</button></p>`;
  if(CHECKS.length)h+=`<h2 class="ev-h2">De verificat</h2><div class="ev-checks"><ul>${CHECKS.map(c=>`<li>${c}</li>`).join("")}</ul></div>`;
  h+=`<p class="ev-help ro-only">Evenimentele pentru alt weekend le încarcă Paul. Ce vezi aici se actualizează singur când apare săptămâna nouă.</p>`;
  h+=`<p class="ev-help edit-only">Pentru alt weekend apasă „Încarcă Excel”. Păstrează aceeași structură: evenimentele pe primul rând, începând cu coloana B, și articolele pe rânduri în coloana A. Dacă numești fișierul ca „3_octombrie_2026”, data apare automat sus.</p>`;
  return h;
}
function groups(e){
  return CATS.map(c=>({name:c.name,rows:D.items.filter(it=>it.cat===c.id).map(it=>{const x=e.values[it.key];
    return {k:it.key,label:it.label,sub:x&&x.note||"",q:!x?"—":typeof x.v==="number"?num(x.v):x.v,txt:!!x&&typeof x.v!=="number",blank:!x,rec:recipeFor(it.label)}})})).filter(g=>g.rows.length);
}
function viewEvent(e){
  const G=groups(e),ls=loadStats(e),mode=evModeNow();
  const idx=D.events.indexOf(e),prev=D.events[idx-1],next=D.events[idx+1];
  const masa=D.items.find(it=>norm(it.label)==="MASA"),noMasa=masa&&e.values[masa.key]&&norm(e.values[masa.key].v)==="NU";
  const cer=window.__cer?window.__cer.pentru(e):null,notes=window.__cer?window.__cer.mentiuni(e):e.notes;
  const menu=e.menu&&e.menu.length?e.menu:cer?cer.menuIds:[];   // fără meniu în fișă: cel ales de client în portal
  const menuRecs=menu.map(m=>({m,r:R.find(r=>norm(r.name)===norm(m)||norm(r.id)===norm(m))}));
  const noteRecs=R.filter(r=>notes.some(n=>norm(n).includes(norm(r.name)))&&!menuRecs.some(x=>x.r===r));
  const fact=(k,v,miss)=>`<div class="ev-fact"><div class="k">${k}</div><div class="v ${v?"":"missing"}">${v?esc(v):miss}</div></div>`;
  const mentH=(notes.length?`<div class="ev-note"><div class="k">Mențiuni speciale</div>${notes.map(n=>`<p>${esc(n)}</p>`).join("")}${noteRecs.map(r=>`<button class="ev-rec" data-rec="${esc(r.id)}">Rețetă ${esc(r.name)}</button> `).join("")}</div>`:"")+(noMasa?`<div class="ev-note"><div class="k">Atenție</div><p>Fără masă</p></div>`:"");
  let h=`<div style="--c:var(${e.c})">`;
  if(mode!=="fisa")h+=segHTML()+`<section class="ev-hero ev-mini"><h2>${esc(e.name)}</h2><p>${esc([e.date?dShort(e.date):"",e.time||"",e.depozit&&"la depozit "+e.depozit,e.persons?e.persons+" persoane":""].filter(Boolean).join(" · "))}</p>${mode==="incarcare"?mentH:""}</section>`;
  else h+=segHTML()+`<section class="ev-hero ev-full"><h2>${esc(e.name)}</h2><div class="ev-facts">
    ${D.hasDate||D.days.length?fact("Data",e.date?dLong(e.date):"",e.dateRaw?"Data neclară: "+esc(e.dateRaw):"Data lipsește"):""}${e.depozit?fact("La depozit, încărcare",e.depozit):""}${fact("Începe la",e.time,"Ora lipsește")}${fact("Persoane",e.persons,"Lipsește")}${fact("Transport",e.transport,"Lipsește")}
    <div class="ev-fact"><div class="k">Echipa</div>${e.team.length?`<div class="ev-team">${e.team.map(n=>`<span class="ev-chip">${esc(n)}</span>`).join("")}</div>`:`<div class="v missing">Lipsește</div>`}</div></div>
    ${menuRecs.length?`<div class="ev-note ev-menu"><div class="k">Meniul serii · ${menuRecs.length} cocktailuri</div><p>${menuRecs.map(x=>x.r?`<button class="ev-rec" data-rec="${esc(x.r.id)}">${esc(x.r.name)}</button>`:`<span class="ev-chip">${esc(x.m)}</span>`).join(" ")}</p></div>`:""}
    ${window.__cer?window.__cer.html(e):""}
    ${mentH}</section>`;
  if(mode==="fisa")return h+enEditBtn(e)+mpHTML(e)+pagerHTML(prev,next)+"</div>";
  if(mode==="pasi")return h+`<div id="evPasi" class="sp-host">${window.__pasi?window.__pasi.html(e):""}</div>`+pagerHTML(prev,next)+"</div>";
  if(mode==="retur"){h+=viewRetur(e)+(cxAdmin()?`<p style="margin:18px 0 0"><button class="btn primary" data-cx="${e.id}">Descarcă Excel consumație</button></p>`:"")+pagerHTML(prev,next)+"</div>";return h}
  h+=viewIncarcare(e,G);
  return h+pagerHTML(prev,next)+"</div>";
}
function viewTotal(){
  let h=`<div class="ev-legend">${D.events.map(e=>`<span style="--c:var(${e.c})"><i></i>${esc(e.name)}</span>`).join("")}</div>`;
  CATS.forEach(c=>{
    const its=D.items.filter(it=>it.cat===c.id);if(!its.length)return;
    h+=`<h2 class="ev-h2">${c.name}</h2><div class="ev-list">`;
    its.forEach(it=>{
      const parts=D.events.map(e=>({e,x:e.values[it.key]})).filter(p=>p.x),ns=parts.filter(p=>typeof p.x.v==="number");
      const tot=ns.reduce((s,p)=>s+p.x.v,0),allNum=parts.length&&ns.length===parts.length&&tot>0;
      h+=`<div class="ev-trow2 ${parts.length?"":"blank"}"><div>${esc(it.label)}</div><div class="n">${!parts.length?"—":allNum?num(tot):""}</div>
        ${allNum?`<div class="ev-stack">${ns.map(p=>`<span style="--c:var(${p.e.c});width:${p.x.v/tot*100}%" title="${esc(p.e.name)}: ${num(p.x.v)}"></span>`).join("")}</div>`:""}
        <div class="ev-bd">${parts.length?parts.map(p=>`${esc(p.e.name)}: ${esc(typeof p.x.v==="number"?num(p.x.v):p.x.v)}${p.x.note?" "+esc(p.x.note):""}`).join(", "):"Necompletat la toate evenimentele"}</div></div>`;
    });
    h+=`</div>`;
  });
  return h;
}/*@include incarcare.js*//*@include cons.js*//*@include evnou.js*//*@include cereri.js*//*@include calendar.js*//*@include meniu-pers.js*/
function render(){renderEv();if(!incActiv()){ecranAprins(false);INC.undo=INC.fin=INC.ed=null}document.dispatchEvent(new Event("cp-route"))}
function renderEv(){
  const v=$("#evView");$("#evTarziu").innerHTML="";$(".ev-top").hidden=evAdm()&&route!=="ziua"&&!!D;heading();if(window.__disp)setTimeout(window.__disp.banner);
  if(EN&&route==="nou"){$("#evTabs").innerHTML="";v.innerHTML=viewNou();return}
  if(route==="nec"){if(!NC){ncOpen();return}$("#evTabs").innerHTML="";v.innerHTML=viewNec();return}
  if(route==="cal"){if(!CI)CI={wk:0,list:null,msg:"",busy:false,target:null};$("#evTabs").innerHTML="";v.innerHTML=viewCal();return}
  if(route==="arh"){if(!ARH){ARH={list:null,msg:"",busy:""};arhOpen();return}$("#evTabs").innerHTML="";v.innerHTML=viewArh();return}
  if(evAdm()&&(!D||route==="ziua"||fisaVeche()&&!SHOW_OLD&&!MARFA_R.includes(route))){$("#evTabs").innerHTML="";$("#evSub").hidden=$("#evFile").hidden=!D||fisaVeche()&&!SHOW_OLD;v.innerHTML=viewCalendar();return}
  if(!D){$("#evTabs").innerHTML="";v.innerHTML=`<div class="ev-ok">Încarcă Excelul cu evenimentele ca să apară aici.</div>`;return}
  if(fisaVeche()&&!SHOW_OLD){$("#evTabs").innerHTML="";v.innerHTML=viewGol();return}
  renderTabs();
  const e=D.events.find(x=>x.id===route);
  v.innerHTML=e?viewEvent(e):route==="total"?viewTotal():route==="consum"?viewConsum():route==="prep"?viewPrep():route==="preturi"?viewPreturi():viewZiua();
}
$("#evTabs").addEventListener("click",ev=>{const b=ev.target.closest("[data-r]");if(b)go(b.dataset.r)});
$("#evView").addEventListener("click",ev=>{const b=ev.target.closest("[data-gol]");if(!b)return;const a=b.dataset.gol;
  if(a==="old"){SHOW_OLD=true;route="ziua";render()}else if(a==="ascunde"){SHOW_OLD=false;route="ziua";render()}
  else if(a==="curat")evCurata(b);else if(a==="arh")arhOpen();else if(a==="nou"&&window.__evNew)window.__evNew({});else if(a==="cal"&&window.__ciOpen)window.__ciOpen(false)});
$("#evView").addEventListener("click",ev=>{
  if(NC&&route==="nec"&&ev.target.closest("[data-nca],[data-nco]")){ncClick(ev.target);return}
  if(ciClick(ev.target))return;
  if(enClick(ev.target))return;
  if(arhClick(ev.target))return;
  if(ev.target.closest("[data-prep]")){prepClick(ev.target);return}
  const ed=ev.target.closest("[data-enedit]");if(ed){enFromEvent(ed.dataset.enedit);return}
  if(cxClick(ev.target))return;
  const rec=ev.target.closest("[data-rec]");if(rec){openRecipe(rec.dataset.rec,rec);return}
  const md=ev.target.closest("[data-mode]");if(md){evMode=md.dataset.mode;store.set("evmode",evMode);rerender();return}
  const rq=ev.target.closest("[data-rq]");if(rq){setReturn(route,rq.dataset.rk,rq.dataset.rq===""?null:+rq.dataset.rq);rerender();return}
  const rf=ev.target.closest("[data-rfr]");if(rf){const e=D.events.find(x=>x.id===route),p=retStats(e).all.find(x=>x.it.key===rf.dataset.rk),v=Math.floor(retVal(route,rf.dataset.rk)||0)+ +rf.dataset.rfr;
    if(p&&v>p.x.v){toast(`S-au trimis doar ${num(p.x.v)}.`);return}setReturn(route,rf.dataset.rk,v);rerender();return}
  const rp=ev.target.closest("[data-rp]");if(rp){PIERD={ev:route,k:rp.dataset.rp};rerender();const i=$("#rtN");if(i)i.focus();return}
  const pt=ev.target.closest("[data-pt]");if(pt&&PIERD){const n=parseRet($("#rtN").value),k=PIERD.k;
    if(pt.dataset.pt){const e=D.events.find(x=>x.id===route),p=retStats(e).all.find(x=>x.it.key===k);
      if(!(n>0)){toast("Scrie cât s-a pierdut.");return}if(p&&n>p.x.v){toast(`S-au trimis doar ${num(p.x.v)}.`);return}
      setLoss(route,k,{n,t:pt.dataset.pt})}else if(retLoss(route,k))setLoss(route,k,null);
    PIERD=null;if(document.activeElement)document.activeElement.blur();rerender();return}
  const rs=ev.target.closest("[data-rrest]");if(rs){if(!rs.dataset.armed){rs.dataset.armed="1";const t=rs.textContent;rs.textContent="Sigur? Apasă încă o dată";setTimeout(()=>{if(document.contains(rs)){delete rs.dataset.armed;rs.textContent=t}},4000);return}
    rs.dataset.rrest.split("|").forEach(k=>setReturn(route,k,0));rerender();return}
  const et=ev.target.closest("[data-ebt]");if(et){et.dataset.ebt.split("|").forEach(k=>setExtra(route,k,{ok:true}));rerender();return}
  if(ev.target.closest("[data-retf]")){const e=D.events.find(x=>x.id===route);RET_F=RET_F&&RET_F.ev===route?null:{ev:route,keys:new Set(retStats(e).all.filter(p=>retVal(e.id,p.it.key)==null).map(p=>p.it.key))};rerender();return}
  const rr=ev.target.closest("[data-rr]");if(rr){evMode="retur";GO_M=true;store.set("evmode",evMode);go(rr.dataset.rr);return}
  const b=ev.target.closest("[data-r]");if(b){go(b.dataset.r);return}
  if(ev.target.id==="evAll"){const b=ev.target,e=D.events.find(x=>x.id===route);if(!e)return;
    if(!b.dataset.armed){b.dataset.armed="1";b.textContent="Sigur? Bifează toată marfa";setTimeout(()=>{if(document.contains(b)){delete b.dataset.armed;b.textContent="Bifează tot"}},4000);return}
    checkAll(e.id,deIncarcat(e).map(it=>it.key));rerender();return}
  if(ev.target.id==="evReset"){const b=ev.target,e=D.events.find(x=>x.id===route);if(!e)return;
    if(DB&&!b.dataset.armed){b.dataset.armed="1";b.textContent="Apasă din nou: debifează pentru toată echipa";setTimeout(()=>{if(document.contains(b)){delete b.dataset.armed;b.textContent="Debifează tot"}},4000);return}
    resetEvent(e.id,groups(e).flatMap(g=>g.rows).map(r=>r.k));rerender()}
});
$("#evView").addEventListener("click",ev=>{const x=ev.target.closest("[data-xdel]");if(!x)return;const k=x.dataset.xdel;
  if(!x.dataset.armed){x.dataset.armed="1";x.textContent="Sigur?";setTimeout(()=>{if(document.contains(x)){delete x.dataset.armed;x.textContent="✕"}},3000);return}
  if(XADD[route])XADD[route]=XADD[route].filter(y=>y!==k);setExtra(route,k,null);rerender()});
$("#evView").addEventListener("input",ev=>{
  const t=ev.target;if(!t.matches(".ev-rin"))return;
  const v=parseRet(t.value);updateRetRow(t,Number.isNaN(v)?null:v);
});
$("#evView").addEventListener("focusout",ev=>{
  if(!pendingRender)return;
  const nx=ev.relatedTarget;if(nx&&nx.matches&&nx.matches("#evView .ev-rin, #evView .ev-rnote, #evView .ev-xin, #evView .sp-in, #evView .mp-in"))return;
  setTimeout(()=>{if(pendingRender)rerender()},0);
});
$("#evView").addEventListener("change",ev=>{
  cxEditChange(ev.target);
  const t=ev.target;
  if(t.matches(".ev-rin")){
    const v=parseRet(t.value);
    if(Number.isNaN(v)){toast("Scrie un număr, de exemplu 2 sau 0,5.");t.value="";updateRetRow(t,null);setReturn(route,t.dataset.k,null);return}
    t.value=v==null?"":num(v);updateRetRow(t,v);setReturn(route,t.dataset.k,v);pendingRender=true;setTimeout(()=>{if(!document.activeElement||document.activeElement===document.body)rerender()},0);
    const e=D.events.find(x=>x.id===route);if(e){const {all,filled}=retStats(e);const c=$("#evRetCount"),bar=$("#evRetBar");
      if(c)c.textContent=`Retur notat la ${filled} din ${all.length}`;if(bar)bar.style.width=(all.length?filled/all.length*100:0)+"%"}
    return;
  }
  if(t.id==="evRetNote"){setRetNote(route,t.value.trim());return}
  if(t.matches(".ev-xadd")){const k=t.value;if(k){const a=XADD[route]=XADD[route]||[];if(!a.includes(k))a.push(k);rerender();const i=document.querySelector(`[data-xk="${CSS.escape(k)}"] .ev-xin`);if(i)i.focus()}return}
  if(t.matches("[data-eb]")){setExtra(route,t.dataset.eb,t.checked?{ok:true}:null);t.blur();rerender();return}
  if(t.id==="rtN")return;
  if(t.matches(".ev-xin")){const row=t.closest("[data-xk]"),k=row.dataset.xk,ins=row.querySelectorAll(".ev-xin"),vals={};let bad=false;
    ins.forEach(i=>{const v=parseRet(i.value);if(Number.isNaN(v)){bad=true;i.value=""}else{vals[i.dataset.f]=v;i.value=v==null?"":num(v)}});
    if(bad)toast("Scrie un număr, de exemplu 2 sau 0,5.");
    if(row.dataset.plus){const y=retExtra(route)[k];if(y&&typeof y.retur==="number")setReturn(route,k,y.retur);setExtra(route,k,vals.plus?{plus:vals.plus}:null);rerender();return}
    setExtra(route,k,vals.luat==null&&vals.retur==null?null:{luat:vals.luat,retur:vals.retur});
    const l=vals.luat,r=vals.retur;row.querySelector(".cons").innerHTML=typeof l==="number"?consHTML(l,typeof r==="number"?r:0):`<small>Consum</small><b>—</b>`;
    {const s=row.querySelector(".lbl small");if(s){s.className="";s.textContent=l==null&&r!=null?RET_FARA:"fără cantitate în fișă"}}row.classList.toggle("has",l!=null||r!=null);row.classList.toggle("over",typeof l==="number"&&typeof r==="number"&&r>l);return}
  const cb=t;if(!cb.matches("input[type=checkbox][data-k]"))return;
  incBifa(cb.dataset.k,cb.checked);
});
document.querySelectorAll("nav.tabs button").forEach(b=>b.addEventListener("click",heading));

$("#evUpload").onclick=()=>$("#evInput").click();
$("#evNou").onclick=()=>enStart({});
$("#evArh").onclick=()=>arhOpen();
$("#evCal").onclick=()=>ciOpen(0);
$("#evNec").onclick=()=>ncOpen();
$("#evInput").onchange=async ev=>{
  const f=ev.target.files[0];ev.target.value="";if(!f)return;
  try{if(window.needXLSX)await window.needXLSX()}catch(e){}
  if(typeof XLSX==="undefined"){showErr("Cititorul de Excel nu s-a încărcat. Verifică internetul și încearcă din nou.");return}
  let next;
  try{
    const wb=XLSX.read(await f.arrayBuffer(),{type:"array"});
    const aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:null})
      .map(r=>{r=(r||[]).map(v=>blank(v)?null:v);while(r.length&&r[r.length-1]===null)r.pop();return r});
    while(aoa.length&&!aoa[aoa.length-1].length)aoa.pop();
    parseAOA(aoa,f.name);
    next={fileName:f.name,aoa};
  }catch(err){showErr(`Nu am putut citi „${f.name}”. ${err.message||""}`);return}
  showErr("");
  const btn=$("#evUpload"),label=btn.textContent;btn.disabled=true;btn.textContent="Se încarcă…";
  const applyLocal=msg=>{EVD=next;store.set("events",EVD);route="ziua";store.set("evroute",route);loadData();render();toast(msg)};
  const a=await artReady;
  const t=parseTitle(f.name).big;
  if(!a||readOnly){applyLocal(`Evenimentele pentru ${t} sunt încărcate doar în acest browser.`);btn.disabled=false;btn.textContent=label;return}
  store.set("evroute","ziua");sess.set("open","");sess.set("okmsg",`Evenimentele pentru ${t} sunt încărcate pentru toată echipa.`);
  try{await a.publish(buildHTML(R,next));EVD=next;route="ziua";loadData();render();if(window.__stocIesire)window.__stocIesire(next);if(window.__stocRefresh)window.__stocRefresh()}
  catch(e){
    sess.set("open",null);sess.set("okmsg",null);
    const code=e&&e.code;
    if(code==="conflict")toast("Altcineva a salvat o versiune mai nouă. Pagina se reîncarcă; încarcă Excelul din nou după aceea.");
    else if(["not_writer","not_granted","consent_required","capability_disabled","capability_removed","not_declared"].includes(code)){setReadOnly();applyLocal("Nu ai drept să schimbi evenimentele pentru echipă. Le vezi doar în acest browser.")}
    else if(code==="rate_limited")toast("Prea multe salvări într-un timp scurt. Încearcă din nou peste un minut.");
    else toast("Încărcarea pentru echipă nu a reușit. Încearcă din nou.");
  }finally{if(document.contains(btn)){btn.disabled=false;btn.textContent=label}}
};

artReady.then(a=>{if(!a){const l=store.get("events",null);if(l&&l.aoa){EVD=l;loadData();render()}}});
window.__evRefresh=()=>rerender();   // nu și cât completezi o fișă: s-ar pierde ce ai scris
/* scrie un detaliu (ex. transportul) direct în fișa evenimentului: singurul loc de unde îl citește toată aplicația */
let metaQ=Promise.resolve();
function setMeta(col,L,val){const run=async()=>{
  const a=await artReady;if(!a||readOnly||!EVD)return false;
  const A=EVD.aoa.map(r=>(r||[]).slice());let r=A.findIndex((x,i)=>i>0&&x&&!blank(x[0])&&norm(x[0]).startsWith(L));
  if(r<0){const nr=new Array(A[0].length).fill(null);nr[0]=L;A.push(nr);r=A.length-1}   // la coadă: bifele țin de numărul rândului
  while(A[r].length<=col)A[r].push(null);if(typeof val==="function")val=val(A[r][col]);val=String(val||"").trim();
  if(String(A[r][col]??"")===val)return true;A[r][col]=val||null;const next={fileName:EVD.fileName,aoa:A};
  try{await a.publish(buildHTML(R,next));EVD=next;loadData();rerender();return true}
  catch(e){if(!(e&&e.code==="conflict"))toast("Nu s-a salvat în fișă. Verifică internetul și încearcă din nou.");return false}};
  return metaQ=metaQ.then(run,run)}
/* pentru navigare și pentru Pașii */
window.__evTitlu=heading;
window.__ev={
  ruta:()=>!D?"ziua":EN&&route==="nou"&&EN.col!=null?"ev":D.events.some(e=>e.id===route)?(fisaVeche()&&!SHOW_OLD?"ziua":"ev"):route,
  go:(r,m)=>{if(EN&&route==="nou")enGrab();if(m)evMode=m,store.set("evmode",m),GO_M=true;go(r)},
  ciorna:()=>EN?(EN.col!=null?"ev":"evl"):null,   // fișa începută și nesalvată: o găsești unde ai lăsat-o
  apropiat(){if(!D)return null;const t=dKey(new Date()),S=[...D.events].sort((a,b)=>(dKey(a.date)+(a.time||"99")).localeCompare(dKey(b.date)+(b.time||"99")));return (S.find(e=>evDay(e)>=t)||S[S.length-1]||{}).id||null},
  deschis:()=>D&&D.events.some(e=>e.id===route)?route:null,
  marfa:id=>{const e=D&&D.events.find(x=>x.id===id);return e?loadStats(e):{n:0,ok:0}},
  retur:id=>{const e=D&&D.events.find(x=>x.id===id);if(!e)return {n:0,ok:0};const s=retStats(e);return {n:s.all.length,ok:s.filled,fara:retFara(e).length}},
  modifica:id=>{const e=D&&D.events.find(x=>x.id===id);if(e)enFromEvent(e.col)},setMeta};
window.__cp={norm,KNOWN,CATS,QTY_CATS,parseAOA,evd:()=>EVD};
(async()=>{
  try{
    if(!window.claude||!window.claude.use)return;
    const db=await window.claude.use("db");if(!db)return;
    UAPI=await window.claude.use("user");
    if(UAPI){try{UID=await UAPI.id()}catch(e){}try{const c=await UAPI.can("data.write");if(c===false)canWrite=false}catch(e){}}
    DB=db;subscribe();rerender();
  }catch(e){}
})();
loadData();render();
})();

/*@include stoc.js*//*@include contracte.js*//*@include oferte.js*/
/*@include qr.js*/
/*@include raport.js*/
/*@include disp.js*/
/*@include acces.js*/
/*@include meniu.js*/
/*@include bani.js*/
/*@include sapt.js*/
/*@include utilizare.js*/
/*@include navigatie.js*/
/*@include rezumat.js*/
/* After a save reloads the page, reopen what was being edited */
{const id=sess.get("open"),msg=sess.get("okmsg");sess.set("open",null);sess.set("okmsg",null);
 if(msg){toast(msg);if(id)openRecipe(id)}}
})();
