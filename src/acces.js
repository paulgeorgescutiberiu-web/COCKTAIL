/* ---------- Accesul barmanilor: un cod pe săptămână, până luni seara ----------
   Fără cod, barmanul vede doar Disponibilitatea (își marchează zilele). Paul dă coduri, din Săptămâna → Echipa,
   doar celor aleși în săptămâna respectivă. Codul se scrie o singură dată pe telefon și merge până luni la 23:59.
   Date: echipe/{T}/coduri/{COD} = {nume, pana, at, uid?, folosit?}; echipe/{T}/acces/{uid} = {cod, nume, at}.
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
/* luni seara: următoarea zi de luni (dacă azi e luni, lunea de săptămâna viitoare), ora 23:59 */
function pana(){const d=new Date();d.setHours(23,59,0,0);do{d.setDate(d.getDate()+1)}while(d.getDay()!==1);return d}

/* ---------- barmanul: scrie codul o dată ---------- */
function barman(){
  const B=document.getElementById("accesCod");if(!B||F.isAdmin)return;
  if(F.acces){B.innerHTML=F.pana?`<p class="ev-file ac-ok">✓ Ai acces la aplicație până ${esc(zi(F.pana))}, seara.</p>`:"";return}
  if(B.dataset.on)return;B.dataset.on="1";
  B.innerHTML=`<div class="ac-box"><b>Lucrezi săptămâna asta?</b><p class="ev-file">Dacă Paul ți-a dat un cod, scrie-l aici o singură dată. Apoi vezi evenimentele, fișele și rețetarul, până luni seara.</p>
    <form class="ac-f" id="acF"><input id="acIn" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Codul (6 caractere)" aria-label="Codul primit de la Paul"><button class="btn primary" type="submit">Intră</button></form><p class="ev-file" id="acMsg" role="status"></p></div>`;
  B.querySelector("#acF").onsubmit=async e=>{e.preventDefault();
    const msg=B.querySelector("#acMsg"),cod=B.querySelector("#acIn").value.toUpperCase().replace(/[^A-Z0-9]/g,"");
    if(cod.length!==6){msg.textContent="Codul are 6 caractere (litere și cifre).";return}
    msg.textContent="Verific…";const at=new Date().toISOString();
    try{await timeout(F.fs.doc(`${F.base}/coduri/${cod}`).update({uid:F.UID,folosit:at}),10000)}catch(x){if(x&&x.code==="timeout"){msg.textContent="Nu am semnal. Încearcă din nou când ai internet.";return}}  // dacă l-a folosit deja pe telefonul ăsta, merge mai departe
    try{await timeout(F.fs.doc(`${F.base}/acces/${F.UID}`).set({cod,nume:F.NAME||"",at}),10000);
      msg.textContent="Gata! Se deschide aplicația…";setTimeout(()=>location.reload(),600)}
    catch(x){msg.textContent=x&&x.code==="timeout"?"Nu am semnal. Încearcă din nou când ai internet.":"Codul nu e bun, a expirat sau a fost folosit pe alt telefon. Cere-i lui Paul unul nou."}};
}

