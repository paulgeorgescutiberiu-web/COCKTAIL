/* ---------- Acasă (26 dec. 2026, cerut de Paul) ----------
   Primul ecran al administratorului: căutarea, ce urmează, restanțele și 5 momente ale lucrului (MOM: „M-a contactat un client”…);
   apeși pe moment și vezi doar ce îți trebuie atunci. TOATE funcțiile (S), pe subiecte, stau jos, închise. Prima variantă, cu toate la vedere, nu i s-a părut intuitivă.
   Jos, bara fixă (Acasă · Calendar · Caută · Adaugă) înlocuiește taburile de sus. Ecranele din spate rămân cele vechi: aici doar se deschid.
   Funcție nouă în aplicație = un rând nou în S (nume, cuvinte de căutat, ce deschide). Barmanii nu au Acasă. */
(function(){
const F=window.CPFS,H=document.documentElement,main=document.querySelector("main"),tabs=document.querySelector("nav.tabs");
if(!F||!F.isAdmin||!H.classList.contains("grp")||!main||!window.__go)return;
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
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
  ["incarcare","Încărcare","bifat depozit masina plecare lista duba transport",laUrm("incarcare")],
  ["retur","Retur","intors ramas consumat inapoi sticle goale",laRetur],
  ["meniupers","Meniul personalizat","tema invitatie claude tiparit print",laUrm("fisa",".mp")]]],
 ["Evenimente",[
  ["cal","Calendar","evenimente program zile saptamana luna agenda",()=>go("cal")],
  ["rest","Restanțe","intarziat azi urgent de facut",()=>{go("ev:ziua");dupa("#calRest")}],
  ["nou","Eveniment nou","adauga fisa nunta botez petrecere",nou],
  ["defacut","De făcut","task sarcini pregatire depozit lista",()=>{go("ev:ziua");dupa("#aziSr")}],
  ["sezon","Sezonul","semafor viitor lipsa detalii sambete",()=>go("sezon")],
  ["preia","Preia din Google Calendar","import sincronizare",inCal("#evCal")],
  ["excel","Încarcă Excel","centralizator import fisier",()=>{go("ev:ziua");const b=document.getElementById("evUpload");if(b)b.click()}],
  ["arhiva","Săptămâni anterioare","arhiva trecute vechi istoric",inCal("#evArh")],
  ["chat","Spune-mi ce ai făcut","chat asistent dicteaza voce",()=>{go("ev:ziua");dupa(".sp-chat-d")}]]],
 ["Clienți",[
  ["cereri","Cereri de ofertă","lead whatsapp raspuns client nou solicitari mesaje",()=>{go("contracte");dupa(".qr-leads")}],
  ["cernou","Cerere nouă","adauga lead telefon",()=>{go("contracte");dupa("#v-contracte [data-ladd]","click")}],
  ["contracte","Contracte","client semnat avans diferenta",()=>go("contracte")],
  ["ctnou","Contract nou","adauga client semnatura",()=>{go("contracte");dupa('#v-contracte [data-c="new"]',"click")}],
  ["ofpers","Ofertă personalizată","pret discount reducere pdf client deviz calcul",()=>{of();dupa("[data-opers]","click")}],
  ["oferte","Oferte și meniuri (PDF)","pliant negru crem trimite all you can drink barmani lista preturi furnizor",of],
  ["domeniu","Doar meniu, fără contract","link alegere cocktailuri",()=>{go("contracte");dupa('#v-contracte [data-c="meniu"]',"click")}],
  ["necesar","Necesar client","lista cumparaturi bauturi",inCal("#evNec")],
  ["recom","Recomandări","multumiri cine aduce clasament",()=>go("recomandari")]]],
 ["Marfă",[
  ["total","Total săptămână","gheata lime menta fructe cantitati marfa",()=>go("marfa:total")],
  ["stoc","Stoc și comandă","furnizor alcool inventar lipsa depozit numar bautura aprovizionare",()=>go("marfa:stoc")],
  ["metro","Lista Metro","cumparaturi fructe magazin",()=>go("marfa:sapt")],
  ["premix","Premixuri","sirop pregatire preparare",()=>go("marfa:prep")],
  ["consum","Consum","excel raport sticle client factura",()=>go("marfa:consum")],
  ["preturi","Prețuri băuturi","cost sticla achizitie",()=>go("marfa:preturi")]]],
 ["Bani",[
  ["incas","Adaugă încasare","bani primit avans factura plata incasat bacsis",bani('[data-bn="new"][data-t="in"]')],
  ["chelt","Adaugă cheltuială","plata factura bon chirie cost chitanta cheltuieli platit cumparat benzina motorina",bani('[data-bn="new"][data-t="out"]')],
  ["luna","Luna asta","incasat cheltuit ramas profit",bani('[data-bn="v"][data-v="luna"]')],
  ["an","Raport și analiză","profit an grafic excel",bani('[data-bn="v"][data-v="an"]')],
  ["plata","Plata barmanilor","decont salarii profit eveniment raport ospatari onorariu",()=>go("raport")],
  ["tarife","Tarife și telefoane","barmani numere echipa numar",()=>{go("raport");dupa('[data-rp="tarife"]',"click","[data-rt]")}]]],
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
  ["backup","Backup","copie siguranta drive salvare date",()=>{go("date");dupa("#v-contracte [data-bk]")}],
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
let ON=false,DESCHIS="",TOATE=false;   // ce e deschis acum, ca să găsești la fel când te întorci pe Acasă
function porneste(id){const x=TOT().find(y=>y.id===id);if(!x)return;inchideMeniu();x.f()}

