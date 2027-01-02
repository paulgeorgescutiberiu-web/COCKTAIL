/* ---------- Acasă (26 dec. 2026, cerut de Paul) ----------
   Primul ecran al administratorului: căutarea, ce urmează, restanțele și 5 momente ale lucrului (MOM: „M-a contactat un client”…);
   apeși pe moment și vezi doar ce îți trebuie atunci. TOATE funcțiile (S), pe subiecte, stau jos, închise. Prima variantă, cu toate la vedere, nu i s-a părut intuitivă.
   Jos, bara fixă (Acasă · Calendar · Caută · Adaugă) înlocuiește taburile de sus. Ecranele din spate rămân cele vechi: aici doar se deschid.
   Funcție nouă în aplicație = un rând nou în S (nume, cuvinte de căutat, ce deschide). Barmanii nu au Acasă. */
(function(){
const F=window.CPFS,H=document.documentElement,main=document.querySelector("main"),tabs=document.querySelector("nav.tabs");
if(!F||!F.isAdmin||!H.classList.contains("grp")||!main||!window.__go)return;
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nrm=s=>String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9%&]+/g," ").trim();
const E=()=>window.__ev,go=l=>window.__go(l),C=window.CPCore||{};
const spune=t=>{if(typeof toast==="function")toast(t)};
/* după ce s-a deschis ecranul, așteaptă elementul (unele se încarcă de pe server) și îl apasă sau îl arată */
let tura=0;
function dupa(sel,ce,apoi){const n=++tura,cauta=typeof sel==="function"?sel:()=>[...document.querySelectorAll(sel)].find(x=>ce==="tacut"||x.offsetParent);let i=0;
  (function f(){if(n!==tura)return;const x=cauta();if(!x){if(++i<60)setTimeout(f,100);return}
    if(ce==="click"||ce==="tacut"){x.click();if(apoi)dupa(apoi);return}
    for(let d=x.closest("details");d;d=d.parentElement&&d.parentElement.closest("details"))d.open=true;
    if(x.tagName==="DETAILS")x.open=true;
    x.scrollIntoView({block:"start",behavior:"auto"});window.scrollBy(0,x.closest("#v-contracte")&&document.querySelector(".ct-sbar")?-76:-12);x.classList.add("hm-arata");setTimeout(()=>x.classList.remove("hm-arata"),1800)})()}
const urm=()=>{const L=(E().lista?E().lista():[]).filter(e=>e.zi&&e.zi>=azi()).sort((a,b)=>(a.zi+(a.ora||"99")).localeCompare(b.zi+(b.ora||"99")));return L[0]||null};
const azi=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
/* returul se scrie în noaptea evenimentului sau a doua zi: cel de azi, altfel ultimul trecut, altfel următorul */
const deRetur=()=>{const L=(E().lista?E().lista():[]).filter(e=>e.zi&&e.zi<=azi()).sort((a,b)=>(b.zi+(a.ora||"99")).localeCompare(a.zi+(b.ora||"99")));return L[0]||urm()};
const laRetur=()=>{const e=deRetur();if(e)go(`ev:${e.id}:retur`);else{go("cal");spune("Nu ai niciun eveniment în fișă.")}};
const laUrm=(m,sel)=>()=>{const e=urm();if(!e){go("cal");spune("Nu ai niciun eveniment viitor în fișă. Alege-l din Calendar.");return}go(`ev:${e.id}:${m}`);if(sel)dupa(sel)};
/* „ev:ziua” = lista din Calendar, chiar dacă ai o fișă începută (ea rămâne păstrată) */
const inCal=(sel,ce)=>()=>{go("ev:ziua");dupa(sel,ce||"tacut")};
const nou=()=>{go("cal");if(!E().ciorna())dupa("#evNou","tacut");else spune("Ai o fișă începută și nesalvată: o continui.")};
const bani=(sel,ce)=>()=>{go("bani");dupa(sel,ce||"click")};
const of=()=>go("oferte");

