
/* ---------- Stoc depozit ---------- */
(function(){
const CP=window.__cp, F=window.CPFS;
const V=$("#v-stoc");
if(!V)return;
const {norm,KNOWN,CATS,QTY_CATS,parseAOA}=CP;
const num=n=>{const r=Math.round(n*100)/100;return String(r).replace(".",",")};
const pnum=s=>{s=String(s??"").trim().replace(",",".");if(s==="")return null;const n=Number(s);return isFinite(n)?n:NaN};
const K=label=>norm(label).replace(/[.\/\[\]*~`#$]/g," ").replace(/\s+/g," ").trim();
const today=()=>{const d=new Date(),p=n=>String(n).padStart(2,"0");return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};
const fdate=s=>{if(!s)return"";const m=String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return `${m[3]}.${m[2]}.${m[1]}`;const d=new Date(s);return isNaN(d)?"":`${String(d.getDate()).padStart(2,"0")}.${String(d.getMonth()+1).padStart(2,"0")}.${d.getFullYear()}`};
const dsKey=f=>"d-"+String(f).replace(/[^A-Za-z0-9_\-.~:@+]/g,"-").slice(0,150);

let extraCat={}, docs={}, rets={}, retSubs={}, sub=null, mode="flux", q="", busy=false;
const admin=()=>!!(F&&F.isAdmin);

/* ---------- Citire factură din poză (Gemini prin Firebase AI Logic) ---------- */
const AI_VER="12.19.0", AI_MODELS=["gemini-3.5-flash","gemini-3.5-flash-lite","gemini-3.1-flash-lite"];
let aiP=null, aliasMap=null;
const hashK=s=>{let h=5381;for(const c of s)h=((h<<5)+h+c.charCodeAt(0))>>>0;return "a"+h.toString(36)};
function aiReady(){return !!(F&&F.recaptcha)}
function loadAI(){
  if(!aiP)aiP=(async()=>{
    const u=m=>`https://www.gstatic.com/firebasejs/${AI_VER}/firebase-${m}.js`;
    const [appM,acM,aiM]=await Promise.all([import(u("app")),import(u("app-check")),import(u("ai"))]);
    const app=appM.initializeApp(F.cfg,"cp-ai");
    const appCheck=acM.initializeAppCheck(app,{provider:new acM.ReCaptchaEnterpriseProvider(F.recaptcha),isTokenAutoRefreshEnabled:true});
    return {aiM,ai:aiM.getAI(app,{backend:new aiM.GoogleAIBackend()}),acM,appCheck};
  })().catch(e=>{aiP=null;throw e});
  return aiP;
}
function parseJSON(t){
  t=String(t||"").trim().replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/,"");
  const i=t.indexOf("{"),j=t.lastIndexOf("}");if(i<0||j<i)throw new Error("json");
  return JSON.parse(t.slice(i,j+1));
}
function aiErr(e){
  const m=String(e&&(e.message||e.code)||e).replace(/https?:\/\/\S+/g," ");
  if(/prepayment|credits are depleted|insufficient.?(funds|credit)/i.test(m))return "S-au terminat creditele plătite în avans pentru Gemini. Adaugă credit în Google AI Studio → Billing (proiectul cocktail-philosophy-dc34b).";
  if(/billing|API has not been used|disabled|SERVICE_DISABLED|not enabled/i.test(m))return "Serviciul Gemini nu e activat în proiectul Firebase (AI Logic → Get started).";
  if(/app.?check|appcheck|recaptcha|403|permission/i.test(m))return "Google a refuzat cererea: protecția App Check nu e încă activă. Verifică pașii de configurare din Firebase.";
  if(/\b429\b|quota|exhausted|rate.?limit/i.test(m))return "S-a atins limita gratuită de citiri pentru moment. Încearcă peste câteva minute sau mâine.";
  if(/failed to fetch|network|import|load failed|dynamically imported/i.test(m))return "Nu m-am putut conecta la serviciul de citire. Verifică internetul și încearcă din nou.";
  if(/blocked|safety|SAFETY|recitation/i.test(m))return "Google a refuzat să descrie poza (filtrul lor de siguranță). Încearcă altă poză.";
  if(/json/i.test(m))return "Nu am înțeles răspunsul. Încearcă o poză mai clară, dreaptă și bine luminată.";
  return "Citirea facturii nu a reușit. Încearcă din nou sau completează manual.";
}
function catalog(){
  const out={};
  Object.entries(KNOWN).forEach(([L,[label,cat]])=>{if(QTY_CATS.includes(cat))out[K(L)]={label,cat}});
  try{const D=parseAOA(CP.evd().aoa,CP.evd().fileName);D.items.forEach(it=>{if(QTY_CATS.includes(it.cat)){const k=K(it.excelLabel);out[k]=out[k]||{label:it.label,cat:it.cat}}})}catch(e){}
  Object.values(docs).forEach(d=>Object.keys(d.items||{}).forEach(k=>{if(!out[k])out[k]={label:(d.labels||{})[k]||k,cat:(d.cats||{})[k]||"altele"}}));
  Object.assign(out,extraCat);
  return out;
}

