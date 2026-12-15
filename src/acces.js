/* ---------- Accesul barmanilor: codul săptămânii, până luni seara ----------
   Fără cod, barmanul vede doar Disponibilitatea (își marchează zilele). Paul face un singur cod pe săptămână, din Restul → Echipa,
   și îl dă celor care lucrează. Codul se scrie o singură dată pe telefon și merge până lunea de după ultimul eveniment din fișă, la 23:59.
   Date: echipe/{T}/coduri/{COD} = {pana, at}; echipe/{T}/acces/{uid} = {cod, nume, at}.
   Verificarea adevărată o fac regulile Firestore (funcția areAcces din src/reguli-firestore.txt). */
(function(){
const F=window.CPFS;if(!F||!F.fs)return;
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const toast=m=>{const t=document.getElementById("toast");if(!t)return;t.textContent=m;t.classList.add("show");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("show"),3500)};
const zi=d=>d.toLocaleDateString("ro-RO",{weekday:"long",day:"numeric",month:"long"});
const toD=p=>p&&p.toDate?p.toDate():p?new Date(p):null;
const timeout=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r({code:"timeout"}),ms))]);
const ALF="ABCDEFGHJKMNPQRSTUVWXYZ23456789";   // fără 0/O, 1/I/L: se citesc greșit
function codNou(){const a=new Uint32Array(6);crypto.getRandomValues(a);return [...a].map(x=>ALF[x%ALF.length]).join("")}
/* luni seara, după ultimul eveniment din fișa încărcată (sau după azi, dacă fișa e trecută):
   un cod făcut duminică pentru evenimentele săptămânii care vine merge până lunea de după ele, nu doar până mâine. */
function pana(){
  let b=new Date();const max=Date.now()+14*864e5;
  try{const w=window.__disp&&window.__disp.weekEvents&&window.__disp.weekEvents();
    if(w&&w.D)w.D.events.forEach(e=>{const t=e.date&&new Date(e.date);if(t&&!isNaN(t)&&t>b&&t.getTime()<max)b=t})}catch(e){}
  const d=new Date(b);d.setHours(23,59,0,0);do{d.setDate(d.getDate()+1)}while(d.getDay()!==1);return d}

/* ---------- barmanul: scrie codul o dată ---------- */
let SCRIS={v:"",f:false,msg:""};   // ce a scris până acum: ecranul se redesenează la fiecare actualizare a echipei
function barman(){
  const B=document.getElementById("accesCod");if(!B||F.isAdmin)return;
  if(F.acces){B.innerHTML=F.pana?`<p class="ev-file ac-ok">✓ Ai acces la aplicație până ${esc(zi(F.pana))}, seara.</p>`:"";return}
  if(B.dataset.on)return;B.dataset.on="1";
  B.innerHTML=`<div class="ac-box"><b>Lucrezi săptămâna asta?</b><p class="ev-file">Dacă Paul ți-a dat un cod, scrie-l aici o singură dată. Apoi vezi evenimentele, fișele și rețetarul, până luni seara.</p>
    <form class="ac-f" id="acF"><input id="acIn" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Codul (6 caractere)" aria-label="Codul primit de la Paul"><button class="btn primary" type="submit">Intră</button></form><p class="ev-file" id="acMsg" role="status"></p></div>`;
  const inp=B.querySelector("#acIn");inp.value=SCRIS.v;B.querySelector("#acMsg").textContent=SCRIS.msg;if(SCRIS.f)inp.focus();
  inp.oninput=()=>{SCRIS.v=inp.value};inp.onfocus=()=>{SCRIS.f=true};inp.onblur=()=>{if(document.contains(inp))SCRIS.f=false};
  B.querySelector("#acF").onsubmit=async e=>{e.preventDefault();
    const msg={set textContent(t){SCRIS.msg=t;const m=document.getElementById("acMsg");if(m)m.textContent=t}},cod=B.querySelector("#acIn").value.toUpperCase().replace(/[^A-Z0-9]/g,"");
    if(cod.length!==6){msg.textContent="Codul are 6 caractere (litere și cifre).";return}
    msg.textContent="Verific…";const at=new Date().toISOString();
    try{await timeout(F.fs.doc(`${F.base}/acces/${F.UID}`).set({cod,nume:F.NAME||"",at}),10000);
      msg.textContent="Gata! Se deschide aplicația…";setTimeout(()=>location.reload(),600)}
    catch(x){msg.textContent=x&&x.code==="timeout"?"Nu am semnal. Încearcă din nou când ai internet.":"Codul nu e bun sau a expirat. Cere-i lui Paul codul săptămânii."}};
}