/* [id, nume, cuvinte de căutat, ce face] */
const S=[
 ["Evenimentul următor",[
  ["dosar","Dosarul, pas cu pas","pasi etape contract transport print recenzie",laUrm("pasi")],
  ["fisa","Fișa evenimentului","marfa ora locatie echipa modifica",laUrm("fisa")],
  ["incarcare","Încărcare","bifat depozit masina plecare lista",laUrm("incarcare")],
  ["retur","Retur","intors ramas consumat inapoi",laRetur],
  ["meniupers","Meniul personalizat","tema invitatie claude tiparit print",laUrm("fisa",".mp")]]],
 ["Evenimente",[
  ["cal","Calendar","evenimente program zile saptamana luna",()=>go("cal")],
  ["rest","Restanțe","intarziat azi urgent de facut",()=>{go("ev:ziua");dupa("#calRest")}],
  ["nou","Eveniment nou","adauga fisa nunta botez petrecere",nou],
  ["defacut","De făcut","task sarcini pregatire depozit lista",()=>{go("ev:ziua");dupa("#aziSr")}],
  ["sezon","Sezonul","semafor viitor lipsa detalii sambete",()=>go("sezon")],
  ["preia","Preia din Google Calendar","import sincronizare",inCal("#evCal")],
  ["excel","Încarcă Excel","centralizator import fisier",()=>{go("ev:ziua");const b=document.getElementById("evUpload");if(b)b.click()}],
  ["arhiva","Săptămâni anterioare","arhiva trecute vechi istoric",inCal("#evArh")],
  ["chat","Spune-mi ce ai făcut","chat asistent dicteaza voce",()=>{go("ev:ziua");dupa(".sp-chat-d")}]]],
 ["Clienți",[
  ["cereri","Cereri de ofertă","lead whatsapp raspuns client nou",()=>{go("contracte");dupa(".qr-leads")}],
  ["cernou","Cerere nouă","adauga lead telefon",()=>{go("contracte");dupa("#v-contracte [data-ladd]","click")}],
  ["contracte","Contracte","client semnat avans diferenta",()=>go("contracte")],
  ["ctnou","Contract nou","adauga client semnatura",()=>{go("contracte");dupa('#v-contracte [data-c="new"]',"click")}],
  ["ofpers","Ofertă personalizată","pret discount reducere pdf client",()=>{of();dupa("[data-opers]","click")}],
  ["oferte","Oferte și meniuri (PDF)","pliant negru crem trimite all you can drink barmani lista preturi furnizor",of],
  ["domeniu","Doar meniu, fără contract","link alegere cocktailuri",()=>{go("contracte");dupa('#v-contracte [data-c="meniu"]',"click")}],
  ["necesar","Necesar client","lista cumparaturi bauturi",inCal("#evNec")],
  ["recom","Recomandări","multumiri cine aduce clasament",()=>go("recomandari")]]],
 ["Marfă",[
  ["total","Total săptămână","gheata lime menta fructe cantitati marfa",()=>go("marfa:total")],
  ["stoc","Stoc și comandă","furnizor alcool inventar lipsa depozit numar",()=>go("marfa:stoc")],
  ["metro","Lista Metro","cumparaturi fructe magazin",()=>go("marfa:sapt")],
  ["premix","Premixuri","sirop pregatire preparare",()=>go("marfa:prep")],
  ["consum","Consum","excel raport sticle client factura",()=>go("marfa:consum")],
  ["preturi","Prețuri băuturi","cost sticla achizitie",()=>go("marfa:preturi")]]],
 ["Bani",[
  ["incas","Adaugă încasare","bani primit avans factura plata",bani('[data-bn="new"][data-t="in"]')],
  ["chelt","Adaugă cheltuială","plata factura bon chirie cost",bani('[data-bn="new"][data-t="out"]')],
  ["luna","Luna asta","incasat cheltuit ramas profit",bani('[data-bn="v"][data-v="luna"]')],
  ["an","Raport și analiză","profit an grafic excel",bani('[data-bn="v"][data-v="an"]')],
  ["plata","Plata barmanilor","decont salarii profit eveniment raport",()=>go("raport")],
  ["tarife","Tarife și telefoane","barmani numere echipa",()=>{go("raport");dupa('[data-rp="tarife"]',"click","[data-rt]")}]]],
 ["Echipă și bar",[
  ["echipa","Cine poate lucra","disponibilitate barmani zile echipa confirmat",()=>go("echipa")],
  ["cod","Codul săptămânii","acces parola barmani intrare",()=>{go("echipa");dupa("[data-accopy],[data-acnou]")}],
  ["proc","Procedurile barmanilor","reguli bife citit",()=>{go("echipa");dupa("#v-echipa [data-prv]")}],
  ["retete","Rețetar","reteta cocktail ingrediente",()=>go("retete")],
  ["retnoua","Rețetă nouă","adauga cocktail",()=>{go("retete");dupa("#newBtn","click")}],
  ["qr","QR-uri pentru bar","cod scanare meniu pdf",inCal(".cal-alte [data-qrall]")]]],
 ["Firmă și promovare",[
  ["postari","Postări","instagram facebook poze programeaza",()=>go("postare")],
  ["feedback","Feedback de la invitați","recenzii pareri note",()=>go("feedback")],
  ["firma","Datele firmei","semnatura cui iban recenzie google",()=>go("date")],
  ["backup","Backup","copie siguranta drive",()=>{go("date");dupa("#v-contracte [data-bk]")}],
  ["uz","Ce se folosește","statistica butoane",()=>window.__uzRaport&&window.__uzRaport()],
  ["cadou","După program","cadou joc laborator cer",()=>go("cadou")]]]];
