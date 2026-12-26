/* ---------- Ce se folosește în aplicație (contor anonim, dec. 2026) ----------
   Numără, pe lună, ce taburi se deschid și ce butoane se apasă, separat pentru Paul și pentru echipă.
   Se ține în documentul fiecărui om (oameni/{uid}.uz), unde fiecare are deja voie să scrie: fără reguli noi.
   Nu se salvează nume de clienți, sume sau ce scrii: doar numele tabului sau textul butonului, fără cifre.
   Raportul îl vede doar Paul: subsol → „Ce se folosește”. */
(function(){
const F=window.CPFS;if(!F||!F.UID)return;
const luna=()=>new Date().toISOString().slice(0,7);
let C={},n=0;
const cheie=s=>String(s||"").replace(/[\d.,:;€%+]+/g," ").replace(/[^\p{L}\s&-]/gu," ").replace(/\s+/g," ").trim().slice(0,40);
function numara(k){if(!k)return;C[k]=(C[k]||0)+1;n++;if(n>=25)trimite()}
async function trimite(){
  if(!n)return;const m=luna(),inc={},FV=window.firebase&&firebase.firestore&&firebase.firestore.FieldValue;
  Object.entries(C).forEach(([k,v])=>{inc[k]=FV&&FV.increment?FV.increment(v):v});C={};n=0;
  try{await F.fs.doc(`${F.base}/oameni/${F.UID}`).set({uz:{[m]:inc},uzRol:F.isAdmin?"admin":"echipa"},{merge:true})}catch(e){}
}
document.addEventListener("click",e=>{
  const t=e.target.closest('nav.tabs [data-view]');if(t){numara("Tab · "+cheie(t.textContent));return}
  // doar butoanele „de acțiune” (clasa btn): rândurile cu evenimente/clienți și etichetele cu nume nu se numără
  const b=e.target.closest(".btn,.hm-i");if(!b||b.closest("#uzBox,#ghidBox"))return;
  const k=cheie(b.getAttribute("aria-label")||b.textContent);if(k&&k.length>1)numara(k);
},true);
setInterval(trimite,60e3);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")trimite()});
window.addEventListener("pagehide",trimite);

/* Raportul, doar pentru Paul */
let SEL=null;
async function raport(){
  let o=document.getElementById("uzBox");if(o){o.remove();return}
  await trimite();
  o=document.createElement("div");o.id="uzBox";o.setAttribute("role","dialog");o.setAttribute("aria-label","Ce se folosește");
  o.style.cssText="position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center";
  o.innerHTML=`<div style="background:var(--card,#fff);color:var(--ink,#111);width:min(620px,100%);max-height:85vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom))"><p>Se încarcă…</p></div>`;
  o.addEventListener("click",e=>{if(e.target===o||e.target.id==="uzX")o.remove()});
  document.body.appendChild(o);
  const box=o.firstElementChild,esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
  let docs=[];try{docs=(await F.fs.collection(`${F.base}/oameni`).get()).docs.map(d=>d.data()||{})}catch(e){box.innerHTML=`<p>Nu am putut citi datele.</p><button class="btn" id="uzX">Închide</button>`;return}
  const luni=[...new Set(docs.flatMap(d=>Object.keys(d.uz||{})))].sort().reverse();
  const sel=SEL&&luni.includes(SEL)?SEL:(luni[0]||luna());
  const sum=rol=>{const T={};docs.filter(d=>(d.uzRol||"echipa")===rol).forEach(d=>Object.entries((d.uz||{})[sel]||{}).forEach(([k,v])=>{T[k]=(T[k]||0)+(+v||0)}));return Object.entries(T).sort((a,b)=>b[1]-a[1])};
  const tabel=(t,L)=>`<h3 style="margin:16px 0 6px">${t}</h3>${L.length?`<table style="width:100%;border-collapse:collapse;font-size:.92rem">${L.map(([k,v])=>`<tr><td style="padding:4px 0;border-bottom:1px solid var(--line,#ddd)">${esc(k)}</td><td style="text-align:right;font-weight:700;border-bottom:1px solid var(--line,#ddd)">${v}</td></tr>`).join("")}</table>`:`<p style="color:var(--muted,#666)">Nimic numărat în luna asta.</p>`}`;
  const A=sum("admin"),E=sum("echipa");
  const deschise=new Set([...A,...E].filter(([k])=>k.startsWith("Tab · ")).map(([k])=>k.slice(6)));
  const nefolosite=[...document.querySelectorAll("nav.tabs [data-view]")].map(b=>cheie(b.textContent)).filter(t=>t&&!deschise.has(t));
  box.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b style="font-size:1.15rem">Ce se folosește în aplicație</b>
    <span style="display:flex;gap:8px;align-items:center"><select id="uzM">${(luni.length?luni:[luna()]).map(m=>`<option${m===sel?" selected":""}>${m}</option>`).join("")}</select><button type="button" class="btn" id="uzX">Închide</button></span></div>
    <p style="color:var(--muted,#666);margin:8px 0 0">Numărătoare anonimă, pe lună: taburi deschise și butoane apăsate. Compară lunile de sezon (mai–septembrie) cu cele din afara sezonului; o lună de iarnă nu spune ce folosești la nunți.</p>
    ${nefolosite.length?`<p style="margin:10px 0 0"><b>Taburi nedeschise luna asta:</b> ${nefolosite.map(esc).join(", ")}</p>`:""}
    ${tabel("Tu (Paul)",A)}${tabel("Echipa (barmanii)",E)}`;
  box.querySelector("#uzM").onchange=e=>{SEL=e.target.value;o.remove();raport()};
}
window.__uzRaport=raport;
/* legătura din subsol, lângă „Unde găsesc…?” */
if(F.isAdmin){const put=()=>{const g=document.getElementById("fbGhid");if(!g||document.getElementById("fbUz"))return !!g;
  g.insertAdjacentHTML("afterend",` · <button type="button" id="fbUz">Ce se folosește</button>`);document.getElementById("fbUz").onclick=raport;return true};
  if(!put()){let i=0;const t=setInterval(()=>{if(put()||++i>40)clearInterval(t)},250)}}
})();
