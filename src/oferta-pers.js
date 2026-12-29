/* ---------- Ofertă personalizată (Oferte → „Ofertă personalizată”, doar Paul) ----------
   Paul scrie clientul, data, locația, câți invitați, ce variante trimite și reducerile; aplicația face un PDF:
   prima pagină e a clientului (scrisă peste oferte/sablon-pers.pdf), apoi paginile scurte cu detaliile și meniul.
   Prețurile: din site-nou/preturi.js, cu aceeași formulă ca în calculatorul de pe site (preturi-pagina.js).
   PDF-ul se face în telefon (pdf-lib + fontkit, de pe jsdelivr); nu se salvează nimic în baza de date. */
(function(){
const F=window.CPFS;if(!F)return;
const P=window.CP_PRETURI||{},AI=P.allInclusive||[],BM=P.barmani||{},AVANS=P.avans||100;
const LIB={pdf:"https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js",fk:"https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js"};
const TAIL={ambele:["oferte/cp-ambele-variante-scurt.pdf",[2,3,4]],ai:["oferte/cp-scurt-all-you-can-drink.pdf",[1,2]],bm:["oferte/cp-scurt-barmani-consumatie.pdf",[1,2]]};
const SITE="https://cocktailphilosophy.ro/oferte/";
/* tipul evenimentului alege grafica (21 dec. 2026): nunta și botezul = luminos, crem + auriu; corporate = închis, cu „dumneavoastră”;
   petrecere = grafica de bază (sablon-pers.pdf + cp-*). Un stil cu `pdf` are 4 pagini: coperta, All you can drink, barmani, meniul */
const TIP={
  nunta:{t:"Nuntă",pdf:"oferte/pers-nunta.pdf",kicker:"OFERTĂ PENTRU NUNTA VOASTRĂ",ev:"nunta voastră",lum:true},
  botez:{t:"Botez",pdf:"oferte/pers-nunta.pdf",kicker:"OFERTĂ PENTRU BOTEZUL VOSTRU",ev:"botezul vostru",lum:true},
  corporate:{t:"Corporate",pdf:"oferte/pers-corporate.pdf",kicker:"OFERTĂ PENTRU",ev:"evenimentul dumneavoastră",dvs:true},
  petrecere:{t:"Petrecere privată",ev:"evenimentul vostru"}};
const CUL={lum:{INK:"#1A1A18",GOLD:"#A8772F",GREEN:"#76592B",MUT:"#5d5648",SAND:"#F6EEDC",LINE:"#e9dfc8",NUME:"#1A1A18",DET:"#4a443a",KICK:"#8A6528"},
  dvs:{INK:"#1A1A18",GOLD:"#B27A26",GREEN:"#1F2023",MUT:"#5a5a58",SAND:"#ECEBE6",LINE:"#dddcd6",NUME:"#FFFEF1",DET:"#e9e7df",KICK:"#E3B25C"},
  inchis:{INK:"#F1EEE2",GOLD:"#C9923A",GREEN:"#E3B25C",MUT:"#A8AE9F",SAND:"#222C26",LINE:"#34403A",CARD:"#1D2620",NUME:"#FFFEF1",DET:"#f3efdc",KICK:"#E3B25C"},
  baza:{INK:"#1A1A18",GOLD:"#C2862D",GREEN:"#2F5242",MUT:"#5d5d55",SAND:"#EFE7CF",LINE:"#e3dcc4",NUME:"#FFFEF1",DET:"#f3efdc"}};
/* 21 dec. 2026: Paul vrea deocamdată o singură grafică la toate ofertele (cea de bază). Celelalte sunt păstrate pentru mai târziu:
   STILURI=true readuce alegerea în formular */
const STILURI=false;
/* grafica de bază, pe fundal închis: aceleași poze, culori inversate (Paul, 21 dec. 2026). Și cp-scurt-*, cp-ambele-variante-scurt sunt pe închis;
   pentru varianta crem: INCHIS=false + PDF-urile cp-* scurte din istoricul git, de dinainte de 21 dec. 2026 */
const INCHIS=true;
if(INCHIS)Object.assign(TIP.petrecere,{pdf:"oferte/pers-inchis.pdf",kicker:"OFERTĂ PERSONALIZATĂ PENTRU",inchis:true,pretul:true});
/* pretul:true (Paul, 28 dec. 2026): paginile 2 și 3 din PDF nu mai au exemplele de preț, calculatorul (arată prețul fără reducere) și nici celelalte pachete de barmani;
   în locul lor scriem doar prețul clientului (caseta). Un stil fără `pretul` are încă prețurile standard și primește eticheta aurie. */
const tip=d=>STILURI&&TIP[d.tip]||TIP.petrecere,cul=d=>{const t=tip(d);return t.inchis?CUL.inchis:t.lum?CUL.lum:t.dvs?CUL.dvs:CUL.baza};

/* ---- prețurile ---- */
const PTS=AI.map(t=>[t[1]===null?375:(t[0]+t[1])/2,t[2]]);
function pretAI(n){if(!PTS.length||!(n>0))return null;if(n<=PTS[0][0])return PTS[0][1];const L=PTS[PTS.length-1];if(n>=L[0])return L[1];
  for(let i=1;i<PTS.length;i++){const a=PTS[i-1],b=PTS[i];if(n<=b[0])return Math.round((a[1]+(b[1]-a[1])*(n-a[0])/(b[0]-a[0]))*10)/10}return L[1]}
const barmaniPt=n=>n>250?3:n>100?2:1;   // 1 până la 100 de invitați, 2 pentru 100–250, 3 peste 250
/* reducerea: „10%” sau o sumă în euro („1,5”); întoarce {pct} sau {eur} sau null */
/* reducerea: numărul din căsuță + unitatea aleasă lângă ea (% sau €); „10%” / „50 €” scrise de mână au prioritate.
   Greșeli prinse (21 dec. 2026, „15” luat drept 15 € a dat 0 €): peste 50% sau cel puțin cât prețul → eroare, nu ofertă */
function red(s,u){s=String(s||"").trim().replace(",",".");if(!s)return null;const m=s.match(/^(\d+(?:\.\d+)?)\s*(%|€|eur|euro)?$/i);if(!m)return {err:"nu e scrisă bine (ex. 10)"};
  const v=+m[1];if(!(v>0))return null;const pct=m[2]?m[2]==="%":u!=="eur";
  return pct?(v<=50?{pct:v}:{err:"e peste 50%"}):{eur:v}}
const aplica=(p,r)=>!r||r.err?p:r.pct?Math.round(p*(1-r.pct/100)*10)/10:Math.max(0,Math.round((p-r.eur)*10)/10);
/* fără numărul de invitați nu ghicim prețul pe invitat: oferta arată intervalul din lista de prețuri */
const AIMIN=AI.length?Math.min(...AI.map(t=>t[2])):0,AIMAX=AI.length?Math.max(...AI.map(t=>t[2])):0;
const interval=r=>r&&r.pct?[aplica(AIMIN,r),aplica(AIMAX,r)]:[AIMIN,AIMAX];
const nr1=v=>v.toLocaleString("ro-RO",{minimumFractionDigits:1,maximumFractionDigits:1});
const nr0=v=>Math.round(v).toLocaleString("ro-RO");
const prea=(r,p0)=>r&&r.eur&&p0!=null&&r.eur>=p0*0.5?{err:`de ${r.eur} € e prea mare (prețul e ${String(p0).replace(".",",")} €); poate voiai %?`}:r;
function calc(d){const n=Math.max(0,parseInt(d.inv,10)||0),o={n};
  if(d.ce!=="bm"){const p0=pretAI(n),r=prea(red(d.redAI,d.redAIu),p0);o.ai={p0,p:p0==null?null:aplica(p0,r),r};if(o.ai.p!=null)o.ai.tot=o.ai.p*n;else if(r&&r.eur)o.ai.r={err:"în € are nevoie de numărul de invitați; pune-o în %"}}
  if(d.ce!=="ai"){const k=+d.nb||barmaniPt(n),p0=BM[k]||null,r=prea(red(d.redBM,d.redBMu),p0);o.bm={k,estimat:!n&&!+d.nb,p0,p:p0==null?null:aplica(p0,r),r}}
  return o}
const ziua=iso=>{try{const[y,m,z]=String(iso).split("-").map(Number);if(!y)return "";return new Date(y,m-1,z).toLocaleDateString("ro-RO",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}catch(e){return iso}};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---- formularul ---- */
let D={tip:"petrecere",nume:"",data:"",loc:"",inv:"",ce:"ambele",redAI:"",redAIu:"pct",nb:"",redBM:"",redBMu:"pct",nota:""},busy=false,GATA=null;   // GATA = PDF-ul făcut deja pentru exact aceste date (vezi trimite)
try{const s=JSON.parse(localStorage.getItem("cp-oferta-pers")||"null");if(s)D={...D,...s,nume:"",data:"",loc:"",inv:"",redAI:"",redBM:"",nota:"",nb:""}}catch(e){}
let O=null;
function close(){if(O){O.remove();O=null}}
function rezumat(){const c=calc(D),L=[];
  if(c.ai){if(c.ai.r&&c.ai.r.err)L.push(`<span class="op-err">Reducerea la All you can drink ${c.ai.r.err}.</span>`);
    else if(!c.n){const [a,b]=interval(c.ai.r);L.push(`<b>All you can drink:</b> între ${nr1(a)} și ${nr1(b)} € / invitat, în funcție de câți sunt. Scrie numărul de invitați pentru prețul exact.`)}
    else L.push(`<b>All you can drink:</b> ${c.ai.p0!=null&&c.ai.p!==c.ai.p0?`<s>${nr1(c.ai.p0)} €</s> `:""}${nr1(c.ai.p)} € / invitat · total estimat ${nr0(c.ai.tot)} € pentru ${c.n} invitați`)}
  if(c.bm){if(c.bm.r&&c.bm.r.err)L.push(`<span class="op-err">Reducerea la barmani ${c.bm.r.err}.</span>`);
    else if(c.bm.p0==null)L.push(`<span class="op-err">Nu am preț pentru ${c.bm.k} barmani.</span>`);
    else L.push(`<b>Barmani + consumație:</b> ${c.bm.k} ${c.bm.k===1?"barman":"barmani"} · ${c.bm.p!==c.bm.p0?`<s>${nr0(c.bm.p0)} €</s> `:""}${nr0(c.bm.p)} € + băutura cât se consumă`)}
  return `<div class="op-rez">${L.map(x=>`<p>${x}</p>`).join("")}</div>`}
function form(){const rowR=(k,l,eur)=>`<label>${l}<span class="op-red"><input data-op="${k}" value="${esc(D[k])}" placeholder="ex. 10" inputmode="decimal"><select data-op="${k}u"><option value="pct"${D[k+"u"]!=="eur"?" selected":""}>%</option><option value="eur"${D[k+"u"]==="eur"?" selected":""}>${eur}</option></select></span></label>`;
  const c=calc(D),rec=barmaniPt(c.n||0),row=(k,l,ph,t)=>`<label>${l}<input data-op="${k}" value="${esc(D[k])}" placeholder="${esc(ph||"")}"${t?` type="${t}"`:""}${k==="inv"?' inputmode="numeric"':""}></label>`;
  return `<div class="op-box" role="dialog" aria-label="Ofertă personalizată"><div class="st-top"><div><p class="ev-sub">Ofertă personalizată</p><p class="ev-file">Completezi ce știi (nimic nu e obligatoriu), apeși „Trimite clientului” și pleacă un PDF făcut pentru el: prima pagină cu numele lui și prețurile lui, apoi detaliile și meniul.</p></div><div class="st-acts"><button class="btn" data-opx="1">Închide</button></div></div>
  ${STILURI?`<p class="ev-sub" style="margin:12px 0 6px">Ce fel de eveniment e (alege grafica și tonul)</p>
  <div class="op-ce">${Object.entries(TIP).map(([v,x])=>`<label class="ct-opt"><input type="radio" name="opTip" value="${v}"${D.tip===v?" checked":""}><span>${x.t}</span></label>`).join("")}</div>`:""}
  <div class="st-meta">${row("nume","Numele clientului","ex. Ana & Mihai / Firma X")}${row("data","Data evenimentului","","date")}${row("loc","Locația","ex. Symphony by the Lake")}${row("inv","Câți invitați (adulți, estimat)","ex. 120")}</div>
  <p class="ev-sub" style="margin:12px 0 6px">Ce îi trimiți</p>
  <div class="op-ce">${[["ambele","Ambele variante"],["ai","Doar All you can drink"],["bm","Doar barmani + consumație"]].map(([v,t])=>`<label class="ct-opt"><input type="radio" name="opCe" value="${v}"${D.ce===v?" checked":""}><span>${t}</span></label>`).join("")}</div>
  <div class="st-meta">${D.ce!=="bm"?rowR("redAI","Reducere All you can drink (opțional)","€ / invitat"):""}
    ${D.ce!=="ai"?`<label>Câți barmani<select data-op="nb">${[1,2,3,4].map(k=>`<option value="${k}"${(+D.nb||rec)===k?" selected":""}>${k} ${k===1?"barman":"barmani"}${k===rec?" (recomandat)":""}</option>`).join("")}</select></label>${rowR("redBM","Reducere barmani (opțional)","€")}`:""}
    <label>Notă pentru client (opțional)<textarea data-op="nota" rows="2" maxlength="300" placeholder="ex. Includem și un cocktail cu numele vostru.">${esc(D.nota)}</textarea></label></div>
  <div id="opRez">${rezumat()}</div>
  <div class="st-save"><button class="btn" data-opv="1"${busy?" disabled":""}>Vezi PDF-ul</button> <button class="btn primary" data-ops="1"${busy?" disabled":""}>${busy?"Se pregătește…":gata()?"E gata: trimite-l":"Trimite clientului"}</button></div></div>`}
const gata=()=>GATA&&GATA.k===JSON.stringify(D)?GATA:null;
function paint(){if(!O)return;O.innerHTML=form()}
function open(){if(!F.isAdmin)return;close();O=document.createElement("div");O.className="op-ov";O.id="opOv";document.body.appendChild(O);paint();
  load(LIB.pdf,"PDFLib").then(()=>load(LIB.fk,"fontkit")).catch(()=>{});   // din timp, ca PDF-ul să fie gata repede după apăsare
  O.addEventListener("input",e=>{const k=e.target.dataset.op;if(!k)return;D[k]=e.target.value;lipsa();if(k==="inv"&&!D.nbSet){D.nb=""}if(k==="nb")D.nbSet=true;
    const r=O.querySelector("#opRez");if(r)r.innerHTML=rezumat();if(k==="inv"&&D.ce!=="ai"){const s=O.querySelector('[data-op="nb"]');if(s&&!D.nbSet){const rec=barmaniPt(parseInt(D.inv,10)||0);s.innerHTML=[1,2,3,4].map(q=>`<option value="${q}"${q===rec?" selected":""}>${q} ${q===1?"barman":"barmani"}${q===rec?" (recomandat)":""}</option>`).join("")}}});
  O.addEventListener("change",e=>{if(e.target.name==="opTip"){D.tip=e.target.value;return}
    if(e.target.name==="opCe"){D.ce=e.target.value;try{localStorage.setItem("cp-oferta-pers",JSON.stringify({ce:D.ce}))}catch(x){}paint()}
    else if(/u$/.test(e.target.dataset.op||"")){D[e.target.dataset.op]=e.target.value;const r=O.querySelector("#opRez");if(r)r.innerHTML=rezumat()}
    else if(e.target.dataset.op==="nb"){D.nb=e.target.value;D.nbSet=true;const r=O.querySelector("#opRez");if(r)r.innerHTML=rezumat()}});
  O.addEventListener("click",async e=>{const t=e.target;
    if(t===O||t.closest("[data-opx]")){close();return}
    const v=t.closest("[data-opv]"),s=t.closest("[data-ops]");if(!v&&!s)return;
    const [err,camp]=verif();if(err){toast(err);lipsa(err,camp);return}
    const g=gata();if(g&&s){try{await trimite(g.blob,g.name)}catch(x){console.warn(x)}return}
    busy=true;paint();
    try{const blob=await pdf(D),name=numeFisier(D);
      if(v){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.target="_blank";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);toast("Am descărcat PDF-ul. Dacă nu s-a deschis singur, e în Descărcări.")}
      else await trimite(blob,name)}
    catch(x){console.warn(x);toast("Nu am putut face PDF-ul. Verifică internetul și încearcă din nou.")}
    finally{busy=false;paint()}})}
/* datele lipsă nu opresc oferta (Paul, 29 dec. 2026); doar un preț greșit o oprește */
function verif(){const c=calc(D);
  if(c.ai&&c.ai.r&&c.ai.r.err)return [`Reducerea la All you can drink ${c.ai.r.err}.`,"redAI"];if(c.bm&&c.bm.r&&c.bm.r.err)return [`Reducerea la barmani ${c.bm.r.err}.`,"redBM"];
  if(c.bm&&c.bm.p0==null)return ["Nu am preț pentru atâția barmani.","nb"];return ["",""]}
/* ce lipsește se scrie sub câmpul lui, iar formularul merge acolo; fără argumente, șterge avertismentul */
function lipsa(msg,k){if(!O)return;O.querySelectorAll(".op-lipsa").forEach(x=>x.remove());O.querySelectorAll(".op-rosu").forEach(x=>x.classList.remove("op-rosu"));
  const i=msg&&O.querySelector(`[data-op="${k}"]`);if(!i)return;const p=document.createElement("span");p.className="op-err op-lipsa";p.textContent=msg;
  i.classList.add("op-rosu");i.closest("label").appendChild(p);i.focus({preventScroll:true});i.scrollIntoView({block:"center"})}
const fold=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\w]+/g," ").trim();
const numeFisier=d=>`Oferta Cocktail Philosophy - ${fold(d.nume)||fold(d.loc)||(d.data?d.data:"")||"personalizată"}.pdf`.replace("personalizată","personalizata");
function mesaj(d){const x=tip(d),z=d.data?` din ${ziua(d.data)}`:"",l=String(d.loc||"").trim()?`, de la ${String(d.loc).trim()}`:"",n=String(d.nume).trim();
  const doua=x.dvs?", cu cele două variante de colaborare și meniul. Dumneavoastră știți cel mai bine specificul evenimentului, așa că alegeți varianta potrivită; dacă aveți întrebări, vă recomandăm noi cu plăcere.":", cu cele două variante de colaborare și meniul. Voi știți cel mai bine specificul evenimentului, așa că alegeți varianta care vi se potrivește; dacă aveți dubii, vă recomandăm noi cu drag.";
  /* la corporate numele e de obicei al firmei, deci nu salutăm firma */
  const start=x.dvs?`Bună ziua! Vă mulțumim pentru interes.\nVă trimit oferta personalizată ${n?`pentru ${n}, `:""}pentru evenimentul`:`Bună ziua${n?", "+n:""}! Vă mulțumim pentru interes 🍸\nVă trimit oferta personalizată pentru ${x.ev}`;
  return `${start}${z}${l}${d.ce==="ambele"?doua:", împreună cu meniul."}\nNe confirmați și vă rezervăm data.\nToate detaliile sunt și pe site: ${SITE}\nO zi frumoasă,\nPaul · Cocktail Philosophy`}