/* ce stă înăuntrul altor ecrane: nu are buton în listă, dar se găsește la căutare */
const ASC=[
  ["a-serii","Meniul serii pentru un eveniment","cocktailuri qr barmani",laUrm("fisa"),"în Fișa evenimentului → Modifică fișa"],
  ["a-baruri","Împarte evenimentul în mai multe baruri","doua baruri",laUrm("fisa"),"în Fișa evenimentului"],
  ["a-copiaza","Copiază marfa la alt eveniment","fisa duplica",laUrm("fisa"),"în Fișa evenimentului"],
  ["a-inreg","Înregistrarea întâlnirii cu clientul","transcriere rezumat audio",()=>go("contracte"),"pe cardul contractului"],
  ["a-notite","Notițe despre client","discutii",()=>go("contracte"),"pe cardul contractului → Mai mult"],
  ["a-multumiri","Mulțumiri după eveniment","recenzie google mesaj",()=>go("contracte"),"la Contracte, sus"],
  ["a-tema","Schimbă tema (luminoasă / întunecată)","negru alb culoare",()=>document.getElementById("themeBtn").click(),"butonul din dreapta sus"]];
const faraCadou=x=>x[0]!=="cadou"||!!document.querySelector('.grpnav [data-g="cadou"]');
const TOT=()=>S.flatMap(([g,L])=>L.filter(faraCadou).map(x=>({id:x[0],t:x[1],k:x[2],f:x[3],s:g}))).concat(ASC.map(x=>({id:x[0],t:x[1],k:x[2],f:x[3],s:x[4]})));

/* ---- momentele, în ordinea în care lucrează Paul: [cheie, titlu, ce cuprinde, [[funcția, cum îi spunem aici]]] ---- */
const MOM=[
 ["client","M-a contactat un client","cerere, ofertă, meniu, contract",[["cernou","Notez cererea"],["cereri","Cererile fără răspuns"],["ofpers","Fac o ofertă personalizată"],["oferte","Trimit meniul sau oferta PDF"],["ctnou","Fac contractul"]]],
 ["preg","Pregătesc evenimentul","fișa, comanda, cumpărăturile, echipa",[["nou","Eveniment nou"],["fisa","Fișa evenimentului"],["stoc","Comanda la furnizor"],["metro","Lista pentru Metro"],["premix","Premixurile"],["echipa","Cine poate lucra"]]],
 ["la","Sunt la eveniment","încărcare, retur, QR, rețete",[["incarcare","Încărcarea"],["retur","Returul"],["qr","QR-urile pentru bar"],["retete","Rețetarul"]]],
 ["gata","S-a terminat evenimentul","consum, rest de încasat, barmani, mulțumiri",[["consum","Consumul"],["rest","Ce am de încasat"],["plata","Plata barmanilor"],["a-multumiri","Mulțumirea către client"]]],
 ["bani","Bani","încasare, cheltuială, cum stă luna",[["incas","Am încasat"],["chelt","Am cheltuit"],["luna","Cum stă luna"],["an","Raportul pe an"]]]];