/* Ieșirea din stoc pentru un Excel încărcat */
window.__cpAI={loadAI,models:AI_MODELS,ready:aiReady,err:aiErr};
window.__stocAvail=()=>null;   // stocul nu se mai ține din facturi: fără avertismente în fișă
/* Pentru asistentul vocal: tot stocul, după ce s-au citit mișcările din depozit */
/* pentru Sofia și rezumat: ultima numărătoare minus necesarul evenimentelor bifate */
window.__stocAll=async()=>{if(!NX.loaded){loadCount();for(let i=0;i<40&&!NX.loaded;i++)await new Promise(r=>setTimeout(r,100))}
  const A=allArticles(fluxData());return Object.entries(A).filter(([k])=>typeof NX.count[k]==="number"||A[k].q>0).map(([k,x])=>{const h=NX.count[k];
    return {articol:x.label,categorie:x.cat,numarat:typeof h==="number"?h:null,necesar:Math.round(x.q*100)/100,stoc:typeof h==="number"?h:0,disponibil:typeof h==="number"?Math.round((h-x.q)*100)/100:-Math.round(x.q*100)/100,numarat_la:NX.at||null}})};
window.__stocDs=evd=>evd&&evd.fileName?dsKey(evd.fileName):"";
window.__stocIesire=async()=>{};   // nu se mai scade nimic automat: stocul e ce numeri

function subscribe(){
  if(sub||!F)return;
  sub=F.fs.collection(`${F.base}/stoc`).onSnapshot(snap=>{
    const next={};snap.docs.forEach(d=>next[d.id]=d.data());docs=next;loaded=true;
    Object.values(docs).filter(d=>d.tip==="iesire"&&d.ds&&!retSubs[d.ds]).forEach(d=>{
      retSubs[d.ds]=F.fs.collection(`${F.base}/retur/${d.ds}/events`).onSnapshot(s=>{
        const r={};s.docs.forEach(x=>{const y=x.data()||{};r[x.id]={items:y.items||{},extra:y.extra||{}}});rets[d.ds]=r;if(mode==="list")render();
      },()=>{});
    });
    if(mode==="list"||mode==="flux"&&!V.querySelector("[data-cnt]:focus"))render();
    document.dispatchEvent(new Event("cp-stoc"));
  },()=>{V.innerHTML=`<p class="notice">Stocul nu se poate încărca acum. Verifică internetul și reîncarcă pagina.</p>`});
}