/* ---- ecranul ---- */
const V=document.createElement("section");V.id="v-acasa";V.setAttribute("aria-label","Acasă");
V.innerHTML=`<label class="hm-l" for="hmQ">Caută în toată aplicația</label><input id="hmQ" type="search" autocomplete="off" enterkeyhint="search" placeholder="Caută orice: client, buton, produs"><p id="hmMsg" aria-live="polite"></p><div id="hmRec"></div><div id="hmRez"></div><div id="hmCorp"></div>`;
main.prepend(V);
const q=V.querySelector("#hmQ"),MSG=V.querySelector("#hmMsg"),REC=V.querySelector("#hmRec"),REZ=V.querySelector("#hmRez"),CORP=V.querySelector("#hmCorp");
const but=x=>`<button type="button" class="hm-i" data-hm="${x.id}">${esc(x.t)}</button>`;
function corp(){const u=urm(),ur=deRetur(),r=document.querySelector("#calRest>summary"),rb=r&&r.querySelector("b"),rs=r&&r.querySelector("span"),urg=document.getElementById("calRest");
  const h=`<div class="hm-azi">${u?`<button type="button" class="hm-r" data-hmev="${esc(u.id)}"><small>Urmează${u.zi===azi()?" azi":""}</small><b>${esc(u.nume)}</b><span>${esc([C.ziSiData?C.ziSiData(u.zi):u.zi,u.ora,u.pers?u.pers+" persoane":""].filter(Boolean).join(" · "))}</span></button>`:`<button type="button" class="hm-r" data-hm="cal"><small>Urmează</small><b>Niciun eveniment în fișă</b><span>vezi Calendarul</span></button>`}
    <button type="button" class="hm-r${urg&&urg.classList.contains("urg")?" urg":""}" data-hm="rest"><small>De rezolvat</small><b>${esc(rb?rb.textContent:"Restanțe")}</b><span>${esc(rs?rs.textContent:"")}</span></button></div>
  <h2 class="hm-h">Ce faci acum?</h2><div class="hm-mom">${MOM.map(([k,t,d,L],n)=>{const o=DESCHIS===k;return `<div class="hm-mo${o?" on":""}"><button type="button" class="hm-mb" data-mom="${k}" aria-expanded="${o}"><i>${n+1}</i><span><b>${t}</b><small>${d}</small></span></button>${o?`<div class="hm-ml">${L.map(([id,n])=>{const e=id==="retur"?ur:id==="fisa"||id==="incarcare"?u:null;return `<button type="button" class="hm-i" data-hm="${id}">${esc(n)}${e?`<small>${esc(e.nume)}</small>`:""}</button>`}).join("")}</div>`:""}</div>`}).join("")}</div>
  <details class="hm-toate"${TOATE?" open":""}><summary>Toate funcțiile</summary>${S.map(([g,X])=>`<h2 class="hm-h">${g}${g==="Evenimentul următor"&&u?`<small>${esc(u.nume)}</small>`:""}</h2><div class="hm-g">${X.filter(faraCadou).map(x=>but({id:x[0],t:x[1]})).join("")}</div>`).join("")}</details>`;
  if(CORP.dataset.h!==h){CORP.dataset.h=h;CORP.innerHTML=h}}