let DESCHIS="",TOATE=false;   // ce e deschis acum, ca să găsești la fel când te întorci pe Acasă
function porneste(id){const x=TOT().find(y=>y.id===id);if(!x)return;inchideMeniu();x.f()}

/* ---- ecranul ---- */
const V=document.createElement("section");V.id="v-acasa";V.setAttribute("aria-label","Acasă");
V.innerHTML=`<label class="hm-l" for="hmQ">Caută în toată aplicația</label><input id="hmQ" type="search" autocomplete="off" enterkeyhint="search" placeholder="Caută orice: client, buton, produs"><p id="hmMsg" aria-live="polite"></p><div id="hmRez"></div><div id="hmCorp"></div>`;
main.prepend(V);
const q=V.querySelector("#hmQ"),MSG=V.querySelector("#hmMsg"),REZ=V.querySelector("#hmRez"),CORP=V.querySelector("#hmCorp");
const but=x=>`<button type="button" class="hm-i" data-hm="${x.id}">${esc(x.t)}</button>`;
function corp(){const u=urm(),ur=deRetur(),r=document.querySelector("#calRest>summary"),rb=r&&r.querySelector("b"),rs=r&&r.querySelector("span"),urg=document.getElementById("calRest");
  const h=`<div class="hm-azi">${u?`<button type="button" class="hm-r" data-hmev="${esc(u.id)}"><small>Urmează${u.zi===azi()?" azi":""}</small><b>${esc(u.nume)}</b><span>${esc([C.ziSiData?C.ziSiData(u.zi):u.zi,u.ora,u.pers?u.pers+" persoane":""].filter(Boolean).join(" · "))}</span></button>`:`<button type="button" class="hm-r" data-hm="cal"><small>Urmează</small><b>Niciun eveniment în fișă</b><span>vezi Calendarul</span></button>`}
    <button type="button" class="hm-r${urg&&urg.classList.contains("urg")?" urg":""}" data-hm="rest"><small>De rezolvat</small><b>${esc(rb?rb.textContent:"Restanțe")}</b><span>${esc(rs?rs.textContent:"")}</span></button></div>
  <h2 class="hm-h">Ce faci acum?</h2><div class="hm-mom">${MOM.map(([k,t,d,L],n)=>{const o=DESCHIS===k;return `<div class="hm-mo${o?" on":""}"><button type="button" class="hm-mb" data-mom="${k}" aria-expanded="${o}"><i>${n+1}</i><span><b>${t}</b><small>${d}</small></span></button>${o?`<div class="hm-ml">${L.map(([id,n])=>{const e=id==="retur"?ur:id==="fisa"||id==="incarcare"?u:null;return `<button type="button" class="hm-i" data-hm="${id}">${esc(n)}${e?`<small>${esc(e.nume)}</small>`:""}</button>`}).join("")}</div>`:""}</div>`}).join("")}</div>
  <details class="hm-toate"${TOATE?" open":""}><summary>Toate funcțiile</summary>${S.map(([g,X])=>`<h2 class="hm-h">${g}${g==="Evenimentul următor"&&u?`<small>${esc(u.nume)}</small>`:""}</h2><div class="hm-g">${X.filter(faraCadou).map(x=>but({id:x[0],t:x[1]})).join("")}</div>`).join("")}</details>`;
  if(CORP.dataset.h!==h){CORP.dataset.h=h;CORP.innerHTML=h}}