async function trimite(blob,name){const msg=mesaj(D),file=new File([blob],name,{type:"application/pdf"});
  try{await navigator.clipboard.writeText(msg)}catch(e){}
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name,text:msg});toast("Mesajul e și copiat: dacă nu apare în WhatsApp, lipește-l.");return}}
  catch(e){if(e&&e.name==="AbortError")return;
    /* telefonul deschide „Trimite către” doar imediat după o apăsare; dacă PDF-ul a durat, îl păstrez și mai cer o apăsare */
    if(e&&e.name==="NotAllowedError"&&!gata()){GATA={k:JSON.stringify(D),blob,name};toast("PDF-ul e gata. Mai apasă o dată, pe „E gata: trimite-l”.");return}}
  /* calculator: se descarcă PDF-ul, iar WhatsApp se deschide cu mesajul; atașezi fișierul descărcat */
  const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
  window.open("https://wa.me/?text="+encodeURIComponent(msg),"_blank");toast("Am descărcat PDF-ul: atașează-l în WhatsApp.")}

/* ---- PDF-ul ---- */
function load(src,glob){return new Promise((res,rej)=>{if(window[glob])return res(window[glob]);const s=document.createElement("script");s.src=src;s.onload=()=>window[glob]?res(window[glob]):rej(new Error("load"));s.onerror=()=>rej(new Error("load"));document.head.appendChild(s)})}
const bytes=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.arrayBuffer()});
async function pdf(d){
  const L=await load(LIB.pdf,"PDFLib"),fk=await load(LIB.fk,"fontkit"),{PDFDocument,rgb}=L;
  const x=tip(d),tail=x.pdf?[x.pdf,{ambele:[2,3,4],ai:[2,4],bm:[3,4]}[d.ce]||[2,3,4]]:TAIL[d.ce]||TAIL.ambele;
  const [sab,tl,...fb]=await Promise.all([bytes(x.pdf||"oferte/sablon-pers.pdf"),bytes(tail[0]),...["anton","barlow-500","barlow-600","barlowc-600","barlowc-700"].map(f=>bytes(`oferte/fonturi/${f}.ttf`))]);
  const doc=await PDFDocument.create();doc.registerFontkit(fk);
  const [A,B5,B6,C6,C7]=await Promise.all(fb.map(b=>doc.embedFont(b,{subset:true})));
  const [p1]=await doc.copyPages(await PDFDocument.load(sab),[0]);doc.addPage(p1);
  const td=await PDFDocument.load(tl),rest=await doc.copyPages(td,tail[1].map(i=>i-1));rest.forEach(p=>doc.addPage(p));
  doc.setTitle(`Oferta Cocktail Philosophy${String(d.nume||"").trim()?" - "+d.nume:""}`);doc.setAuthor("Cocktail Philosophy");
  const f={A,B5,B6,C6,C7,cs:L.setCharacterSpacing};pagina1(p1,d,f,rgb);
  /* paginile cu prețurile standard: dacă varianta are reducere, scriem în antet prețul lor, ca să nu pară că reducerea a dispărut */
  const C=calc(d),pag=d.ce==="ambele"?{ai:rest[0],bm:rest[1]}:{[d.ce]:rest[0]};
  ["ai","bm"].forEach(k=>{const o=C[k];if(!o||!pag[k])return;if(x.pretul)caseta(pag[k],k,o,C.n,f,rgb);else if(o.p!==o.p0)eticheta(pag[k],k,o,f,rgb,x.dvs)});
  return new Blob([await doc.save()],{type:"application/pdf"})}