/* ---- căutarea: ecranul; regulile de potrivire sunt în cautare.js ---- */
const Q=window.CPCauta,nrm=Q.nrm,SUG=6;   // câte sugestii se văd din prima; restul, sub „Arată toate” sau pe grupe
const GR=[["fn","Butoane"],["ev","Evenimente"],["cl","Clienți"],["bani","Bani"],["marfa","Marfă"],["ret","Rețete"],["ech","Echipă"],["doc","Documente"],["sr","De făcut"]];
/* ce a ales Paul (doar în telefonul lui): data viitoare iese mai sus; plus ultimele deschise */
let MEM={r:[],a:[]};try{const m=JSON.parse(localStorage.getItem("cp-cauta")||"null");if(m&&Array.isArray(m.r)&&Array.isArray(m.a))MEM=m}catch(e){}
function tine(x,txt){const t=nrm(txt);MEM.r=[x.key,...MEM.r.filter(k=>k!==x.key)].slice(0,12);
  if(t.length>1){const a=MEM.a.find(y=>y.q===t&&y.k===x.key);MEM.a=[{q:t,k:x.key,n:(a?a.n:0)+1},...MEM.a.filter(y=>y!==a)].slice(0,150)}
  try{localStorage.setItem("cp-cauta",JSON.stringify(MEM))}catch(e){}}
/* ce nu e deja în memorie se citește la prima căutare: telefoanele barmanilor, banii, săptămânile arhivate. Ecranul nu așteaptă după ele. */
let TELB=null,BANI=[],ARHV=[],CITIT=0,IDX=null,IDXt=0;const ARHC=new Map();
const sosit=()=>{IDX=null;if(ON&&q.value&&!REZ.contains(document.activeElement))cauta()};
function citeste(){if(CITIT)return;CITIT=1;
  F.fs.doc(`${F.base}/privat/echipa`).get().then(d=>{TELB=(d.exists&&d.data().tel)||{};sosit()}).catch(()=>{});
  if(window.__bani&&window.__bani.toate)window.__bani.toate().then(L=>{BANI=L;sosit()}).catch(()=>{});
  if(window.__arh)arhive().then(sosit).catch(()=>{})}
/* arhiva: întâi din telefon, dacă e aceeași versiune; altfel de pe server */
async function arhive(){const L=await window.__arh.list(),acum=(window.__cp.evd()||{}).fileName,out=[];
  await Promise.all(L.filter(x=>x.fileName!==acum).map(async x=>{const c=x.k+"|"+x.at;if(!ARHC.has(c)){const r=F.fs.doc(`${F.base}/config/${x.k}`);let d=null;
      try{d=await r.get({source:"cache"});if(!d.exists||d.data().at!==x.at)d=null}catch(e){d=null}
      try{d=d||await r.get();const o=JSON.parse(d.data().json),D=window.__cp.parseAOA(o.aoa,o.fileName);ARHC.set(c,D.events.map(e=>{const z=e.date?`${e.date.getFullYear()}-${String(e.date.getMonth()+1).padStart(2,"0")}-${String(e.date.getDate()).padStart(2,"0")}`:"";
        return {t:e.name,z,pers:typeof e.persons==="number"?e.persons:"",ech:(e.team||[]).join(", "),n:[...(e.notesRaw||[]),(e.menu||[]).join(", ")].join(" "),k:x.k,id:e.id}}))}catch(e){return}}
    out.push(...ARHC.get(c))}));ARHV=out}