/* ---- căutarea ---- */
let TELB=null;   // telefoanele barmanilor (privat/echipa), citite o dată, la prima căutare
function barmani(){if(TELB)return;TELB={};F.fs.doc(`${F.base}/privat/echipa`).get().then(d=>{TELB=(d.exists&&d.data().tel)||{};if(q.value)cauta()}).catch(()=>{TELB=null})}
const zi=d=>d&&C.ziSiData&&/^\d{4}-/.test(d)?C.ziSiData(d)+(d.slice(0,4)!==azi().slice(0,4)?" "+d.slice(0,4):""):"";
const titlu=s=>C.titlu?C.titlu(String(s||"")):String(s||"");
function date(){const X=[],Q=window.__qr?window.__qr.data():{CT:[],LEADS:[]},D=E().lista?E().lista():[];
  D.forEach(e=>X.push({t:e.nume,s:["Eveniment",zi(e.zi),e.ora,e.pers?e.pers+" persoane":""].filter(Boolean).join(" · "),k:e.extra,z:e.zi,f:()=>go("ev:"+e.id)}));
  Q.CT.forEach(c=>X.push({t:titlu(c.nume||c.locatie),s:["Contract",titlu(c.nume?c.locatie:""),zi(c.dataEv)].filter(Boolean).join(" · "),k:[c.locatie,c.tel,c.email,c.dataEv].join(" "),tel:c.tel,z:c.dataEv,f:()=>window.__ctShow(c.id)}));
  Q.LEADS.forEach(l=>X.push({t:titlu(l.nume||"Cerere fără nume"),s:["Cerere de ofertă",titlu(l.loc||l.evn||""),zi(l.data)].filter(Boolean).join(" · "),k:[l.tel,l.loc,l.evn,l.data].join(" "),tel:l.tel,z:l.data,f:()=>{go("contracte");dupa(".qr-leads")}}));
  (E().retete?E().retete():[]).forEach(r=>X.push({t:r.name,s:"Rețetă"+(r.base?" · "+r.base:""),k:"reteta cocktail "+(r.ing||[]).map(i=>i.n).join(" "),f:()=>E().reteta(r.id)}));
  (E().produse?E().produse():[]).forEach(p=>X.push({t:p.t+(p.n!=null?": "+String(p.n).replace(".",","):""),s:"Marfă · total în fișa săptămânii",k:"",f:()=>{go("marfa:total");dupa(()=>[...document.querySelectorAll("#evView .ev-trow2>div:first-child")].find(d=>d.textContent===p.t&&d.offsetParent))}}));
  Object.entries(TELB||{}).forEach(([n,t])=>X.push({t:titlu(n),s:"Barman · "+t,k:"barman echipa telefon "+t,tel:t,f:()=>go("echipa")}));
  if(window.__ofDocs)window.__ofDocs().forEach((d,i)=>X.push({t:d.titlu,s:"Document de trimis clientului",k:"pdf oferta "+(d.desc||""),f:()=>{of();dupa(()=>{const b=document.querySelector(`#v-oferte [data-share="${i}"]`);return b&&b.offsetParent?b.closest(".of-card"):null})}}));
  return X}
const SUG=6;   // câte sugestii se văd din prima; restul, sub „Arată toate”
let AFIS=[],TOT_REZ=false;
/* o literă greșită, lipsă, în plus sau două inversate, față de începutul cuvântului: „retru” ~ „retur”, „contarct” ~ „contract” */
const aproape=(w,c)=>{if(w.length<4||c.length<w.length-1)return false;
  const egal=(a,b)=>{let i=0;while(i<a.length&&a[i]===b[i])i++;return b.startsWith(a.slice(i+1),i+1)||b.startsWith(a.slice(i+1),i)||b.startsWith(a.slice(i),i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&b.startsWith(a.slice(i+2),i+2))};return egal(w,c)};