function pagina1(pg,d,f,rgb){
  const H=pg.getHeight(),W=pg.getWidth(),M=45.35,c=h=>rgb(parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255);
  const Q=cul(d),X=tip(d),dvs=!!X.dvs,INK=c(Q.INK),GOLD=c(Q.GOLD),GREEN=c(Q.GREEN),MUT=c(Q.MUT),SAND=c(Q.SAND),WHITE=c("#ffffff"),LINE=c(Q.LINE);
  const T=(s,x,yTop,font,size,color,opt)=>{pg.drawText(String(s),{x,y:H-yTop-size*0.8,font,size,color,...(opt||{})})};
  const wrap=(s,font,size,w)=>{const out=[];String(s).split("\n").forEach(par=>{let line="";par.split(/\s+/).forEach(word=>{const t=line?line+" "+word:word;if(line&&font.widthOfTextAtSize(t,size)>w){out.push(line);line=word}else line=t});out.push(line)});return out};
  const para=(s,x,yTop,font,size,color,w,lh)=>{const L=wrap(s,font,size,w);L.forEach((l,i)=>T(l,x,yTop+i*size*(lh||1.4),font,size,color));return yTop+L.length*size*(lh||1.4)};
  const fit=(s,font,max,w)=>{let z=max;while(z>16&&font.widthOfTextAtSize(s,z)>w)z-=1;return z};
  /* antetul: numele și detaliile */
  /* la nuntă și botez poza stă în dreapta, deci textul are doar jumătatea din stânga */
  const LT=X.lum?300:W-2*M,nume=(String(d.nume||"").trim()||X.ev).toUpperCase(),zn=fit(nume,f.A,38,LT);T(nume,M,100+(38-zn)*0.8,f.A,zn,c(Q.NUME));
  if(X.kicker){pg.pushOperators(f.cs(1.5));T(X.kicker,M,84+(38-zn)*0.4,f.C6,11,c(Q.KICK));pg.pushOperators(f.cs(0))}
  const det=[d.data?ziua(d.data):"",String(d.loc||"").trim(),calc(d).n?`${calc(d).n} invitați`:""].filter(Boolean),dt=det.join("  ·  ");
  if(X.lum&&det.length>1&&f.B5.widthOfTextAtSize(dt,12)>LT){const r1=det[0],r2=det.slice(1).join("  ·  ");T(r1,M,144,f.B5,11.5,c(Q.DET));let z2=11.5;while(z2>8&&f.B5.widthOfTextAtSize(r2,z2)>LT)z2-=0.5;T(r2,M,159,f.B5,z2,c(Q.DET))}
  else{let z1=12;while(z1>8&&f.B5.widthOfTextAtSize(dt,z1)>LT)z1-=0.5;T(dt,M,146,f.B5,z1,c(Q.DET))}
  const C=calc(d);let y=181.4+22;
  const intro=d.ce==="ambele"?`Mai jos găsiți cele două variante de colaborare, calculate pentru ${X.ev}. ${dvs?"Dumneavoastră știți":"Voi știți"} cel mai bine specificul ${X.t==="Nuntă"?"ei":"lui"}, așa că alegeți varianta care vi se potrivește; dacă nu sunteți siguri, vă ajutăm noi.`:`Mai jos găsiți oferta noastră, calculată pentru ${X.ev}.`;
  y=para(intro,M,y,f.B5,11.2,INK,W-2*M,1.45)+14;
  const boxes=[];if(C.ai)boxes.push("ai");if(C.bm)boxes.push("bm");
  const gap=16,bw=(W-2*M-gap*(boxes.length-1))/boxes.length,bh=172;
  boxes.forEach((k,i)=>{const x=M+i*(bw+gap),yt=y,pad=16,iw=bw-2*pad;
    pg.drawRectangle({x,y:H-yt-bh,width:bw,height:bh,color:c(Q.CARD||"#ffffff"),borderColor:LINE,borderWidth:0.8});
    T(boxes.length>1?`VARIANTA ${i+1}`:(dvs?"OFERTA DUMNEAVOASTRĂ":"OFERTA VOASTRĂ"),x+pad,yt+pad,f.C6,9,GOLD,{});
    T(k==="ai"?"ALL YOU CAN DRINK":"BARMANI + CONSUMAȚIE",x+pad,yt+pad+14,f.A,18,GREEN);
    {const o=C[k];if(o.p!==o.p0){const s=redTxt(k,o.r),bw2=f.C7.widthOfTextAtSize(s,10)+14;pg.drawRectangle({x:x+bw-pad-bw2,y:H-yt-pad-15,width:bw2,height:17,color:GOLD});T(s,x+bw-pad-bw2+7,yt+pad+3.5,f.C7,10,WHITE)}}
    let yy=yt+pad+44;
    if(k==="ai"&&!C.n){const [a,b]=interval(C.ai.r),big=`${nr1(a)} – ${nr1(b)} €`;
      T(big,x+pad,yy,f.A,24,INK);T("/ invitat",x+pad+f.A.widthOfTextAtSize(big,24)+5,yy+10,f.B5,10,MUT);
      yy+=34;T("În funcție de numărul de invitați",x+pad,yy,f.C7,13,INK);yy+=18;
      para("Cu cât sunteți mai mulți, cu atât scade prețul pe invitat. Băutură nelimitată din meniul ales, bar, pahare de sticlă, barmani, transport și taxa de vase incluse.",x+pad,yy+2,f.B5,9.6,MUT,iw,1.35)}
    else if(k==="ai"){const o=C.ai,big=`${nr1(o.p)} €`;
      if(o.p!==o.p0){const old=`${nr1(o.p0)} €`,ow=f.B5.widthOfTextAtSize(old,12);T(old,x+pad,yy+8,f.B5,12,MUT);pg.drawLine({start:{x:x+pad,y:H-yy-12.5},end:{x:x+pad+ow,y:H-yy-12.5},thickness:1,color:MUT});
        const bx=x+pad+ow+8;T(big,bx,yy,f.A,24,INK);T("/ invitat",bx+f.A.widthOfTextAtSize(big,24)+5,yy+10,f.B5,10,MUT)}
      else{T(big,x+pad,yy,f.A,24,INK);T("/ invitat",x+pad+f.A.widthOfTextAtSize(big,24)+5,yy+10,f.B5,10,MUT)}
      yy+=34;T(`Total estimat: ${nr0(o.tot)} €`,x+pad,yy,f.C7,13,INK);yy+=18;
      if(o.p!==o.p0)T(`Economisiți ${nr0((o.p0-o.p)*C.n)} € față de prețul standard`,x+pad,yy,f.B6,9.5,GOLD),yy+=14;
      para("Băutură nelimitată din meniul ales, bar, pahare de sticlă, barmani, transport și taxa de vase incluse.",x+pad,yy+2,f.B5,9.6,MUT,iw,1.35)}
    else{const o=C.bm,big=`${nr0(o.p)} €`;
      if(o.p!==o.p0){const old=`${nr0(o.p0)} €`,ow=f.B5.widthOfTextAtSize(old,12);T(old,x+pad,yy+8,f.B5,12,MUT);pg.drawLine({start:{x:x+pad,y:H-yy-12.5},end:{x:x+pad+ow,y:H-yy-12.5},thickness:1,color:MUT});T(big,x+pad+ow+8,yy,f.A,24,INK)}
      else T(big,x+pad,yy,f.A,24,INK);
      yy+=34;T(`${o.k} ${o.k===1?"barman":"barmani"}${o.estimat?" (până la 100 de invitați)":""} + băutura${o.estimat?"":", cât se consumă"}`,x+pad,yy,f.C7,13,INK);yy+=18;
      if(o.p!==o.p0)T(`Economisiți ${nr0(o.p0-o.p)} € față de prețul standard`,x+pad,yy,f.B6,9.5,GOLD),yy+=14;
      para("Băutura o aducem de la BetaPlus Sibiu, cu 8% reducere la bazele alcoolice; la final măsurăm fiecare sticlă și plătiți exact cât s-a băut.",x+pad,yy+2,f.B5,9.6,MUT,iw,1.35)}});
  y+=bh+8;
  if(boxes.some(k=>C[k].p!==C[k].p0)){T("Reducerea e deja scăzută din prețurile de mai sus."+(X.pretul?"":" În paginile următoare găsiți prețurile standard, fără reducere."),M,y,f.B6,9.5,GOLD);y+=18}
  else y+=10;
  /* regulile, pe scurt */
  const R=[];if(C.ai)R.push(`All you can drink: prețul pe invitat din această ofertă nu poate crește, oricât s-ar bea. Copiii, staff-ul și cele două gazde ale ${dvs?"evenimentului":X.t==="Nuntă"?"nunții":"petrecerii"} au gratuitate. Nota finală o facem după eveniment, doar pentru invitații prezenți.`);
  if(C.bm)R.push(`Barmani + consumație: dacă preferați să aduceți băutura din altă sursă, se adaugă un supliment de ${P.suplimentBauturaClient||30}% la tariful barmanilor.`);
  R.push(`La semnarea contractului se achită un avans de ${AVANS} €; restul, după eveniment, pe factură.`);
  R.forEach(s=>{pg.drawCircle({x:M+3.5,y:H-y-6,size:2.6,color:GOLD});y=para(s,M+12,y,f.B5,10,INK,W-2*M-12,1.4)+5});
  if(String(d.nota||"").trim()){y+=6;const L=wrap(String(d.nota).trim(),f.B6,10.5,W-2*M-28),hh=L.length*10.5*1.4+20;
    pg.drawRectangle({x:M,y:H-y-hh,width:W-2*M,height:hh,color:SAND});pg.drawRectangle({x:M,y:H-y-hh,width:3.4,height:hh,color:GOLD});
    L.forEach((l,i)=>T(l,M+14,y+10+i*10.5*1.4,f.B6,10.5,INK));y+=hh+8}
  y+=6;T("PAȘII URMĂTORI",M,y,f.C7,10,GREEN);y+=15;
  y=para("Ne confirmați varianta și vă rezervăm data. Apoi primiți linkul personal „Evenimentul tău”, unde alegeți cele 10 cocktailuri cu un clic. Detaliile complete și meniul sunt în paginile următoare.",M,y,f.B5,10,INK,W-2*M,1.4);
  const azi=new Date().toLocaleDateString("ro-RO",{day:"2-digit",month:"2-digit",year:"numeric"});
  T(`Ofertă emisă pe ${azi}`,M,754.3-22,f.B5,8.5,MUT)}

