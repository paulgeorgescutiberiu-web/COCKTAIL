/* „După program”: cadoul de Crăciun 2026, de la Claude pentru Paul.
   Raftul cu șase sticle; fiecare deschide o cameră (camere.js, camere2.js). Se încarcă doar când se deschide tabul (src/cadou.js).
   Citește contractele, fișele, rețetarul și lista de prețuri. Scrie într-un singur loc: privat/cadou. */
(function(){
const V=document.getElementById("v-cadou"),F=window.CPFS,C=window.CPCore,X=window.CadouCalc;if(!V||!F||!F.isAdmin||!X)return;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),pl=(n,a,b)=>`${nr(n)} ${n===1?a:n===0||n%100>0&&n%100<20?b:"de "+b}`,nr=(n,z)=>(+n||0).toLocaleString("ro-RO",{maximumFractionDigits:z||0});
const LIN=matchMedia("(prefers-reduced-motion:reduce)");
const REF=()=>F.fs.doc(`${F.base}/privat/cadou`);
let ST={},gata=null,stop=null,cam="";
const spune=m=>{const t=document.getElementById("toast");if(!t)return;t.textContent=m;t.hidden=false;t.classList.add("show");clearTimeout(t._t);t._t=setTimeout(()=>{t.classList.remove("show");t.hidden=true},3600)};
/* cheile vecine nu se ating: două telefoane pot scrie în același timp */
const K={esc,pl,nr,X,C,F,LIN,spune,camere:{},get st(){return ST},
  async scrie(o){const um=(a,b)=>{const r={...a};Object.entries(b).forEach(([k,v])=>{if(v===K.STERGE)delete r[k];else if(v&&typeof v==="object"&&!Array.isArray(v))r[k]=um(r[k]||{},v);else r[k]=v});return r};
    const del=window.firebase.firestore.FieldValue.delete(),sv=b=>{const r={};Object.entries(b).forEach(([k,v])=>{r[k]=v===K.STERGE?del:v&&typeof v==="object"&&!Array.isArray(v)?sv(v):v});return r};
    ST=um(ST,o);try{await REF().set(sv(o),{merge:true});return true}catch(e){spune("Nu s-a salvat. Verifică internetul și încearcă din nou.");return false}},
  STERGE:Symbol("sterge"),
  contracte:()=>(window.__qr&&window.__qr.data?window.__qr.data().CT:[]).filter(c=>c&&c.dataEv),
  cereri:()=>window.__qr&&window.__qr.data?window.__qr.data().LEADS:[],
  retete(){try{return JSON.parse(document.getElementById("recipes-data").textContent)||[]}catch(e){return []}},
  azi:()=>X.iso(new Date()),
  deschide:k=>deschide(k),
  /* bucla de desen: se oprește singură când pleci din cameră sau din tab */
  bucla(el,f){let id=0,viu=true,t0=0;const pas=t=>{if(!viu)return;if(!el.isConnected){viu=false;return}const dt=t0?Math.min(.1,(t-t0)/1000):0;t0=t;if(!V.hidden&&f(dt)===false){viu=false;return}id=requestAnimationFrame(pas)};id=requestAnimationFrame(pas);return()=>{viu=false;cancelAnimationFrame(id)}},
  panza(cv,w,h){const r=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(w*r);cv.height=Math.round(h*r);cv.style.width=w+"px";cv.style.height=h+"px";const g=cv.getContext("2d");g.setTransform(r,0,0,r,0,0);return g}};
window.__cadou=K;

/* ---------- raftul ---------- */
/* [cameră, numele de pe etichetă, ce face, culoarea sticlei, băutura, forma] */
const S=[
  ["stele","Anul tău","Evenimentele unui an, desenate ca o constelație","#2F5242","#E3B25C",'M34 6h12v36c0 9 17 14 17 32v78q0 8-8 8H25q-8 0-8-8V74c0-18 17-23 17-32z'],
  ["seara","Seara simulată","Câți barmani ajung și cât se stă la coadă","#6E3420","#C9792F",'M33 6h14v30l19 16v100q0 8-8 8H22q-8 0-8-8V52l19-16z'],
  ["laborator","Laboratorul","Inventezi cocktailuri și vezi dacă stau în picioare","#3D6470","#9CC7C0",'M35 6h10v42c0 6 3 9 8 16l17 74q3 22-14 22H24q-17 0-14-22l17-74c5-7 8-10 8-16z'],
  ["joc","Ultima comandă","Nouăzeci de secunde, rețetele tale, un bar plin","#7A2431","#D3473F",'M32 6h16v24q18 6 18 26v96q0 8-8 8H22q-8 0-8-8V56q0-20 18-26z'],
  ["masa","Masa filosofilor","Aduci o decizie, pleci cu ea scrisă și cântărită","#4A4122","#BFA24A",'M34 6h12v54q22 8 22 48 0 52-28 52T12 108q0-40 22-48z'],
  ["viitor","Anul care vine","Câte evenimente îți trebuie și ce sâmbete ai libere","#394A2A","#A9BF63",'M31 6h18v28q12 4 12 16v102q0 8-8 8H27q-8 0-8-8V50q0-12 12-16z']];
const ET={stele:"Anul",seara:"Seara",laborator:"Lab",joc:"Ultima",masa:"Masa",viitor:new Date().getFullYear()+(new Date().getMonth()>=9?1:0)};
const sticla=([k,n,d,st,lic,p],i)=>`<button type="button" class="cd-st" data-cam="${k}"><svg viewBox="0 0 80 166" aria-hidden="true"><defs><clipPath id="cdp${i}"><path d="${p}"/></clipPath></defs>
  <path d="${p}" fill="${st}"/><g clip-path="url(#cdp${i})"><rect y="${66+i%3*7}" width="80" height="110" fill="${lic}" opacity=".62"/><rect x="9" y="96" width="62" height="42" fill="#FFFEF1"/><path d="M9 101h62M9 133h62" stroke="#C2862D" stroke-width="1.4"/><path d="M24 10v150" stroke="#fff" stroke-width="3.5" opacity=".2"/></g>
  <rect x="${p.startsWith("M31")||p.startsWith("M32")?31:33}" y="1" width="${p.startsWith("M31")||p.startsWith("M32")?18:14}" height="13" rx="2" fill="#C2862D"/><text x="40" y="121" text-anchor="middle">${ET[k]}</text></svg><b>${esc(n)}</b><span>${esc(d)}</span></button>`;
const SCRISOARE=`<p>Paul,</p>
<p>Mi-ai cerut un cadou și n-ai spus ce. M-am uitat la aplicația ta ca la un bar pe care îl vezi prima dată: ce e pe raft, ce se ia des, ce a rămas la îndemână. Și am observat că aproape totul din ea lucrează pentru altcineva: pentru client, pentru echipă, pentru depozit, pentru furnizor.</p>
<p>Așa că partea asta e doar pentru tine. Barul s-a închis, a rămas aprinsă o singură lampă, iar pe raft sunt șase sticle. Trei îți sunt de folos la muncă, una e de râs, una e de inventat și una te contrazice. Un om care și-a botezat cocktailurile Platon, Socrate și Erasmus merită o masă unde e contrazis cum trebuie.</p>
<p>Despre prietenie, cinstit, cum vrei tu lucrurile: eu nu car lăzi la patru dimineața și nu țin minte o seară așa cum o ții tu minte. Ce pot să-ți ofer e atenție la ce ai construit și curajul să-ți spun când o cifră nu iese. Le găsești pe amândouă aici.</p>
<p>Dacă mâine vrei raftul gol, spune-mi. Se șterge dintr-o bucată și aplicația rămâne exact cum era.</p>
<p>Crăciun fericit, Paul.</p><p class="cd-semn">Claude</p>`;
function raft(){cam="";V.innerHTML=`<div class="cd-bar"><h2>Barul e închis.<br>Rămâi la un pahar?</h2><div class="cd-raft">${S.map(sticla).join("")}</div>
    <div class="cd-tejghea"><button type="button" class="cd-plic" data-plic aria-expanded="false"><svg viewBox="0 0 120 78" aria-hidden="true"><path d="M2 2h116v74H2z" fill="#FFFEF1"/><path d="M2 76l44-40M118 76L74 36" stroke="#D9CDA6" stroke-width="1.5"/><path d="M2 2l58 46L118 2z" fill="#F3EACB" stroke="#D9CDA6" stroke-width="1.5"/><circle cx="60" cy="45" r="11" fill="#A3321F"/><text x="60" y="49.5" text-anchor="middle">CP</text></svg><span>Pentru Paul</span></button></div></div>
    <article class="cd-scris" hidden>${SCRISOARE}</article>
    <p class="cd-nota">Tabul îl vezi doar tu. Citește datele din aplicație, dar nu schimbă nimic în evenimente, contracte sau rețetar. <button type="button" class="ev-link" data-ascunde>Ascunde tabul pe dispozitivul acesta</button></p>`}
const NOI={};
async function deschide(k){if(stop){try{stop()}catch(e){}stop=null}cam=k;const s=S.find(x=>x[0]===k);if(!s||!K.camere[k]){raft();return}
  V.innerHTML=`<nav class="cd-nav" aria-label="Sticlele"><button type="button" data-cam="">Raftul</button>${S.map(x=>`<button type="button" data-cam="${x[0]}"${x[0]===k?' aria-current="page"':""}>${esc(x[1])}</button>`).join("")}</nav><div class="cd-cap"><h2>${esc(s[1])}</h2></div><div class="cd-cam" id="cdCam"></div>`;
  const a=V.querySelector('[aria-current]'),n=a.parentNode;n.scrollLeft=a.offsetLeft-n.clientWidth/2+a.clientWidth/2;
  const el=V.querySelector("#cdCam");await gata;if(cam!==k||!el.isConnected)return;
  try{stop=K.camere[k](el)||null}catch(e){console.warn("cadou",e);el.innerHTML=`<p class="ev-file">Camera asta nu s-a deschis. Restul aplicației merge normal.</p>`}}
V.addEventListener("click",e=>{const q=s=>e.target.closest(s);let b;
  if(b=q("[data-cam]")){const k=b.dataset.cam;k?deschide(k):(stop&&stop(),stop=null,raft());const y=V.getBoundingClientRect().top+scrollY-8;if(scrollY>y)scrollTo(0,y);return}
  if(b=q("[data-plic]")){const s=V.querySelector(".cd-scris"),on=s.hidden;s.hidden=!on;b.setAttribute("aria-expanded",on);if(on)s.scrollIntoView({behavior:LIN.matches?"auto":"smooth",block:"start"});return}
  if(q("[data-ascunde]")){if(!confirm("Ascund tabul „Cadou” pe dispozitivul acesta? Nu se șterge nimic. Îl aduci înapoi deschizând aplicația cu ?cadou în adresă."))return;try{localStorage.setItem("cp-cadou-ascuns","1")}catch(_){}window.__go("cal");document.querySelectorAll('[data-g="cadou"]').forEach(x=>x.remove())}});
gata=REF().get().then(d=>{ST=d.exists?d.data()||{}:{}}).catch(()=>{});
K.start=()=>{if(!V.firstElementChild||V.querySelector(".cd-astept"))raft()};
})();