/* ---------- Comandă la furnizor: ce lipsește din stoc (alcool și sucuri) ---------- */
const ORD_CATS=[{id:"alcool",sect:"alcool",name:"ALCOOL",color:"C00000"},{id:"soft",sect:"suc",name:"SUCURI / APE",color:"38761D"},{id:"garnish",sect:"",name:"GHEAȚĂ, FRUCTE, IERBURI",color:"6AA84F"},{id:"premix",sect:"",name:"PREMIXURI (le prepari tu)",color:"8E7CC3"},{id:"altele",sect:"",name:"ALTELE",color:"7F6000"}];
const FURN=C=>C.id==="alcool"||C.id==="soft";   // la furnizor pleacă doar alcoolul, apa și sucurile
const ordCat=c=>ORD_CATS.some(C=>C.id===c)?c:"altele";
let ord=null,ordFrom="flux";
const ORD_LOC_DEF="Str. Tractorului 4, Sibiu";
const ordTomorrow=()=>{const d=new Date();d.setDate(d.getDate()+1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const ordDayTxt=v=>{const m=String(v||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return "";const d=new Date(+m[1],+m[2]-1,+m[3]);
  return `${["duminică","luni","marți","miercuri","joi","vineri","sâmbătă"][d.getDay()]}, ${m[3]}.${m[2]}.${m[1]}`};
async function buildOrder(lipsa){
  const P=await window.__cx.loadPrices(),lines=[];
  {lipsa=lipsa||{};   // din „Necesar și comandă”: necesarul evenimentelor minus ce ai numărat în depozit
    Object.entries(lipsa).forEach(([k,x])=>{const C=ORD_CATS.find(c=>c.id===ordCat(x.cat));
      const row=C.sect?((P.rows||[]).find(r=>r.k===k&&r.s===C.sect)||(P.rows||[]).find(r=>r.k===k)):null;
      const f=row?(Number(row.f)||1):1,conv=f!==1;
      lines.push({cat:C.id,k,label:x.label,tip:row?row.tip:x.label,brand:row?row.brand:"",unit:C.id==="alcool"&&(conv||!row||!row.unit)?"sticlă 1 L":row&&row.unit?row.unit:"buc. (ca în fișă)",
        pret:null,est:conv,need:x.lipsa,q:Math.ceil(x.lipsa-1e-9)})});
    const o=ORD_CATS.map(c=>c.id);lines.sort((a,b)=>o.indexOf(a.cat)-o.indexOf(b.cat)||a.label.localeCompare(b.label,"ro"));
    return {lines,furnizor:P.furnizor||"",livrare:ordTomorrow(),loc:store.get("ordloc",ORD_LOC_DEF),hasBase:true,flux:true};
  }
  return {lines,furnizor:P.furnizor||"",livrare:ordTomorrow(),loc:store.get("ordloc",ORD_LOC_DEF),hasBase:true,flux:true};
}
function viewOrder(){
  let h=`<div class="st-top"><div><p class="ev-sub">Comandă la furnizor</p><p class="ev-file">${ord&&ord.flux?"Necesarul evenimentelor minus ce ai numărat în depozit.":"Alcool și sucuri care lipsesc din stoc după evenimentele încărcate."} Cantitățile sunt în aceleași unități ca în fișă (alcoolul în sticle de 1 L), rotunjite în sus. Le poți modifica. </p></div>
    <div class="st-acts"><button class="btn" data-a="cancel">Înapoi</button></div></div>`;
  if(!ord)return h+`<p class="ev-file">Se calculează…</p>`;
  if(!ord.hasBase)h+=`<div class="ev-alert">Nu ai făcut încă Inventarul, așa că aplicația pornește de la stoc 0 și pune pe listă tot ce s-a încărcat la evenimente.</div>`;
  if(!ord.lines.length)h+=`<div class="ev-ok">${ord.flux?"Nu lipsește nimic: ce ai în depozit acoperă evenimentele alese.":"Nu lipsește nimic la alcool și sucuri. Stocul acoperă evenimentele încărcate."} Poți adăuga mai jos ce vrei să comanzi.</div>`;
  h+=`<div class="st-meta"><label>Ziua livrării<input id="ordDay" type="date" value="${esc(ord.livrare)}"></label><label>Locația livrării<input id="ordLoc" value="${esc(ord.loc)}"></label></div>`;
  let notice=false;
  ORD_CATS.forEach(C=>{const L=ord.lines.map((l,i)=>[l,i]).filter(([l])=>l.cat===C.id);if(!L.length)return;
    if(!FURN(C)&&!notice){notice=true;h+=`<p class="ev-file nx-hint">Mai jos e ce lipsește în rest. <b>Nu intră</b> în comanda pentru furnizor (Excel și WhatsApp), e doar pentru tine.</p>`}
    h+=`<h2 class="ev-h2">${esc(C.name)}${FURN(C)?"":" · doar pentru tine"}</h2><div class="ev-list">`;
    L.forEach(([l,i])=>{
      h+=`<div class="st-in ord-row"><span><b>${esc(l.tip)}${l.brand?" "+esc(l.brand):""}</b><small>${l.manual?"adăugat de tine":`lipsesc ${num(l.need)} ${l.cat==="alcool"&&l.k!=="PROSECCO"?"sticle de 1 L":"(ca în fișă)"}`}</small></span>
        <span class="ord-q"><input class="ev-rin" inputmode="decimal" data-oq="${i}" value="${esc(num(l.q))}" aria-label="Cantitate de comandat"><small>${esc(l.unit)}</small></span></div>`});
    h+=`</div>`});
  const opts=Object.values(catalog()).map(x=>x.label).sort((a,b)=>a.localeCompare(b,"ro"));
  h+=`<div class="ord-add"><input data-on="tip" list="ordList" placeholder="Adaugă în comandă, ex: Lime" aria-label="Produs"><datalist id="ordList">${opts.map(o=>`<option value="${esc(o)}">`).join("")}</datalist>
    <input data-on="q" inputmode="decimal" placeholder="cant." aria-label="Cantitate"><input data-on="unit" placeholder="unitate" aria-label="Unitate">
    <select data-on="cat" aria-label="Secțiune"><option value="alcool" selected>Alcool</option><option value="soft">Sucuri / ape</option></select>
    <button class="btn" data-a="ordadd">+ Adaugă</button></div>`;
  if(!ord.lines.some(l=>FURN({id:l.cat})))return h;
  h+=`<div class="st-save"><button class="btn" data-a="ordcopy">Copiază pentru WhatsApp</button> <button class="btn primary" data-a="ordxl">Descarcă Excel</button></div>`;
  return h;
}
function grabOrder(){if(!ord)return;const d=V.querySelector("#ordDay"),lc=V.querySelector("#ordLoc");if(d)ord.livrare=d.value;if(lc){ord.loc=lc.value.trim();store.set("ordloc",ord.loc)}V.querySelectorAll("[data-oq]").forEach(i=>{const v=pnum(i.value);ord.lines[+i.dataset.oq].q=v==null||isNaN(v)?0:v})}
const ordDate=()=>{const d=new Date();return `${String(d.getDate()).padStart(2,"0")}.${String(d.getMonth()+1).padStart(2,"0")}.${d.getFullYear()}`};
function orderText(){
  const L=ord.lines.filter(l=>l.q>0&&FURN({id:l.cat}));
  return `Comandă Cocktail Philosophy, ${ordDate()}\n`+(ord.livrare?`Livrare: ${ordDayTxt(ord.livrare)}\n`:"")+(ord.loc?`Locație: ${ord.loc}\n`:"")+ORD_CATS.filter(FURN).map(C=>{const x=L.filter(l=>l.cat===C.id);return x.length?`\n${C.name}\n`+x.map(l=>`- ${l.tip}${l.brand?" "+l.brand:""}: ${num(l.q)} × ${l.unit}`).join("\n"):""}).join("")+"\n\nMulțumesc!";
}
async function orderExcel(btn){
  const lbl=btn.textContent;btn.disabled=true;btn.textContent="Se pregătește…";
  try{
    const XL=await window.__cx.loadExcelJS(),wb=new XL.Workbook(),ws=wb.addWorksheet("Comandă");
    ws.columns=[{width:26},{width:22},{width:12},{width:18}];
    const dash={style:"hair",color:{argb:"FF999999"}},B={top:dash,bottom:dash,left:dash,right:dash},money="#,##0.00";
    ws.mergeCells("A1:D1");ws.getCell("A1").value=`Comandă${ord.furnizor?" "+ord.furnizor:""}`;ws.getCell("A1").font={bold:true,size:15};
    ws.mergeCells("A2:D2");ws.getCell("A2").value=`Cocktail Philosophy · ${ordDate()}`;ws.getCell("A2").font={color:{argb:"FF555555"}};
    ws.getCell("A3").value="Livrare:";ws.getCell("A3").font={bold:true};ws.mergeCells("B3:D3");ws.getCell("B3").value=ordDayTxt(ord.livrare);
    ws.getCell("A4").value="Locație:";ws.getCell("A4").font={bold:true};ws.mergeCells("B4:D4");ws.getCell("B4").value=ord.loc||"";
    const hr=ws.getRow(6);["Produs","Brand","Cantitate","Unitate"].forEach((t,i)=>{const c=hr.getCell(i+1);c.value=t;c.font={bold:true};c.border=B;c.alignment={horizontal:"center"}});
    let rn=7;
    ORD_CATS.filter(FURN).forEach(C=>{const L=ord.lines.filter(l=>l.cat===C.id&&l.q>0);if(!L.length)return;
      ws.mergeCells(`A${rn}:D${rn}`);const sc=ws.getCell(`A${rn}`);sc.value=C.name;sc.font={bold:true,color:{argb:"FFFFFFFF"}};sc.fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF"+C.color}};rn++;
      L.forEach(l=>{const r=ws.getRow(rn);r.getCell(1).value=l.tip;r.getCell(2).value=l.brand||"";r.getCell(3).value=l.q;r.getCell(4).value=l.unit;
        r.getCell(1).font={bold:true};for(let i=1;i<=4;i++)r.getCell(i).border=B;rn++});
    });
    const buf=await wb.xlsx.writeBuffer(),d=new Date();
    const url=URL.createObjectURL(new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
    const a=document.createElement("a");a.href=url;a.download=`comanda_furnizor_${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}.xlsx`;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);toast("Excelul cu comanda e gata.");
  }catch(e){console.warn(e);toast("Nu am putut genera Excelul. Verifică internetul și încearcă din nou.")}
  btn.disabled=false;btn.textContent=lbl;
}

/* ---------- Necesar și comandă: evenimente → necesar → numeri în depozit → diferența = comanda la furnizor ----------
   Nu ține un stoc: numărătoarea se salvează în privat/numarare (doar ultima), ca s-o poți continua pe alt telefon. */
const NX={sel:null,selFile:"",count:{},names:{},at:null,by:"",loaded:false,loading:false,dirty:false,all:store.get("nxall","0")==="1"};
async function loadCount(){
  if(NX.loaded||NX.loading||!F)return;NX.loading=true;
  try{const s=await F.fs.doc(`${F.base}/privat/numarare`).get();if(s.exists){const d=s.data()||{};NX.count=d.counts||{};NX.names=d.names||{};NX.at=d.at||null;NX.by=d.by||""}}catch(e){console.warn("numarare",e)}
  NX.loaded=true;NX.loading=false;if(mode==="flux")render();
}
async function saveCount(quiet){
  const counts={};Object.entries(NX.count).forEach(([k,v])=>{if(typeof v==="number"&&isFinite(v))counts[k]=v});
  const at=new Date().toISOString();
  const A=allArticles(fluxData()),names={};Object.keys(counts).forEach(k=>{if(A[k])names[k]={label:A[k].label,cat:A[k].cat}});
  try{await F.fs.doc(`${F.base}/privat/numarare`).set({counts,names,at,by:F.NAME||""});NX.names=names;NX.at=at;NX.dirty=false;if(!quiet)toast("Numărătoarea e salvată.");return true}
  catch(e){toast("Nu am putut salva numărătoarea. Verifică internetul.");return false}
}
function fluxData(){
  const evd=CP.evd();if(!evd||!evd.aoa)return null;
  let D;try{D=parseAOA(evd.aoa,evd.fileName)}catch(e){return null}
  const t0=new Date();t0.setHours(0,0,0,0);
  if(!NX.sel||NX.selFile!==evd.fileName){NX.sel={};D.events.forEach(e=>NX.sel[e.id]=!(e.date&&e.date<t0));NX.selFile=evd.fileName}
  const need={};
  D.items.forEach(it=>{if(!QTY_CATS.includes(it.cat))return;
    const q=D.events.reduce((a,e)=>{if(!NX.sel[e.id])return a;const x=e.values[it.key];return a+(x&&typeof x.v==="number"&&x.v>0?x.v:0)},0);
    if(q<=0)return;const k=K(it.excelLabel||it.label);
    need[k]=need[k]||{label:it.label,cat:it.cat,q:0};need[k].q+=q});
  return {D,need,file:evd.fileName};
}
/* toate articolele pe care le poți număra: rândurile din fișă, ce ai numărat înainte și ce știe aplicația */
function allArticles(X){
  const A={},cat=catalog();
  Object.entries(cat).forEach(([k,x])=>{if(QTY_CATS.includes(x.cat))A[k]={label:x.label,cat:x.cat,q:0}});
  if(X)X.D.items.forEach(it=>{if(!QTY_CATS.includes(it.cat))return;const k=K(it.excelLabel||it.label);if(!A[k])A[k]={label:it.label,cat:it.cat,q:0}});
  Object.keys(NX.names||{}).forEach(k=>{if(!A[k])A[k]={label:NX.names[k].label,cat:NX.names[k].cat||"altele",q:0}});
  if(X)Object.entries(X.need).forEach(([k,n])=>{A[k]={...(A[k]||{}),...n}});
  return A;
}
const lipsaDe=(n,k)=>{const h=NX.count[k];return typeof h==="number"?Math.max(0,n.q-h):null};
function fluxLipsa(){const X=fluxData();if(!X)return {};const out={};Object.entries(X.need).forEach(([k,n])=>{const l=lipsaDe(n,k);const v=l==null?n.q:l;if(v>1e-9)out[k]={label:n.label,cat:n.cat,lipsa:v}});return out}
const evDay=d=>d?`${["dum","lun","mar","mie","joi","vin","sâm"][d.getDay()]} ${d.getDate()}.${String(d.getMonth()+1).padStart(2,"0")}`:"";
function viewFlux(){
  if(!NX.loaded)loadCount();
  if(!admin())return `<div class="ev-ok">Stocul și comanda le face Paul.</div>`;
  const X=fluxData(),A=allArticles(X);
  let h=`<div class="st-top"><div><p class="ev-sub">Stoc și comandă</p>
    <p class="ev-file">Numeri ce ai în depozit și scrii la „Am”. Aplicația scade din necesarul evenimentelor bifate și îți face comanda.</p></div></div>`;
  if(X)h+=`<h2 class="ev-h2">Evenimentele</h2><div class="nx-evs">`+X.D.events.map(e=>`<label class="nx-ev"><input type="checkbox" data-nxev="${esc(e.id)}"${NX.sel[e.id]?" checked":""}><span><b>${esc(e.name)}</b><small>${esc([evDay(e.date),e.persons?e.persons+" pers.":""].filter(Boolean).join(" · "))}</small></span></label>`).join("")+`</div>`;
  else h+=`<p class="ev-file nx-hint">Nu e încărcată fișa evenimentelor, așa că nu am necesar. Poți număra depozitul acum; comanda o faci după ce ai fișa.</p>`;
  const showAll=NX.all||!X||!Object.keys(X.need).length;
  const keys=Object.keys(A).filter(k=>showAll||A[k].q>0);
  h+=`<div class="nx-bar"><p class="ev-file">${NX.at?`Numărat ultima dată: <b>${fdate(NX.at)}, ${new Date(NX.at).toLocaleTimeString("ro-RO",{hour:"2-digit",minute:"2-digit"})}</b>. Verifică cifrele.`:"Alcoolul în sticle de 1 L, restul ca în fișă. Gol = nu am numărat."}</p>
    ${X&&Object.keys(X.need).length?`<label class="nx-tg"><input type="checkbox" data-nxall${showAll?" checked":""}> Tot depozitul</label>`:""}</div>`;
  if(!keys.length)h+=`<div class="ev-ok">Nu am încă articole. Fă o fișă de eveniment și revino.</div>`;
  CATS.filter(c=>QTY_CATS.includes(c.id)).forEach(c=>{
    const rows=keys.filter(k=>A[k].cat===c.id).sort((a,b)=>A[a].label.localeCompare(A[b].label,"ro"));if(!rows.length)return;
    h+=`<h2 class="ev-h2">${esc(c.name)}</h2><div class="ev-list"><div class="nx-row nx-head"><span>Articol</span><span>Necesar</span><span>Am</span><span>Lipsă</span></div>`;
    rows.forEach(k=>{const n=A[k],l=n.q>0?lipsaDe(n,k):0,hv=NX.count[k];
      h+=`<div class="nx-row"><span>${esc(n.label)}</span><b>${n.q>0?num(n.q):"—"}</b><input class="ev-rin" inputmode="decimal" data-cnt="${esc(k)}" value="${typeof hv==="number"?esc(num(hv)):""}" placeholder="?" aria-label="Am în depozit: ${esc(n.label)}"><b data-lp="${esc(k)}" class="${l==null?"nx-q":l>0?"neg":"nx-ok"}">${n.q>0?(l==null?"?":l>0?num(l):"✓"):""}</b></div>`});
    h+=`</div>`;
  });
  const n=Object.keys(fluxLipsa()).length;
  h+=`<div class="st-save">${X?`<button class="btn primary" data-a="nxorder">Fă comanda <span data-nxn>(${n} ${n===1?"articol":"articole"})</span></button>`:""}
    <button class="btn" data-a="nxnew">${NX.cfNew?"Sigur? Golește tot":"Numărătoare de la zero"}</button></div>
    <p class="ev-file">Ce scrii se salvează singur.</p>`;
  return h;
}

/* ---------- Afișare ---------- */
function groups(filterFn){
  const cat=catalog();
  return CATS.filter(c=>QTY_CATS.includes(c.id)).map(c=>({c,rows:Object.entries(cat).filter(([k,x])=>x.cat===c.id&&filterFn(k,x)).sort((a,b)=>a[1].label.localeCompare(b[1].label,"ro"))})).filter(g=>g.rows.length);
}
function render(){
  const y=window.scrollY,a=document.activeElement,fq=a&&a.classList&&a.classList.contains("st-q");
  V.innerHTML=mode==="comanda"?viewOrder():viewFlux();
  if(fq){const i=V.querySelector(".st-q");if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}
  window.scrollTo(0,y);
}
function grab(){if(mode==="comanda")grabOrder()}
const err=m=>{const e=$("#stErr");e.textContent=m;e.hidden=!m;if(m)e.scrollIntoView({block:"center"})};

V.addEventListener("input",e=>{if(e.target.classList.contains("st-q")){q=e.target.value;render();return}
  const c=e.target.closest("[data-cnt]");if(!c)return;const k=c.dataset.cnt,v=pnum(c.value);
  if(v==null||isNaN(v)||v<0)delete NX.count[k];else NX.count[k]=v;NX.dirty=true;
  const X=fluxData(),n=X&&X.need[k],o=V.querySelector(`[data-lp="${CSS.escape(k)}"]`);NX.cfNew=false;
  if(n&&o){const l=lipsaDe(n,k);o.textContent=l==null?"?":l>0?num(l):"✓";o.className=l==null?"nx-q":l>0?"neg":"nx-ok"}
  const b=V.querySelector("[data-nxn]");if(b){const m=Object.keys(fluxLipsa()).length;b.textContent=`(${m} ${m===1?"articol":"articole"})`}
  clearTimeout(NX.t);NX.t=setTimeout(()=>{if(NX.dirty)saveCount(true)},2500);
});
/* numărătoarea nu se pierde dacă închizi aplicația imediat după ce ai scris */
window.addEventListener("pagehide",()=>{if(NX.dirty)saveCount(true)});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"&&NX.dirty)saveCount(true)});
V.addEventListener("change",e=>{
  if(e.target.matches("[data-nxall]")){NX.all=e.target.checked;store.set("nxall",NX.all?"1":"0");render();return}
  const c=e.target.closest("[data-nxev]");if(!c)return;NX.sel[c.dataset.nxev]=c.checked;render()});
V.addEventListener("click",async e=>{
  const b=e.target.closest("[data-a]");if(!b||busy)return;
  const act=b.dataset.a;
  if(act==="nxsave"){busy=true;await saveCount();busy=false;return}
  if(act==="nxnew"){if(!NX.cfNew){NX.cfNew=true;render();return}NX.cfNew=false;NX.count={};NX.all=true;store.set("nxall","1");busy=true;await saveCount(true);busy=false;render();toast("Numărătoare nouă: scrie ce găsești în depozit.");return}
  if(act==="nxorder"){if(NX.dirty)saveCount(true);ordFrom="flux";mode="comanda";ord=null;render();window.scrollTo(0,V.offsetTop-10);
    buildOrder(fluxLipsa()).then(x=>{ord=x;if(mode==="comanda")render()}).catch(e=>{console.warn(e);toast("Nu am putut face comanda. Verifică internetul.")});return}
  if(act==="ordadd"){grabOrder();const g=n=>{const i=V.querySelector(`[data-on=${n}]`);return i?i.value.trim():""};const t=g("tip");if(!t){toast("Scrie produsul.");return}
    const q=pnum(g("q"));ord.lines.push({cat:g("cat")||"alcool",k:K(t),label:t,tip:t,brand:"",unit:g("unit")||"buc",pret:null,need:0,q:q==null||isNaN(q)?1:q,manual:true});render();return}
  if(act==="ordcopy"){grabOrder();const txt=orderText();if(window.__saptMark)window.__saptMark("comanda");
    try{await navigator.clipboard.writeText(txt);toast("Comanda e copiată. Lipește-o în WhatsApp la furnizor.")}
    catch(x){window.open("https://wa.me/?text="+encodeURIComponent(txt),"_blank")}return}
  if(act==="ordxl"){grabOrder();await orderExcel(b);if(window.__saptMark)window.__saptMark("comanda");return}
  if(act==="cancel"){ord=null;mode="flux";render();return}
});

let started=false;
let loaded=false;
function start(){if(started)return;started=true;mode="flux";if(loaded){render();return}V.innerHTML=`<p class="ev-file">Se încarcă stocul…</p>`;subscribe()}
document.querySelectorAll("nav.tabs button").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.view==="stoc")start()}));
if(store.get("tab","retete")==="stoc")start();
window.__stocRefresh=()=>{if(started&&mode==="flux")render();if(window.__saptRefresh)window.__saptRefresh()};
if(F&&F.isAdmin)setTimeout(subscribe,1500);
})();