/* eticheta aurie din antetul paginilor standard: „Prețul vostru, cu reducere” */
const redTxt=(k,r)=>r.pct?`–${String(r.pct).replace(".",",")}%`:k==="ai"?`–${nr1(r.eur)} € / invitat`:`–${nr0(r.eur)} €`;
function eticheta(pg,k,o,f,rgb,dvs){   // bandă aurie lipită sub antet (antetul se termină la ~181 pt)
  const H=pg.getHeight(),W=pg.getWidth(),h=19,yt=181,M=45.35,INK=rgb(0.1,0.1,0.094);
  pg.drawRectangle({x:0,y:H-yt-h,width:W,height:h,color:rgb(0.761,0.525,0.176)});
  const a=`PREȚUL ${dvs?"DUMNEAVOASTRĂ":"VOSTRU"}, CU REDUCEREA DE ${redTxt(k,o.r).replace("–","")}: `,b=k==="ai"?`${nr1(o.p)} € / invitat`:`${nr0(o.p)} € (${o.k} ${o.k===1?"barman":"barmani"})`,c="   ·   Prețurile de mai jos sunt cele standard, fără reducere.";
  let z=9.5;const lat=()=>f.C7.widthOfTextAtSize(a+b,z)+f.B5.widthOfTextAtSize(c,z*0.95);while(z>6.5&&lat()>W-2*M)z-=0.25;
  const y=H-yt-h/2-z*0.35;pg.drawText(a,{x:M,y,font:f.C7,size:z,color:INK});const xa=M+f.C7.widthOfTextAtSize(a,z);
  pg.drawText(b,{x:xa,y,font:f.C7,size:z,color:rgb(1,1,1)});pg.drawText(c,{x:xa+f.C7.widthOfTextAtSize(b,z),y,font:f.B5,size:z*0.95,color:INK})}