/* literele scrise, îngroșate în nume */
const marcat=(t,ws)=>String(t??"").normalize("NFC").split(/([\p{L}\d%&]+)/u).map((c,i)=>{const w=i%2?ws.filter(w=>nrm(c).startsWith(w)).sort((a,b)=>b.length-a.length)[0]:"";return w?`<mark>${esc(c.slice(0,w.length))}</mark>${esc(c.slice(w.length))}`:esc(c)}).join("");
/* butonul găsit după un cuvânt care nu e în numele lui: se scrie cuvântul, ca să se vadă de ce apare */
const deCe=(x,ws)=>{if(!x.id)return "";const n=` ${nrm(x.t)} ${nrm(x.s)}`,c=ws.filter(w=>!n.includes(" "+w)).map(w=>nrm(x.k).split(" ").find(y=>y.startsWith(w))).filter(Boolean);return c.length?` · <mark>${esc([...new Set(c)].join(", "))}</mark>`:""};
function cauta(){barmani();const txt=nrm(q.value),cif=q.value.replace(/\D/g,"");V.classList.toggle("cauta",!!txt);
  if(!txt){REZ.innerHTML="";MSG.textContent="";AFIS=[];corp();return}
  const W=txt.split(" "),tel=cif.length>=4&&/^[\d\s+().-]+$/.test(q.value.trim());
  const nota=(x,ws,lejer)=>{const t=nrm(x.t),k=nrm(x.k),s=nrm(x.s);
    if(tel)return x.tel&&String(x.tel).replace(/\D/g,"").includes(cif.replace(/^4?0/,""))?50:-1;
    let p=0;for(const w of ws){const cu=y=>(" "+y).includes(" "+w);if(cu(t))p+=t.startsWith(w)?16:10;else if(w.length>3&&t.includes(w))p+=5;else if(cu(k)||cu(s))p+=4;else if(lejer&&t.split(" ").some(c=>aproape(w,c)))p+=3;else if(lejer&&k.split(" ").some(c=>aproape(w,c)))p+=1;else return -1}
    if(x.id)p+=x.id.startsWith("a-")?0:3;if(x.z)p+=x.z>=azi()?2:0;return p};
  const T=[...TOT(),...date()],ia=(ws,lejer)=>T.map(x=>({x,p:nota(x,ws,lejer)})).filter(o=>o.p>=0).sort((a,b)=>{const c=(a.x.z||"").localeCompare(b.x.z||"");return b.p-a.p||(a.x.z&&b.x.z&&a.x.z<azi()&&b.x.z<azi()?-c:c)});   // cele viitoare: întâi cel mai apropiat; cele trecute: întâi cel mai recent
  let R=ia(W);if(!R.length&&!tel)R=ia(W.map(w=>w.length>4?w.slice(0,Math.max(4,w.length-2)):w));   // „facturi” găsește „factura”
  let gresit=false;if(!R.length&&!tel){R=ia(W,true);gresit=!!R.length}
  const cate=TOT_REZ?40:SUG;AFIS=R.slice(0,cate).map(o=>o.x);
  MSG.textContent=!R.length?"Nimic găsit. Încearcă un singur cuvânt sau începutul numelui.":gresit?"Nu există exact așa. Poate căutai:":R.length>AFIS.length?`Primele ${AFIS.length} din ${R.length}`:`${R.length} ${R.length===1?"rezultat":"rezultate"}`;
  REZ.innerHTML=AFIS.map((x,i)=>{const w=x.tel&&C.telWa?C.telWa(x.tel):"";return `<div class="hm-rz"><button type="button" data-rz="${i}"><b>${marcat(x.t,W)}</b><small>${esc(x.s)}${deCe(x,W)}</small></button>${x.tel?`<a class="btn" href="tel:${esc(String(x.tel).replace(/[^\d+]/g,""))}">Sună</a>${w?`<a class="btn" href="https://wa.me/${esc(w)}" target="_blank" rel="noopener">WhatsApp</a>`:""}`:""}</div>`}).join("")+(!TOT_REZ&&R.length>SUG?`<button type="button" class="btn hm-tot" data-tot="1">Arată toate (${Math.min(R.length,40)})</button>`:"")}
function deschide(i){const x=AFIS[i];if(!x)return;q.blur();if(x.id)porneste(x.id);else x.f()}
q.addEventListener("input",()=>{TOT_REZ=false;cauta()});
q.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();deschide(0)}else if(e.key==="Escape"){q.value="";cauta()}});
V.addEventListener("toggle",e=>{if(e.target.matches(".hm-toate"))TOATE=e.target.open},true);
V.addEventListener("click",e=>{const m=e.target.closest("[data-mom]");if(m){DESCHIS=DESCHIS===m.dataset.mom?"":m.dataset.mom;corp();const x=V.querySelector(`[data-mom="${m.dataset.mom}"]`);x.focus({preventScroll:true});x.parentNode.scrollIntoView({block:"nearest"});return}
  if(e.target.closest("[data-tot]")){TOT_REZ=true;cauta();const x=REZ.querySelector(`[data-rz="${SUG}"]`);if(x)x.focus({preventScroll:true});return}
  const r=e.target.closest("[data-rz]"),b=e.target.closest("[data-hm]"),v=e.target.closest("[data-hmev]");
  if(r)deschide(+r.dataset.rz);else if(b)porneste(b.dataset.hm);else if(v)go("ev:"+v.dataset.hmev)});