/* ---------- Paul: codul săptămânii (unul singur, îl dă tuturor barmanilor din săptămâna respectivă) ---------- */
let COD=null,sub=null,subA=null,ACC=[],TEL=null,oprit=false,curatat=false;
function adminStart(){if(sub)return;
  sub=F.fs.collection(`${F.base}/coduri`).onSnapshot(s=>{COD=s.docs.map(d=>({...d.data(),id:d.id}));
    if(!curatat){curatat=true;const acum=new Date();COD.filter(c=>{const p=toD(c.pana);return p&&p<acum}).forEach(c=>F.fs.doc(`${F.base}/coduri/${c.id}`).delete().catch(()=>{}))}   // codurile expirate nu mai trebuie
    admin();document.dispatchEvent(new Event("cp-cod"))},()=>{COD="err";admin()});
  subA=F.fs.collection(`${F.base}/acces`).onSnapshot(s=>{ACC=s.docs.map(d=>d.data());admin()},()=>{});
  F.fs.doc(`${F.base}/privat/echipa`).get().then(d=>{TEL=(d.exists&&d.data().tel)||{};admin()}).catch(()=>{TEL={}});
}
const D=()=>window.__disp||{};
const firstN=n=>D().first?D().first(n):String(n||"").split(" ")[0].toUpperCase();
function telOf(n){if(!TEL)return "";const f=firstN(n);const k=Object.keys(TEL).find(x=>firstN(x)===f);return k?TEL[k]:""}
const mesaj=(c,n)=>`Salut${n?", "+n:""}! Codul pentru aplicația Cocktail Philosophy săptămâna asta: ${c.id}. Îl scrii o singură dată în aplicație, la Disponibilitate. Merge până ${zi(toD(c.pana))}, seara.`;
function activ(){const acum=new Date();return Array.isArray(COD)?COD.filter(c=>{const p=toD(c.pana);return p&&p>acum}).sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0]:null}
function admin(){
  const B=document.getElementById("accesAdm");if(!B||!F.isAdmin)return;
  if(COD==="err"){B.innerHTML=`<div class="ev-alert">Codul nu se poate încărca. Verifică regulile din Firebase (coduri).</div>`;return}
  if(!COD){B.innerHTML=`<p class="ev-file">Se încarcă accesul…</p>`;return}
  const c=activ();
  let h=`<h2 class="ev-h2">Codul săptămânii</h2>`;
  if(!c){B.innerHTML=h+`<p class="ev-file">Fără cod, barmanii văd doar Disponibilitatea. Faci un cod, îl dai celor care lucrează săptămâna asta și merge până ${esc(zi(pana()))}, seara.</p><button class="btn primary" data-acnou="1">Fă codul săptămânii</button>`;return}
  let nume=[];try{const w=D().weekEvents&&D().weekEvents();if(w&&w.D)w.D.events.forEach(e=>(e.team||[]).forEach(n=>{if(n&&!nume.some(x=>firstN(x)===firstN(n)))nume.push(n)}))}catch(e){}
  const intrat=[...new Set(ACC.filter(a=>a.cod===c.id).map(a=>a.nume).filter(Boolean))].sort();
  h+=`<div class="ac-box"><p style="margin:0"><code class="ac-cod ac-big">${esc(c.id)}</code></p><p class="ev-file">Merge până ${esc(zi(toD(c.pana)))}, seara. ${intrat.length?"L-au introdus: <b>"+intrat.map(esc).join(", ")+"</b>.":"Încă nu l-a introdus nimeni."}</p>
    <div class="qr-la ac-sug"><button class="btn primary" data-accopy="1">Copiază mesajul</button>`+
    nume.map(n=>{const t=telOf(n);return t?`<a class="btn" href="https://wa.me/${D().telWa?D().telWa(t):t}?text=${encodeURIComponent(mesaj(c,n))}" target="_blank" rel="noopener">💬 ${esc(n)}</a>`:""}).join("")+
    `</div><div class="qr-la ac-sug"><button class="btn" data-acnou="1">Schimbă codul</button><button class="btn" data-acstop="1">${oprit?"Sigur oprești?":"Oprește codul"}</button></div>
    <p class="ev-file">„Schimbă codul” face unul nou: cine avea codul vechi rămâne doar cu Disponibilitatea până primește codul nou. 💬 trimite mesajul pe WhatsApp celor din fișa săptămânii (telefoanele sunt la Bani → Raport și barmani → Tarife și telefoane).</p></div>`;
  B.innerHTML=h;
}
async function da(){
  const id=codNou(),p=pana(),TS=window.firebase&&firebase.firestore&&firebase.firestore.Timestamp,vechi=Array.isArray(COD)?COD.map(c=>c.id):[];
  try{await F.fs.doc(`${F.base}/coduri/${id}`).set({pana:TS?TS.fromDate(p):p.toISOString(),at:new Date().toISOString()});
    await Promise.all(vechi.map(v=>F.fs.doc(`${F.base}/coduri/${v}`).delete().catch(()=>{})));   // un singur cod valabil
    toast(`Codul săptămânii: ${id}`);return {id,pana:p}}
  catch(e){toast("Nu am putut face codul. Verifică internetul.")}
}
/* mesajul pentru grupul echipei; îl copiază și pasul din dosarul evenimentului, care se bifează singur (face și codul, dacă nu e) */
async function copiaza(){
  if(!Array.isArray(COD)){toast("Codul se încarcă. Mai apasă o dată.");return}
  const c=activ()||await da();if(!c)return;
  try{await navigator.clipboard.writeText(mesaj(c));toast("Am copiat mesajul cu codul. Lipește-l pe WhatsApp, în grupul echipei.")}catch(er){prompt("Copiază mesajul:",mesaj(c))}
  if(window.__saptCod)window.__saptCod(c.id)}
/* pentru dosar: codul activ; {incarc} cât timp încă nu se știe */
window.__acces={copiaza,stare(){if(!F.isAdmin)return null;adminStart();if(!Array.isArray(COD))return {incarc:true};const c=activ();return c?{id:c.id,pana:zi(toD(c.pana))}:{}}};
document.addEventListener("click",async e=>{
  if(!F.isAdmin)return;
  if(e.target.closest("[data-acnou]")){da();return}
  if(e.target.closest("[data-accopy]")){if(activ())copiaza();return}
  if(e.target.closest("[data-acstop]")){const c=activ();if(!c)return;
    if(!oprit){oprit=true;admin();setTimeout(()=>{if(oprit){oprit=false;admin()}},4000);return}
    oprit=false;await F.fs.doc(`${F.base}/coduri/${c.id}`).delete().catch(()=>toast("Nu am putut opri codul."));toast("Codul e oprit. Barmanii văd doar Disponibilitatea.")}
});
document.addEventListener("cp-disp-render",()=>{if(F.isAdmin){adminStart();admin()}else barman()});
document.addEventListener("cp-evd",()=>{if(F.isAdmin)admin()});
})();
