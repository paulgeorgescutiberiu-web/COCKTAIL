/* ---------- „După program” (cadoul de Crăciun 2026): doar tabul („Cadou”); doar Paul ----------
   Paginile stau în dosarul cadou/ și se încarcă abia la prima deschidere a tabului: la pornire, aplicația nu primește nimic în plus.
   Scoaterea completă: dosarul cadou/, fișierul acesta și rândurile cu „cadou” din app.js, navigatie.js, aplicatie.html, demo/demo.py, teste și README.
   Ascuns pe un dispozitiv: cp-cadou-ascuns în memoria browserului; se întoarce cu ?cadou în adresă. */
(function(){
const V=document.getElementById("v-cadou"),F=window.CPFS;if(!V||!F||!F.isAdmin)return;
const VER="2";   // crește la orice modificare în cadou/, ca telefonul să ia fișierele noi
try{if(/[?&]cadou\b/.test(location.search))localStorage.removeItem("cp-cadou-ascuns");if(localStorage.getItem("cp-cadou-ascuns"))return}catch(e){}
window.__cadouTab={k:"cadou",t:"Cadou",v:[["cadou","După program"]]};
let P=null;
const js=f=>new Promise((ok,nu)=>{const s=document.createElement("script");s.src=`cadou/${f}?v=${VER}`;s.onload=ok;s.onerror=()=>{s.remove();nu(new Error(f))};document.head.appendChild(s)});
const css=()=>new Promise((ok,nu)=>{const l=document.createElement("link");l.rel="stylesheet";l.href=`cadou/cadou.css?v=${VER}`;l.onload=ok;l.onerror=()=>{l.remove();nu(new Error("css"))};document.head.appendChild(l)});
function start(){if(window.__cadou&&window.__cadou.start&&P==="gata"){window.__cadou.start();return}if(P)return;
  V.innerHTML=`<p class="ev-file cd-astept">Se aprinde lampa…</p>`;
  P=(async()=>{await css();for(const f of ["calcule.js","cadou.js","camere.js","camere2.js"])await js(f);P="gata";window.__cadou.start()})().catch(()=>{P=null;V.innerHTML=`<p class="ev-file">Tabul acesta are nevoie de internet la prima deschidere. Restul aplicației merge normal.</p>`})}
document.querySelectorAll('nav.tabs button[data-view="cadou"]').forEach(b=>b.addEventListener("click",start));
})();