/* ---- bara de jos ---- */
const ic=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const B=document.createElement("nav");B.className="hm-bar";B.setAttribute("aria-label","Navigare");
B.innerHTML=[["acasa","Acasă","M4 11l8-7 8 7M6 9.5V20h12V9.5"],["cal","Calendar","M5 6h14v14H5zM5 10h14M9 3v4M15 3v4"],["cauta","Caută","M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20"],["plus","Adaugă","M12 5v14M5 12h14"]].map(([k,t,p])=>`<button type="button" data-bar="${k}">${ic(p)}<span>${t}</span></button>`).join("");
document.body.appendChild(B);H.classList.add("cu-bara");
let M=null;
function inchideMeniu(){if(M){M.remove();M=null}}
function meniu(){if(M){inchideMeniu();return}const T=TOT();M=document.createElement("div");M.className="hm-ov";
  M.innerHTML=`<div class="hm-m" role="dialog" aria-label="Adaugă"><b>Ce adaugi?</b><div class="hm-g">${["nou","cernou","ctnou","ofpers","incas","chelt","defacut","retnoua"].map(id=>T.find(x=>x.id===id)).map(x=>but(x.id==="defacut"?{...x,t:"Ceva de făcut"}:x)).join("")}<button type="button" class="hm-i" data-inch="1">Renunță</button></div></div>`;
  M.addEventListener("click",e=>{const b=e.target.closest("[data-hm]");if(b)porneste(b.dataset.hm);else if(e.target===M||e.target.closest("[data-inch]"))inchideMeniu()});document.body.appendChild(M);M.querySelector("button").focus()}
document.addEventListener("keydown",e=>{if(e.key==="Escape")inchideMeniu()});
B.addEventListener("click",e=>{const b=e.target.closest("[data-bar]");if(!b)return;const k=b.dataset.bar;if(k==="plus"){meniu();return}inchideMeniu();
  if(k==="cal"){go("cal");return}acasa();if(k==="cauta"){q.focus();q.select()}});

/* ---- intrarea și ieșirea; butonul „înapoi” al telefonului duce Acasă, nu închide aplicația ---- */
let ON=false;
const semn=()=>{B.querySelectorAll("[data-bar]").forEach(b=>{const k=b.dataset.bar;b.setAttribute("aria-current",(k==="acasa"&&ON)||(k==="cal"&&!ON&&document.querySelector('.grpnav [data-g="cal"][aria-current="page"]'))?"page":"false")})};
function arata(){if(ON)return;ON=true;tura++;H.classList.add("la-acasa");q.value="";cauta();document.dispatchEvent(new Event("cp-acasa"));if(window.__evTitlu)window.__evTitlu();semn();window.scrollTo({top:0})}
function acasa(){const era=ON;arata();if(era){q.value="";cauta();window.scrollTo({top:0})}else if(history.state&&history.state.cp)history.back()}
function iesi(){if(!ON)return;ON=false;H.classList.remove("la-acasa");try{history.pushState({cp:1},"")}catch(e){}}
window.addEventListener("popstate",e=>{if(!(e.state&&e.state.cp)){inchideMeniu();arata()}});
tabs.addEventListener("click",e=>{if(e.target.closest("button[data-view]")){tura++;iesi()}},true);
document.addEventListener("cp-loc",semn);
document.addEventListener("cp-evd",()=>{if(ON&&!q.value)corp()});document.addEventListener("cp-restante",()=>{if(ON&&!q.value)corp()});
window.__acasa={on:()=>ON,arata:acasa,caut:t=>{acasa();q.value=t||"";cauta();q.focus()}};
if(history.state&&history.state.cp)try{history.replaceState(null,"")}catch(e){}   // după o reîncărcare
arata();
})();