const zi=d=>d&&C.ziSiData&&/^\d{4}-/.test(d)?C.ziSiData(d)+(d.slice(0,4)!==azi().slice(0,4)?" "+d.slice(0,4):""):"";
const titlu=s=>C.titlu?C.titlu(String(s||"")):String(s||"");
const rand=L=>L.filter(Boolean).join(" · ");
/* cum stă contractul: se vede în rândul mic și se poate căuta („nesemnat”, „avans neîncasat”) */
const stare=c=>{if(c.doarMeniu)return "";const semnat=!!(c.signedId||(c.portalResp&&c.portalResp.signedAt)||c.avansPlatit),v=(c.dataEv||"")>=azi();
  return !semnat?(v?"nesemnat":""):v?(c.avansPlatit?"":"avans neîncasat"):c.restPlatit?"":"diferență neîncasată"};
const texte=o=>Object.values(o||{}).filter(v=>typeof v==="string"&&/\s/.test(v.trim())).join(" ");
function date(){const X=[],QR=window.__qr?window.__qr.data():{CT:[],LEADS:[]},D=E().lista?E().lista():[],pune=(g,key,x)=>X.push({g,key,...x});
  D.forEach(e=>pune("ev","ev:"+e.id+":"+nrm(e.nume),{ev:e.id,t:e.nume,tip:"Eveniment",s:rand([zi(e.zi),e.ora,e.pers?e.pers+" persoane":""]),n:e.extra,z:e.zi,pl:1,f:()=>go("ev:"+e.id)}));
  QR.CT.forEach(c=>{const st=stare(c);pune("cl","ct:"+c.id,{t:titlu(c.nume||c.locatie),tip:"Contract",s:rand([titlu(c.nume?c.locatie:""),zi(c.dataEv),st]),k:[c.tel,c.email,c.localitate,c.pachetTip,c.sursa,c.recDe,c.tel?"telefon numar suna whatsapp":"",/neînc/.test(st)?"neplatit restanta":"",c.invitati?c.invitati+" invitati":""].join(" "),
    n:[...(Array.isArray(c.notes)?c.notes.map(x=>x&&x.t):[]),(c.portalResp||{}).obs,texte((c.portalResp||{}).det),texte(c.det)].filter(Boolean).join(" "),tel:c.tel,z:c.dataEv,f:()=>window.__ctShow(c.id)})});
  QR.LEADS.forEach(l=>pune("cl","ld:"+l.id,{t:titlu(l.nume||"Cerere fără nume"),tip:"Cerere de ofertă",s:rand([titlu(l.loc||l.evn||""),zi(l.data),!l.st&&!l.contactAt?"fără răspuns":""]),k:[l.tel,l.evn,l.rec,l.tel?"telefon numar suna whatsapp":""].join(" "),n:[l.msg,l.obs].filter(x=>typeof x==="string").join(" "),tel:l.tel,z:l.data,f:()=>{go("contracte");dupa(".qr-leads")}}));
  (E().retete?E().retete():[]).forEach(r=>pune("ret","rt:"+r.id,{t:r.name,tip:"Rețetă",s:r.base||"",k:"cocktail "+(r.ing||[]).map(i=>i.n).join(" "),f:()=>E().reteta(r.id)}));
  (E().produse?E().produse():[]).forEach(p=>pune("marfa","mf:"+nrm(p.t),{t:p.t+(p.n!=null?": "+String(p.n).replace(".",","):""),tip:"Marfă",s:"total în fișa săptămânii",k:"",f:()=>{go("marfa:total");dupa(()=>[...document.querySelectorAll("#evView .ev-trow2>div:first-child")].find(d=>d.textContent===p.t&&d.offsetParent))}}));
  Object.entries(TELB||{}).forEach(([n,t])=>pune("ech","br:"+nrm(n),{t:titlu(n),tip:"Barman",s:t,k:"echipa telefon numar suna whatsapp",tel:t,f:()=>go("echipa")}));
  if(window.__ofDocs)window.__ofDocs().forEach((d,i)=>pune("doc","dc:"+nrm(d.titlu),{t:d.titlu,tip:"Document",s:"de trimis clientului",k:"pdf oferta "+(d.desc||""),f:()=>{of();dupa(()=>{const b=document.querySelector(`#v-oferte [data-share="${i}"]`);return b&&b.offsetParent?b.closest(".of-card"):null})}}));
  if(window.__sarcini)window.__sarcini.list().forEach(x=>pune("sr","sr:"+x.id,{t:x.t,tip:"De făcut",s:x.zi?"până "+zi(x.zi):"",k:"sarcina task",z:x.zi||"",f:()=>{go("ev:ziua");dupa(()=>{const i=[...document.querySelectorAll("#aziSr [data-srk]")].find(y=>y.dataset.srk===x.id);return i&&i.closest("label")})}}));
  BANI.forEach(x=>pune("bani","bn:"+x.id,{t:x.nota||x.cat,tip:x.tip==="in"?"Încasare":"Cheltuială",s:rand([(x.tip==="in"?"+":"−")+x.lei,x.nota?x.cat:"",zi(x.data)]),k:[x.suma,x.met,x.firma].join(" "),z:x.data,pl:-4,
    f:()=>{go("bani");window.__bani.arata(x.k,x.id).then(()=>dupa(()=>{const b=[...document.querySelectorAll('#v-bani [data-bn="ed"]')].find(y=>y.dataset.id===x.id);return b&&b.closest(".bn-row")})).catch(()=>{})}}));
  ARHV.forEach(x=>pune("ev",`ar:${x.k}:${x.id}`,{t:x.t,tip:"Eveniment trecut",s:rand([zi(x.z),x.pers?x.pers+" persoane":"",x.ech]),k:"arhiva",n:x.n,z:x.z,pl:-2,
    f:()=>{go("ev:ziua");dupa("#evArh","tacut",()=>{const b=[...document.querySelectorAll('#evView [data-arh="restore"]')].find(y=>y.dataset.k===x.k);return b&&b.closest(".arh-i")})}}));
  return X}