/* paginile cu detalii: singurul preț e al clientului, într-o casetă verde, în locul rămas liber în oferte/pers-inchis.pdf */
function caseta(pg,k,o,n,f,rgb){
  const H=pg.getHeight(),M=45.35,w=504,ai=k==="ai",yt=236,h=ai?122:68,r=8,c=x=>rgb(parseInt(x.slice(1,3),16)/255,parseInt(x.slice(3,5),16)/255,parseInt(x.slice(5,7),16)/255);
  const ALB=c("#FFFEF1"),GOLD=c("#E3B25C"),STINS=c("#D9E3DC"),VERDE=c("#3A6652"),cuRed=o.p!==o.p0;
  const T=(s,x,y,font,size,color)=>{pg.drawText(s,{x,y:H-y,font,size,color});return x+font.widthOfTextAtSize(s,size)};   // y = linia de bază, de sus
  const vechi=(s,x,y,z)=>{const e=T(s,x,y,f.B5,z,STINS);pg.drawLine({start:{x,y:H-y+z*0.32},end:{x:e,y:H-y+z*0.32},thickness:1,color:STINS});return e+9};
  pg.drawSvgPath(`M${r},0 H${w-r} Q${w},0 ${w},${r} V${h-r} Q${w},${h} ${w-r},${h} H${r} Q0,${h} 0,${h-r} V${r} Q0,0 ${r},0 Z`,{x:M,y:H-yt,color:VERDE});
  const x1=M+22,x2=M+w/2+22,linie=(a,b)=>pg.drawLine({start:{x:M+w/2,y:H-a},end:{x:M+w/2,y:H-b},thickness:0.8,color:c("#5E8A75")});
  if(ai&&!n){const [a,b]=interval(o.r);T("PREȚUL VOSTRU",M,221.5,f.A,17,GOLD);
    T("PE INVITAT, ÎN FUNCȚIE DE NUMĂRUL DE INVITAȚI",x1,yt+30,f.C6,11,STINS);T(`${nr1(a)} – ${nr1(b)} €`,x1,yt+72,f.A,36,ALB);
    T(o.r&&o.r.pct?`Reducere ${redTxt(k,o.r).replace("–","")}, deja scăzută. Prețul exact, când știți câți invitați aveți`:"Prețul exact îl calculăm când știți câți invitați aveți",x1,yt+98,f.B5,10.5,STINS)}
  else if(ai){T("PREȚUL VOSTRU",M,221.5,f.A,17,GOLD);linie(yt+20,yt+h-20);
    T("PE INVITAT",x1,yt+30,f.C6,11,STINS);let x=x1;if(cuRed)x=vechi(`${nr1(o.p0)} €`,x,yt+72,15);T(`${nr1(o.p)} €`,x,yt+72,f.A,36,ALB);
    T(`TOTAL ESTIMAT, ${n} INVITAȚI`,x2,yt+30,f.C6,11,STINS);T(`${nr0(o.tot)} €`,x2,yt+72,f.A,36,ALB);
    if(cuRed){T(`Reducere ${redTxt(k,o.r).replace("–","")}, deja scăzută`,x1,yt+98,f.B6,10.5,GOLD);T(`Economisiți ${nr0((o.p0-o.p)*n)} €`,x2,yt+98,f.B6,10.5,GOLD)}
    else{T("Băutură nelimitată din meniul ales",x1,yt+98,f.B5,10.5,STINS);T("Plătiți doar pentru invitații prezenți",x2,yt+98,f.B5,10.5,STINS)}}
  else{linie(yt+14,yt+h-14);T(`${o.k} ${o.k===1?"BARMAN":"BARMANI"}${o.estimat?", PÂNĂ LA 100 DE INVITAȚI":""}`,x1,yt+23,f.C6,11,STINS);let x=x1;if(cuRed)x=vechi(`${nr0(o.p0)} €`,x,yt+53,14);T(`${nr0(o.p)} €`,x,yt+53,f.A,27,ALB);
    if(cuRed){T(`Reducere ${redTxt(k,o.r).replace("–","")}, deja scăzută`,x2,yt+30,f.B6,10.5,GOLD);T("Băutura se plătește separat, cât se consumă",x2,yt+48,f.B5,10.5,STINS)}
    else{T("Preț fix pentru tot evenimentul",x2,yt+30,f.B6,10.5,ALB);T("Băutura se plătește separat, cât se consumă",x2,yt+48,f.B5,10.5,STINS)}}}

/* butonul din Oferte (doar Paul) */
document.addEventListener("click",e=>{if(e.target.closest("[data-opers]"))open()});
window.__ofertaPers={calc,pretAI,red,mesaj,pdf,set:o=>{D={...D,...o}}};
})();
