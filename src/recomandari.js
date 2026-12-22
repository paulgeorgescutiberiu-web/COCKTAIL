/* ---------- Recomandările: cine îți aduce evenimente (doar Paul) ----------
   Sursa și „Cine te-a recomandat” se scriu în contract (sursa, recDe, recTel) sau în cerere (rec, recTel) și trec singure din cerere în contract.
   Aici: mulțumirile de trimis, clasamentul, sursele și completarea rapidă a contractelor vechi. Calculul e în cp-core.js (CPCore.recomandari). */
(function(){
const V=document.getElementById("v-recomandari"),F=window.CPFS,C=window.CPCore;if(!V||!F||!C)return;
if(!F.isAdmin){V.innerHTML=`<p class="ev-file">Doar administratorul vede recomandările.</p>`;return}
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])),pl=(n,a,b)=>`${n} ${n===1?a:b}`;
const toast=m=>{const t=document.getElementById("toast");if(t){t.textContent=m;t.classList.add("show");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("show"),3500)}};
let started=false,toti=false;const draft={};
const calc=()=>{const d=window.__qr&&window.__qr.data?window.__qr.data():{CT:[],LEADS:[]};return C.recomandari(d.CT,d.LEADS,C.iso(new Date()))};
const wa=(tel,t)=>`https://wa.me/${tel?C.telWa(tel):""}?text=${encodeURIComponent(t)}`;
function lista(R){const L=document.getElementById("recNume");if(L)L.innerHTML=R.oameni.map(p=>`<option value="${esc(p.nume)}"></option>`).join("")}
function render(){const R=calc();lista(R);if(!started||V.hidden)return;
  const act=document.activeElement;if(act&&V.contains(act)&&act.matches("input,select"))return;   // nu șterg ce scrii acum
  let h=`<div class="st-top"><div><p class="ev-file">Cine îți aduce evenimente. Se completează la contract sau la „+ Cerere nouă”, în câmpul „Cine te-a recomandat”.</p></div></div>`;
  if(R.multumiri.length)h+=`<div class="ct-card"><div class="ct-h"><b>De mulțumit</b><span>${pl(R.multumiri.length,"recomandare","recomandări")}</span></div><p class="ev-file">Mesajul se deschide gata scris în WhatsApp. Numele clientului nu apare în el.</p>`+
    R.multumiri.map(({c,tel})=>`<div class="qr-lead"><div><b>${esc(c.recDe)}</b><small>pentru ${esc(C.titlu(c.locatie||c.nume||""))}${c.dataEv?", "+esc(C.dataLunga(c.dataEv)):""}${tel?"":" · fără telefon: alegi tu contactul în WhatsApp"}</small></div>
      <div class="qr-la"><a class="btn primary" data-rmu="${esc(c.id)}" href="${esc(wa(tel,C.textMultumire(c)))}" target="_blank" rel="noopener">Mulțumește</a><button class="btn" data-rsk="${esc(c.id)}">Nu trimit</button></div></div>`).join("")+`</div>`;
  h+=`<h2 class="ev-h2">Clasament</h2>`;
  if(!R.oameni.length)h+=`<div class="ev-ok">Încă niciun nume. Completează mai jos contractele pe care le ții minte.</div>`;
  else{const mx=Math.max(...R.oameni.map(p=>p.n),1);
    h+=`<ol class="rec-l">${R.oameni.slice(0,30).map(p=>`<li><div><b>${esc(p.nume)}</b><span>${p.n?pl(p.n,"eveniment","evenimente"):""}${p.n&&p.cereri?" · ":""}${p.cereri?pl(p.cereri,"cerere deschisă","cereri deschise"):""}</span></div><i style="width:${Math.round(p.n/mx*100)}%"></i><small>${[p.sursa,p.viitoare?`${p.viitoare} ${p.viitoare===1?"urmează":"urmează"}`:""].filter(Boolean).map(esc).join(" · ")}</small></li>`).join("")}</ol>`}
  if(R.surse.length)h+=`<h2 class="ev-h2">De unde vin clienții</h2><div class="rec-s">${R.surse.map(([s,n])=>`<div><span>${esc(s)}</span><b>${n}</b></div>`).join("")}</div>`;
  h+=`<h2 class="ev-h2">De completat</h2>`;
  if(!R.fara.length)h+=`<div class="ev-ok">${R.total?"Toate contractele au sursa trecută.":"Niciun contract încă."}</div>`;
  else{h+=`<p class="ev-file">${R.fara.length} din ${pl(R.total,"contract","contracte")} nu ${R.fara.length===1?"are":"au"} sursa trecută. Completează doar ce știi sigur.</p>`+
    R.fara.slice(0,toti?500:12).map(c=>{const d=draft[c.id]||{};return `<div class="rec-f" data-rf="${esc(c.id)}"><div><b>${esc(C.titlu(c.locatie||c.nume||"Fără nume"))}</b><small>${[c.dataEv?C.dataLunga(c.dataEv):"",c.locatie?C.titlu(c.nume||""):""].filter(Boolean).map(esc).join(" · ")}</small></div>
      <select data-rs aria-label="Sursa"><option value="">Sursa…</option>${C.SURSE.map(s=>`<option${d.sursa===s?" selected":""}>${esc(s)}</option>`).join("")}</select><input data-rn list="recNume" placeholder="Cine te-a recomandat" aria-label="Cine te-a recomandat" value="${esc(d.recDe!=null?d.recDe:c.recDe||"")}"><button class="btn" data-rsv="${esc(c.id)}">Salvează</button></div>`}).join("");
    if(R.fara.length>12)h+=`<button class="btn" data-rtoti="1">${toti?"Arată mai puține":`Arată toate (${R.fara.length})`}</button>`}
  V.innerHTML=h}
const scrie=(id,x,m)=>F.fs.doc(`${F.base}/contracte/${id}`).set(x,{merge:true}).then(()=>{if(m)toast(m);return true}).catch(()=>{toast("Nu am putut salva. Verifică internetul.");return false});
const tine=e=>{const r=e.target.closest("[data-rf]");if(r)draft[r.dataset.rf]={sursa:r.querySelector("[data-rs]").value,recDe:r.querySelector("[data-rn]").value}};
V.addEventListener("input",tine);V.addEventListener("change",tine);V.addEventListener("focusout",()=>setTimeout(render,250));
V.addEventListener("click",async e=>{const q=s=>e.target.closest(s);let b;
  if(b=q("[data-rmu]")){const id=b.dataset.rmu;setTimeout(()=>scrie(id,{recMultAt:new Date().toISOString()},"Notat: ai mulțumit."),60);return}   // după un tick, ca linkul să apuce să plece
  if(b=q("[data-rsk]")){scrie(b.dataset.rsk,{recSkip:true});return}
  if(q("[data-rtoti]")){toti=!toti;render();return}
  if(b=q("[data-rsv]")){const id=b.dataset.rsv,r=b.closest("[data-rf]"),x={sursa:r.querySelector("[data-rs]").value,recDe:r.querySelector("[data-rn]").value.trim().slice(0,60)};
    if(!x.sursa){toast("Alege întâi sursa.");return}b.disabled=true;if(await scrie(id,x,"Salvat."))delete draft[id];b.disabled=false;render()}
});
const start=()=>{started=true;render()};
document.querySelectorAll('nav.tabs button[data-view="recomandari"]').forEach(b=>b.addEventListener("click",start));
document.addEventListener("cp-ct",render);
window.__rec={calc};
if(!V.hidden)start();
})();