/* lista pregătită se reface la câteva secunde sau când sosește ceva nou, nu la fiecare literă */
function lista(){if(!IDX||Date.now()-IDXt>4000){IDX=Q.index([...TOT().map(x=>({id:x.id,key:"f:"+x.id,g:"fn",t:x.t,tip:"",s:x.s,k:x.k,f:()=>porneste(x.id)})),...date()]);IDXt=Date.now()}return IDX}
/* „retur ioana”, „fișa corona”: direct partea aceea din eveniment */
const ACT=[["retur","Returul","retur"],["incarcare","Încărcarea","incarcare"],["fisa","Fișa","fisa"],["dosar","Dosarul","pasi"],["pasi","Dosarul","pasi"]];
function scurtaturi(txt,opt){const c=Q.cuv(txt),L=[];if(c.length<2)return L;
  const i=c.findIndex(w=>w.length>2&&ACT.some(a=>a[0].startsWith(w)||(w.length>4&&a[0].startsWith(Q.radacina(w)))));if(i<0)return L;const a=ACT.find(a=>a[0].startsWith(c[i])||(c[i].length>4&&a[0].startsWith(Q.radacina(c[i]))));
  const rest=c.filter((w,j)=>j!==i&&!Q.LEG.has(w));if(!rest.length)return L;
  const r=Q.cauta(lista().filter(o=>o.x.ev),rest.join(" "),opt);return r.gresit?L:r.R.slice(0,3).map(e=>({g:"ev",key:e.key+":"+a[2],t:`${a[1]}: ${e.t}`,tip:"Eveniment",s:e.s,f:()=>go(`ev:${e.ev}:${a[2]}`)}))}
