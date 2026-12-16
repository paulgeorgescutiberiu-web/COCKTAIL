/* ---------- Procedurile barmanului (fișa postului), dec. 2026 ----------
   1. După ce intră cu codul săptămânii, barmanul trece prin proceduri, pas cu pas, și confirmă că le-a citit. Fără confirmare nu ajunge în aplicație.
      Se cere o dată la fiecare cod nou sau când se schimbă textul (crește VER).
   2. În ziua evenimentului, oricine are codul bifează ce e făcut înainte și după eveniment (până a doua zi la prânz).
      Nu contează cum și-a scris numele: apar toate evenimentele zilei, iar dacă sunt mai multe și-l alege pe al lui.
   Se ține în documentul fiecărui om, unde are deja voie să scrie (fără reguli noi):
   oameni/{uid}.proc = {ok:{cod,v,at}, ev:{"<fișă>|<coloană>":{i:{<id>:at}, s:{<id>:at}}}}; debifat = "".
   Paul vede totul în Restul → Echipa. */
(function(){
const F=window.CPFS;if(!F||!F.fs)return;
const VER=1;
const PASI=[
  {t:"Igiena",p:"Lucrezi la vedere, aproape de invitați. Igiena este obligatorie.",l:["Părul este îngrijit, iar dacă e lung, prins.","Unghiile sunt scurte și curate.","Fără miros de transpirație sau alte mirosuri care pot deranja colegii ori invitații.","Te speli pe mâini înainte să începi și după fiecare pauză. Gheața o iei doar cu scafa.","Dacă fumezi: departe de bar, apoi bomboană mentolată și mâini spălate."]},
  {t:"Ținuta și conduita",l:["Ținuta și șorțul sunt călcate și curate, iar pantofii de lucru, curați.","Ajungi cu 15 minute înainte de ora stabilită, la depozit sau la locație. Este respect față de colegi.","Dacă întârzii sau nu mai poți veni, îl suni imediat pe Paul.","Zâmbești și saluți fiecare invitat.","Comunici deschis cu colegii.","La bar folosești telefonul doar pentru aplicație.","Nu bei alcool în timpul programului."]},
  {t:"Rolul tău la eveniment",p:"La eveniment reprezinți Cocktail Philosophy. Barmanul, ospătarul și bucătarul sunt la fel de importanți și niciunul nu îl poate înlocui pe celălalt. Respectul este obligatoriu între toți, inclusiv față de oamenii locației.",
   h:"Responsabilități",l:["Citești fișa evenimentului înainte să ajungi: ora, locul, meniul și ce a cerut clientul.","Prepari siropurile, infuziile, garnish-urile și cocktailurile exact după rețetar.","Ții barul curat și ordonat toată seara, nu doar la final.","Nu servești alcool minorilor. Cui a băut prea mult îi oferi apă sau un cocktail fără alcool.","Dacă un invitat întreabă de alergeni și nu știi sigur, verifici. Nu ghicești.","Dacă apare o problemă sau clientul cere ceva în plus, îl suni pe Paul. Nu promiți prețuri."]},
  {t:"Înainte de eveniment",b:"i"},
  {t:"După eveniment",b:"s"}];
const BIFE={
  i:[["incarcare","Verifici încărcarea în aplicație. Dacă lipsește ceva, îl anunți pe Paul înainte de plecare."],["montaj","Montezi barul, masa și mocheta. Totul este stabil și curat."],["fructe","Speli și tai fructele și pregătești garnish-urile."],["statie","Pregătești stația: gheață, băuturi la rece, siropuri, pahare și scule, fiecare la locul lor."],["meniu","Pui meniurile pe bar și verifici că ai tot ce trebuie pentru fiecare cocktail din meniul serii."],["gata","Barul este gata înainte să ajungă invitații."]],
  s:[["retur","Numeri tot ce a rămas, inclusiv sticlele începute, și scrii la Retur în aplicație."],["obs","Scrii la Observații ce s-a spart, ce lipsește și ce s-a stricat."],["curat","Cureți și igienizezi stația, cuvele și sculele."],["strans","Strângi, numeri și încarci tot echipamentul în mașină."],["gunoi","Duci gunoiul unde indică locația și lași locul curat."],["verificat","Mai verifici o dată locul, să nu rămână nimic, și anunți locația că pleci."]]};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const toast=m=>{const t=document.getElementById("toast");if(!t)return;t.textContent=m;t.classList.add("show");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("show"),3500)};
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const D=()=>window.__disp||{},firstN=n=>D().first?D().first(n):String(n||"").split(" ")[0].toUpperCase();
const gata=(x,b)=>BIFE[b].filter(([id])=>x&&x[b]&&x[b][id]).length;
const ora=a=>{const d=new Date(a);return isNaN(d)?"":d.toLocaleTimeString("ro-RO",{hour:"2-digit",minute:"2-digit"})};

/* ---------- fereastra ---------- */
let inapoi=null;
function fereastra(html,eticheta){
  let o=document.getElementById("procBox");
  if(!o){inapoi=document.activeElement;o=document.createElement("div");o.id="procBox";document.body.appendChild(o);document.documentElement.classList.add("pr-blocat");
    [...document.body.children].forEach(c=>{if(c!==o&&c.id!=="toast"&&c.tagName!=="SCRIPT"&&!c.inert){c.inert=true;c.dataset.prInert="1"}})}
  o.innerHTML=`<div class="pr-foaie" role="dialog" aria-modal="true" aria-label="${esc(eticheta)}">${html}</div>`;
  const t=o.querySelector("h2");if(t){t.tabIndex=-1;t.focus({preventScroll:true})}
  return o}
function inchide(){const o=document.getElementById("procBox");if(!o)return;o.remove();document.documentElement.classList.remove("pr-blocat");
  document.querySelectorAll("[data-pr-inert]").forEach(c=>{c.inert=false;delete c.dataset.prInert});
  if(inapoi&&document.contains(inapoi))inapoi.focus({preventScroll:true});inapoi=null}

/* ---------- citirea, pas cu pas; proba = doar răsfoire, nu salvează ---------- */
function citire(n,proba){
  const p=PASI[n],ult=n===PASI.length-1,L=p.b?BIFE[p.b].map(x=>x[1]):p.l;
  const o=fereastra(`<div class="pr-sus"><div class="pr-bara" role="img" aria-label="Pasul ${n+1} din ${PASI.length}">${PASI.map((_,i)=>`<i class="${i<=n?"on":""}"></i>`).join("")}</div>
      ${proba?`<button type="button" class="btn" data-pr="x">Închide</button>`:`<small>${n+1} din ${PASI.length}</small>`}</div>
    <div class="pr-text">${n===0&&!proba?`<p class="pr-salut">Salut, ${esc(F.NAME||"")}! Înainte să intri, citește procedurile.</p>`:""}
      <h2>${esc(p.t)}</h2>${p.p?`<p>${esc(p.p)}</p>`:""}${p.h?`<h3>${esc(p.h)}</h3>`:""}<ul>${L.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
      ${p.b?`<p class="pr-nota">Pe acestea le bifezi una câte una în ziua evenimentului, după ce sunt făcute.</p>`:""}</div>
    <div class="pr-jos">${n?`<button type="button" class="btn" data-pr="-">Înapoi</button>`:""}<button type="button" class="btn primary pr-ok" data-pr="+">${proba?(ult?"Închide":"Mai departe"):ult?"Am citit tot și le respect":"Am citit, OK"}</button></div>`,"Procedurile barmanului");
  o.onclick=e=>{const b=e.target.closest("[data-pr]");if(!b)return;const a=b.dataset.pr;
    if(a==="x")return inchide();if(a==="-")return citire(n-1,proba);
    if(!ult)return citire(n+1,proba);
    inchide();if(!proba)confirma()}}
const semn=()=>`${F.cod}|${VER}`;
let EU={};   // documentul meu: proc
function salveaza(part){return F.fs.doc(`${F.base}/oameni/${F.UID}`).set({proc:part},{merge:true}).catch(()=>toast("Nu am putut salva. Verifică internetul și mai încearcă o dată."))}
function confirma(){const ok={cod:F.cod,v:VER,at:new Date().toISOString()};
  EU.ok=ok;ls.set("cp-proc",semn());salveaza({ok});toast("Mulțumim! Paul vede că ai citit procedurile.");eu();card();deschideAzi()}

/* ---------- bifele din ziua evenimentului ---------- */
/* toate evenimentele de azi; cele de ieri rămân până la prânz, că programul se termină după miezul nopții.
   Cele la care îi găsesc numele în echipă sunt primele, dar numele nu e o condiție. */
function azi(){const w=D().weekEvents?D().weekEvents():{};if(!w.D)return [];
  const n=new Date(),a=iso(n),i=new Date(n);i.setDate(i.getDate()-1);const y=n.getHours()<12?iso(i):"",f=firstN(F.NAME);
  return w.D.events.map(e=>{const d=e.date||(w.D.title&&w.D.title.date);return {e,key:`${w.ds}|${e.col}`,d:d?iso(d):"",eu:!!f&&(e.team||[]).some(t=>firstN(t)===f)}})
    .filter(x=>x.d&&(x.d===a||x.d===y)).sort((p,q)=>p.d.localeCompare(q.d)||q.eu-p.eu)}
const alMeu=k=>(EU.ev||{})[k]||{};
function bife(x,b){
  const deseneaza=()=>{const m=alMeu(x.key)[b]||{},n=gata(alMeu(x.key),b),T=BIFE[b].length;
    const vechi=document.querySelector("#procBox .pr-text"),sus=vechi?vechi.scrollTop:0;
    const o=fereastra(`<div class="pr-sus"><div class="pr-bara" role="img" aria-label="${n} din ${T} făcute">${BIFE[b].map((_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")}</div><small>${n} din ${T}</small></div>
      <div class="pr-text"><p class="pr-salut">${esc(x.e.name)}</p><h2>${b==="i"?"Înainte de eveniment":"După eveniment"}</h2>
        <p class="pr-nota">Bifezi când treaba e gata la bar, chiar dacă a făcut-o un coleg.</p><div class="pr-bife">${BIFE[b].map(([id,t])=>`<button type="button" role="checkbox" aria-checked="${!!m[id]}" data-prb="${id}"><b aria-hidden="true">${m[id]?"✓":""}</b><span>${esc(t)}${m[id]?`<small>făcut la ${esc(ora(m[id]))}</small>`:""}</span></button>`).join("")}</div></div>
      <div class="pr-jos"><button type="button" class="btn${n===T?" primary":""} pr-ok" data-pr="x">${n===T?"Gata, toate sunt făcute":"Închide, continui mai târziu"}</button></div>`,"Procedurile de azi");
    const t=o.querySelector(".pr-text");if(t)t.scrollTop=sus;return o};
  const o=deseneaza();
  o.onclick=e=>{if(e.target.closest("[data-pr]")){inchide();return}
    const c=e.target.closest("[data-prb]");if(!c)return;const id=c.dataset.prb,v=(alMeu(x.key)[b]||{})[id]?"":new Date().toISOString();
    EU.ev={...(EU.ev||{}),[x.key]:{...alMeu(x.key),[b]:{...(alMeu(x.key)[b]||{}),[id]:v}}};
    salveaza({ev:{[x.key]:{[b]:{[id]:v}}}});deseneaza();card();
    const f=document.querySelector(`#procBox [data-prb="${id}"]`);if(f)f.focus({preventScroll:true})}}
function card(){const B=document.getElementById("procBanner");if(!B||F.isAdmin)return;
  const L=citit()?azi():[];
  B.innerHTML=(L.length>1?`<p class="ev-file pr-alege">Bifează la evenimentul la care lucrezi.</p>`:"")+L.map(x=>{const m=alMeu(x.key),r=(b,t)=>{const n=gata(m,b),T=BIFE[b].length;return `<button type="button" class="btn${n<T&&(b==="i"||gata(m,"i")===BIFE.i.length)?" primary":""}" data-prz="${b}" data-k="${esc(x.key)}">${n===T?"✓ ":""}${t} · ${n}/${T}</button>`};
    return `<div class="ac-box pr-card"><b>Procedurile de azi · ${esc(x.e.name)}</b><div class="qr-la">${r("i","Înainte")}${r("s","După")}</div></div>`}).join("")}
/* la prima intrare din ziua evenimentului, lista se deschide singură, o dată; la mai multe evenimente, doar dacă știu sigur care e al lui */
function deschideAzi(){if(!citit()||document.getElementById("procBox"))return;
  const L=azi(),M=L.filter(x=>x.eu),x=M.length===1?M[0]:L.length===1?L[0]:null;
  if(x&&gata(alMeu(x.key),"i")<BIFE.i.length&&ls.get("cp-proc-azi")!==x.key){ls.set("cp-proc-azi",x.key);bife(x,"i")}}

/* ---------- barmanul ---------- */
const citit=()=>!F.cod||ls.get("cp-proc")===semn()||!!(EU.ok&&EU.ok.cod===F.cod&&EU.ok.v===VER);
function eu(){const B=document.getElementById("procEu");if(B)B.innerHTML=`<p class="ev-file">${citit()&&F.cod?"✓ Ai confirmat procedurile. ":""}<button type="button" class="ev-link" data-prv="1">Citește procedurile</button></p>`}
document.addEventListener("click",e=>{
  const z=e.target.closest("[data-prz]");if(z){const x=azi().find(x=>x.key===z.dataset.k);if(x)bife(x,z.dataset.prz);return}
  if(e.target.closest("[data-prv]"))citire(0,true)});

/* ---------- Paul: cine a citit și ce a bifat fiecare ---------- */
let OAM=null,sub=null;
function adminStart(){if(sub)return;sub=F.fs.collection(`${F.base}/oameni`).onSnapshot(s=>{OAM=s.docs.map(d=>d.data()||{});admin()},()=>{OAM="err";admin()})}
function admin(){const B=document.getElementById("procAdm");if(!B||!F.isAdmin)return;
  let h=`<h2 class="ev-h2">Procedurile barmanului</h2>`;
  const buton=`<button type="button" class="btn" data-prv="1">Vezi ce citesc barmanii</button>`;
  if(!Array.isArray(OAM)){B.innerHTML=h+`<p class="ev-file">${OAM?"Nu am putut încărca confirmările. Verifică internetul.":"Se încarcă…"}</p>${buton}`;return}
  const st=window.__acces&&window.__acces.stare(),cod=st&&st.id;
  const ok=[...new Set(OAM.filter(o=>cod&&o.proc&&o.proc.ok&&o.proc.ok.cod===cod&&o.proc.ok.v===VER).map(o=>o.name).filter(Boolean))].sort();
  const w=D().weekEvents?D().weekEvents():{},E=w.D?w.D.events:[];
  h+=`<div class="ac-box">`;
  if(st&&st.incarc)h+=`<p class="ev-file">Se încarcă codul…</p>`;
  else if(!cod)h+=`<p class="ev-file">Procedurile apar barmanilor după ce fac intrarea cu codul săptămânii. Acum nu e niciun cod activ.</p>`;
  else h+=`<p>${ok.length?`<b>Au citit și confirmat:</b> ${ok.map(esc).join(", ")}`:"Încă nu a confirmat nimeni pentru codul de acum."}</p>`;
  const a=iso(new Date());
  E.forEach(e=>{const d=e.date||(w.D.title&&w.D.title.date);if(!d||iso(d)>a)return;const key=`${w.ds}|${e.col}`,tot={i:{},s:{}};
    /* cu numele scris de fiecare în aplicație, nu cu cel din fișă */
    const cine=OAM.map(o=>({n:o.name||"fără nume",m:(o.proc&&o.proc.ev&&o.proc.ev[key])||{}})).filter(x=>gata(x.m,"i")+gata(x.m,"s"));
    cine.forEach(x=>["i","s"].forEach(b=>Object.entries(x.m[b]||{}).forEach(([k,v])=>{if(v)tot[b][k]=v})));
    const r=(m,b,t)=>{const k=gata(m,b),T=BIFE[b].length;return `<span class="${k===T?"pr-da":""}">${k===T?"✓ ":""}${t} ${k}/${T}</span>`},rand=(n,m)=>`<p><span>${n}</span>${r(m,"i","Înainte")}${r(m,"s","După")}</p>`;
    h+=`<div class="pr-ev">${rand(`<b>${esc(e.name)}</b>`,tot)}${cine.length?cine.map(x=>rand(esc(x.n),x.m)).join(""):`<p class="pr-gol">Nu a bifat nimeni încă.</p>`}</div>`});
  B.innerHTML=h+`<div class="qr-la ac-sug">${buton}</div></div>`}

document.addEventListener("cp-disp-render",()=>{if(F.isAdmin){adminStart();admin()}else if(F.acces)eu()});
document.addEventListener("cp-cod",admin);
document.addEventListener("cp-evd",()=>{if(F.isAdmin)admin();else if(F.acces)card()});
if(!F.isAdmin&&F.acces){
  const porneste=()=>{if(citit()){card();eu();deschideAzi()}else if(!document.getElementById("procBox"))citire(0)};
  if(F.cod&&!citit()){
    /* poate a confirmat deja (memoria telefonului ștearsă): întreb baza de date, dar nu aștept mult */
    Promise.race([F.fs.doc(`${F.base}/oameni/${F.UID}`).get(),new Promise(r=>setTimeout(r,4000))]).then(d=>{EU=(d&&d.exists&&d.data().proc)||{}}).catch(()=>{}).then(porneste);
  }else F.fs.doc(`${F.base}/oameni/${F.UID}`).get().then(d=>{EU=(d.exists&&d.data().proc)||{}}).catch(()=>{}).then(porneste);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")card()});
}
})();