/* ---------- Paul: dă și oprește coduri ---------- */
let COD=null,sub=null,TEL=null,oprit=null,curatat=false;
function adminStart(){if(sub)return;
  sub=F.fs.collection(`${F.base}/coduri`).onSnapshot(s=>{COD=s.docs.map(d=>({...d.data(),id:d.id}));
    if(!curatat){curatat=true;const acum=new Date();COD.filter(c=>{const p=toD(c.pana);return p&&p<acum}).forEach(c=>F.fs.doc(`${F.base}/coduri/${c.id}`).delete().catch(()=>{}))}   // codurile expirate nu mai trebuie
    admin()},()=>{COD="err";admin()});
  F.fs.doc(`${F.base}/privat/echipa`).get().then(d=>{TEL=(d.exists&&d.data().tel)||{};admin()}).catch(()=>{TEL={}});
}
const D=()=>window.__disp||{};
const firstN=n=>D().first?D().first(n):String(n||"").split(" ")[0].toUpperCase();
function telOf(n){if(!TEL)return "";const f=firstN(n);const k=Object.keys(TEL).find(x=>firstN(x)===f);return k?TEL[k]:""}
const mesaj=c=>`Salut, ${c.nume}! Codul tău pentru aplicația Cocktail Philosophy: ${c.id}. Îl scrii o singură dată în aplicație, la Disponibilitate. Merge până ${zi(toD(c.pana))}, seara.`;
function admin(){
  const B=document.getElementById("accesAdm");if(!B||!F.isAdmin)return;
  if(COD==="err"){B.innerHTML=`<div class="ev-alert">Codurile nu se pot încărca. Verifică regulile din Firebase (coduri).</div>`;return}
  if(!COD){B.innerHTML=`<p class="ev-file">Se încarcă accesul…</p>`;return}
  const acum=new Date(),activ=COD.filter(c=>{const p=toD(c.pana);return p&&p>acum}).sort((a,b)=>String(a.nume).localeCompare(String(b.nume)));
  const au=new Set(activ.map(c=>firstN(c.nume)));
  let nume=[];try{const w=D().weekEvents&&D().weekEvents();if(w&&w.D)w.D.events.forEach(e=>(e.team||[]).forEach(n=>{if(n&&!nume.some(x=>firstN(x)===firstN(n)))nume.push(n)}))}catch(e){}
  const lipsa=nume.filter(n=>!au.has(firstN(n)));
  let h=`<h2 class="ev-h2">Acces în aplicație</h2><p class="ev-file">Fără cod, barmanii văd doar Disponibilitatea. Codul nou merge până ${esc(zi(pana()))}, seara, și se poate folosi pe un singur telefon.</p>`;
  if(lipsa.length)h+=`<div class="qr-la ac-sug">${lipsa.map(n=>`<button class="btn primary" data-acnou="${esc(n)}">Dă cod: ${esc(n)}</button>`).join("")}</div>`;
  h+=`<form class="ac-f" id="acAltF"><input id="acAlt" maxlength="30" placeholder="Alt nume" aria-label="Numele barmanului"><button class="btn" type="submit">Dă cod</button></form>`;
  if(activ.length)h+=`<div class="ev-list">`+activ.map(c=>{const t=telOf(c.nume);
    return `<div class="disp-r"><span><b>${esc(c.nume)}</b> · <code class="ac-cod">${esc(c.id)}</code><small>${c.uid?"✓ l-a introdus pe telefon":"încă nu l-a introdus"} · până ${esc(zi(toD(c.pana)))}</small></span><span class="qr-la">`+
      (t?`<a class="btn" href="https://wa.me/${D().telWa?D().telWa(t):t}?text=${encodeURIComponent(mesaj(c))}" target="_blank" rel="noopener">💬 WhatsApp</a>`:"")+
      `<button class="btn" data-accopy="${esc(c.id)}">Copiază mesajul</button><button class="btn" data-acstop="${esc(c.id)}">${oprit===c.id?"Sigur oprești?":"Oprește"}</button></span></div>`}).join("")+`</div>`;
  else h+=`<div class="ev-ok">Nimeni nu are cod acum. Barmanii pot doar să-și marcheze zilele.</div>`;
  B.innerHTML=h;
  B.querySelector("#acAltF").onsubmit=e=>{e.preventDefault();const v=B.querySelector("#acAlt").value.trim();if(v)da(v)};
}
async function da(n){
  const id=codNou(),p=pana(),TS=window.firebase&&firebase.firestore&&firebase.firestore.Timestamp;
  try{await F.fs.doc(`${F.base}/coduri/${id}`).set({nume:n,pana:TS?TS.fromDate(p):p.toISOString(),at:new Date().toISOString()});toast(`Cod pentru ${n}: ${id}`)}
  catch(e){toast("Nu am putut crea codul. Verifică internetul.")}
}
document.addEventListener("click",async e=>{
  const a=e.target.closest("[data-acnou]");if(a&&F.isAdmin){da(a.dataset.acnou);return}
  const c=e.target.closest("[data-accopy]");if(c&&Array.isArray(COD)){const x=COD.find(y=>y.id===c.dataset.accopy);if(!x)return;
    try{await navigator.clipboard.writeText(mesaj(x));toast("Am copiat mesajul. Lipește-l pe WhatsApp.")}catch(er){prompt("Copiază mesajul:",mesaj(x))}return}
  const s=e.target.closest("[data-acstop]");if(s&&F.isAdmin){const id=s.dataset.acstop;
    if(oprit!==id){oprit=id;admin();setTimeout(()=>{if(oprit===id){oprit=null;admin()}},4000);return}
    oprit=null;await F.fs.doc(`${F.base}/coduri/${id}`).delete().catch(()=>toast("Nu am putut opri codul."));toast("Codul e oprit. Barmanul vede doar Disponibilitatea.")}
});
document.addEventListener("cp-disp-render",()=>{if(F.isAdmin){adminStart();admin()}else barman()});
document.addEventListener("cp-evd",()=>{if(F.isAdmin)admin()});
})();