function banNou(txt){const b=window.__bani&&window.__bani.nou&&Q.suma(txt);if(!b)return [];
  return [{g:"bani",key:"",t:`${b.tip==="in"?"Notez încasarea":"Notez cheltuiala"}: ${b.suma} ${b.moneda==="EUR"?"€":"lei"}`,tip:"Bani",s:rand([b.nota,"verifici și apeși Adaugă"]),f:()=>{go("bani");window.__bani.nou(b.tip,{suma:b.suma,moneda:b.moneda,nota:b.nota}).catch(()=>{})}}]}

/* literele scrise, subliniate în nume */
const marcat=(t,W)=>String(t??"").normalize("NFC").split(/([\p{L}\d%&]+)/u).map((c,i)=>{const w=i%2?W.filter(w=>nrm(c).startsWith(w)).sort((a,b)=>b.length-a.length)[0]:"";return w?`<mark>${esc(c.slice(0,w.length))}</mark>${esc(c.slice(w.length))}`:esc(c)}).join("");
/* găsit după ceva ce nu se vede în nume: se scrie ce anume (cuvântul înrudit, ingredientul, bucata din notiță) */
function deCe(x,W){const v=Q.cuv([x.t,x.tip,x.s].join(" ")),L=W.filter(w=>w.length>1&&!v.some(y=>y.startsWith(w)));if(!L.length)return "";
  const c=x.id||x.g==="ret"?Q.cuv(x.k).find(y=>L.some(w=>y.startsWith(w))):"";if(c)return marcat(c,W);const b=Q.bucata(x.n,L);return b?`„${marcat(b,W)}”`:""}
let AFIS=[],TOT_REZ=false,GRUPA="",ULTIM="";
function cauta(){const txt=q.value,gol=!nrm(txt);V.classList.toggle("cauta",!gol);if(txt!==ULTIM){TOT_REZ=false;GRUPA="";ULTIM=txt}
  if(gol){REZ.innerHTML="";MSG.textContent="";AFIS=[];corp();recente();return}
  REC.innerHTML="";citeste();const opt={azi:azi(),ales:MEM.a},r=Q.cauta(lista(),txt,opt),sus=[...banNou(txt),...scurtaturi(txt,opt)],R=[...sus,...r.R],gresit=r.gresit&&!sus.length;
  const nr={};R.forEach(x=>nr[x.g]=(nr[x.g]||0)+1);const G=GR.filter(g=>nr[g[0]]);if(!nr[GRUPA])GRUPA="";
  const S=GRUPA?R.filter(x=>x.g===GRUPA):R,max=60;AFIS=S.slice(0,TOT_REZ||GRUPA?max:SUG);
  MSG.textContent=!R.length?r.data?"Nu e nimic notat la data asta.":"Nimic găsit. Încearcă un singur cuvânt sau începutul numelui.":gresit?"Nu există exact așa. Poate căutai:":S.length>AFIS.length?`Primele ${AFIS.length} din ${S.length}`:`${S.length} ${S.length===1?"rezultat":"rezultate"}`;
  REZ.innerHTML=(R.length>SUG&&G.length>1?`<div class="hm-f" role="group" aria-label="Arată doar">${[["","Toate"],...G].map(([k,t])=>`<button type="button" data-gr="${k}" aria-pressed="${GRUPA===k}">${t} <small>${k?nr[k]:R.length}</small></button>`).join("")}</div>`:"")+
    AFIS.map((x,i)=>{const w=x.tel&&C.telWa?C.telWa(x.tel):"",d=deCe(x,r.W);return `<div class="hm-rz"><button type="button" data-rz="${i}"><b>${marcat(x.t,r.W)}</b><small>${[esc(rand([x.tip,x.s])),d].filter(Boolean).join(" · ")}</small></button>${x.tel?`<a class="btn" href="tel:${esc(String(x.tel).replace(/[^\d+]/g,""))}">Sună</a>${w?`<a class="btn" href="https://wa.me/${esc(w)}" target="_blank" rel="noopener">WhatsApp</a>`:""}`:""}</div>`}).join("")+
    (S.length>AFIS.length&&!TOT_REZ&&!GRUPA?`<button type="button" class="btn hm-tot" data-tot="1">Arată toate (${Math.min(S.length,max)})</button>`:"")}
/* căutarea goală, cu cursorul în ea: ultimele lucruri deschise de aici */
let RECX=[];
function recente(){if(!MEM.r.length||document.activeElement!==q||q.value){REC.innerHTML="";RECX=[];return}
  const K=new Map(lista().map(o=>[o.x.key,o.x]));RECX=MEM.r.map(k=>K.get(k)).filter(Boolean).slice(0,5);
  REC.innerHTML=RECX.length?`<p>Deschise recent</p><div class="hm-f">${RECX.map((x,i)=>`<button type="button" data-rec="${i}">${esc(x.t)}</button>`).join("")}</div>`:""}
function deschide(i){const x=AFIS[i];if(!x)return;if(x.key)tine(x,q.value);q.blur();x.f()}
q.addEventListener("input",cauta);q.addEventListener("focus",()=>{citeste();if(!q.value)recente()});
/* tastatura calculatorului: săgeți prin rezultate, Enter deschide, Escape golește */
q.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();deschide(0)}else if(e.key==="Escape"){q.value="";cauta()}else if(e.key==="ArrowDown"){const b=REZ.querySelector("[data-rz]");if(b){e.preventDefault();b.focus()}}});
REZ.addEventListener("keydown",e=>{const b=e.target.closest("[data-rz]");if(!b)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();(REZ.querySelector(`[data-rz="${+b.dataset.rz+(e.key==="ArrowDown"?1:-1)}"]`)||(e.key==="ArrowUp"?q:b)).focus()}else if(e.key==="Escape"){q.value="";q.focus();cauta()}});
/* ⌘K (Mac) sau Ctrl+K, de pe orice ecran; nu peste o fereastră deschisă */
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==="k"){const s=document.getElementById("sheet");if((s&&!s.hidden)||document.querySelector(".op-ov"))return;e.preventDefault();inchideMeniu();acasa();q.focus();q.select()}});
V.addEventListener("toggle",e=>{if(e.target.matches(".hm-toate"))TOATE=e.target.open},true);
V.addEventListener("click",e=>{const m=e.target.closest("[data-mom]");if(m){DESCHIS=DESCHIS===m.dataset.mom?"":m.dataset.mom;corp();const x=V.querySelector(`[data-mom="${m.dataset.mom}"]`);x.focus({preventScroll:true});x.parentNode.scrollIntoView({block:"nearest"});return}
  if(e.target.closest("[data-tot]")){TOT_REZ=true;cauta();const x=REZ.querySelector(`[data-rz="${SUG}"]`);if(x)x.focus({preventScroll:true});return}
  const gr=e.target.closest("[data-gr]"),rc=e.target.closest("[data-rec]");if(gr){GRUPA=gr.dataset.gr;cauta();REZ.querySelector(`[data-gr="${GRUPA}"]`).focus({preventScroll:true});return}
  if(rc){const x=RECX[+rc.dataset.rec];if(x){tine(x,"");x.f()}return}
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
const semn=()=>{B.querySelectorAll("[data-bar]").forEach(b=>{const k=b.dataset.bar;b.setAttribute("aria-current",(k==="acasa"&&ON)||(k==="cal"&&!ON&&document.querySelector('.grpnav [data-g="cal"][aria-current="page"]'))?"page":"false")})};
function arata(){if(ON)return;ON=true;tura++;CITIT=0;IDX=null;H.classList.add("la-acasa");q.value="";cauta();document.dispatchEvent(new Event("cp-acasa"));if(window.__evTitlu)window.__evTitlu();semn();window.scrollTo({top:0})}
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
