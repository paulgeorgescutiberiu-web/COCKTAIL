
/* ---------- Oferte și meniu ---------- */
(function(){
const V=$("#v-oferte"),F=window.CPFS;
if(!V||!F)return;
/* Ofertele trimit la paginile de pe site (aceleași prețuri, din site-nou/preturi.js); PDF-urile vechi nu mai sunt la zi */
const CPP=window.CP_PRETURI||{},nr=v=>String(v).replace(".",","),AI=CPP.allInclusive||[],BM=CPP.barmani||{};
const AI_TXT=AI.length?`de la ${nr(AI[AI.length-1][2])} la ${nr(AI[0][2])} € / invitat`:"preț fix pe invitat";
const BM_TXT=Object.entries(BM).map(([n,v])=>`${n} ${n==="1"?"barman":"barmani"} ${v} €`).join(", ");
const SITE="https://cocktailphilosophy.ro";
/* regula meniului (21 dec. 2026): cu alcool clientul alege 10 (portalul îl lasă și mai puține); cele fără alcool sunt incluse mereu */
const ALEGE="Din cele 14 cocktailuri cu alcool alegeți 10. Cele 4 Zero-proof signature sunt incluse mereu.";
const MENIU_PDF="https://paulgeorgescutiberiu-web.github.io/COCKTAIL/site-nou/meniu-cocktail-philosophy-2026.pdf?v=20261214";
/* mesajul care pleacă pe WhatsApp odată cu PDF-ul „ambele variante” (21 dec. 2026); se copiază și în clipboard, pentru telefoanele unde WhatsApp îl pierde */
const MSG_AMBELE="Bună ziua! Vă mulțumim pentru interes 🍸\nVă trimit oferta Cocktail Philosophy, cu cele două variante de colaborare și meniul. Voi știți cel mai bine specificul evenimentului, așa că alegeți varianta care vi se potrivește; dacă aveți dubii, vă recomandăm noi cu drag.\nNe scrieți data și locația și vă confirmăm disponibilitatea.\nToate detaliile și calculatorul de preț sunt și pe site: https://cocktailphilosophy.ro/oferte/\nO zi frumoasă,\nPaul · Cocktail Philosophy";
const DEF=[
  {id:"ambele",titlu:"Ambele variante + meniu (completă)",desc:"Un singur PDF pentru client: cele două feluri de colaborare (All you can drink și barmani + consumație), meniul și testimonialele. Pleacă cu mesajul standard.",fisier:"oferte/cp-ambele-variante-complet.pdf",cover:"oferte/cp-ambele-variante-complet.jpg",toti:true,nume:"Oferta Cocktail Philosophy.pdf",msg:MSG_AMBELE},
  {id:"ambele-scurt",titlu:"Ambele variante + meniu (scurtă, 4 pagini)",desc:"Același lucru, pe scurt: comparația celor două variante, prețurile și meniul. Pleacă cu mesajul standard.",fisier:"oferte/cp-ambele-variante-scurt.pdf",cover:"oferte/cp-ambele-variante-scurt.jpg",toti:true,nume:"Oferta Cocktail Philosophy (pe scurt).pdf",msg:MSG_AMBELE},
  {id:"meniu-pdf",titlu:"Meniu pliant 2026 (PDF)",desc:"Meniul de print, de trimis clientului. "+ALEGE,fisier:MENIU_PDF,cover:"meniu-2026.jpg",toti:true},
  {id:"meniu-pdf-negru",titlu:"Meniu pliant 2026, pe negru (PDF)",desc:"Același meniu, pe temă întunecată, de trimis pe telefon. "+ALEGE,fisier:"oferte/cp-meniu-pliant-negru.pdf",cover:"oferte/cp-meniu-pliant-negru.jpg",toti:true,nume:"Meniu Cocktail Philosophy 2026.pdf"},
  {id:"calc",titlu:"Calculator preț pe invitat",desc:"Clientul alege câți invitați are și vede prețul pe invitat și totalul (all you can drink)",fisier:SITE+"/oferte/#invitati-150",cover:"calculator-pret.jpg",toti:true,doarLink:true},
  /* dec. 2026: câte două PDF-uri pe ofertă: cea completă (designul clasic, cu poze și testimoniale) și cea scurtă (2 pagini, pentru „cât costă?” pe WhatsApp).
     Toate au la final meniul cu „alegeți 10”. Sursele: oferte/ (refăcute cu scriptul din afara repo-ului; prețurile din site-nou/preturi.js) */
  {id:"allinc",titlu:"Ofertă All you can drink (completă)",desc:`PDF cu poze și testimoniale: băutură nelimitată, ${AI_TXT}, calculator de preț și meniul (alegeți 10)`,fisier:"oferte/cp-clasic-all-you-can-drink.pdf",cover:"oferte/cp-clasic-all-you-can-drink.jpg",toti:true},
  {id:"barmani",titlu:"Ofertă barmani + consumație (completă)",desc:`PDF cu poze și testimoniale: barmanii la preț fix${BM_TXT?": "+BM_TXT:""}. Băutura se plătește separat, exact cât se consumă. Cu meniul (alegeți 10).`,fisier:"oferte/cp-clasic-barmani-consumatie.pdf",cover:"oferte/cp-clasic-barmani-consumatie.jpg",toti:true},
  {id:"allinc-scurt",titlu:"Ofertă All you can drink (scurtă, 2 pagini)",desc:"Pentru cine întreabă doar „cât costă?”: prețuri, ce intră, cum rezervă și meniul",fisier:"oferte/cp-scurt-all-you-can-drink.pdf",cover:"oferte/cp-scurt-all-you-can-drink.jpg",toti:true},
  {id:"barmani-scurt",titlu:"Ofertă barmani + consumație (scurtă, 2 pagini)",desc:"Pentru cine întreabă doar „cât costă?”: prețul barmanilor, cum se plătește băutura și meniul",fisier:"oferte/cp-scurt-barmani-consumatie.pdf",cover:"oferte/cp-scurt-barmani-consumatie.jpg",toti:true},
  /* 22 dec. 2026: lista de prețuri a furnizorului (Pernod Ricard, din 1 ian. 2027), pentru clienții de la barmani + consumație.
     Cerut de Paul: exact materialul original, doar Excelul furnizorului transformat în PDF (LibreOffice), fără nicio modificare. O vede doar Paul. */
  {id:"lista-preturi",titlu:"Lista de prețuri Pernod Ricard 2027 (originalul furnizorului)",desc:"Lista primită de la Pernod Ricard România, valabilă din ianuarie 2027, exact cum a venit (Excel transformat în PDF). Prețuri de listă pe sticlă, fără TVA. Pentru clienții de la barmani + consumație.",fisier:"oferte/pernod-lista-preturi-2027.pdf",cover:"oferte/pernod-lista-preturi-2027.jpg",toti:false,nume:"WHS Price List New Proposal.pdf",msg:"Bună ziua! Vă trimit lista de prețuri primită de la furnizorul nostru, Pernod Ricard România, valabilă din ianuarie 2027. Prețurile sunt fără TVA. La varianta barmani + consumație plătiți băutura exact cât se consumă."},];
let docs=null,editing=null,saved=false,removed=[];
/* linkurile vechi (PDF-uri pe GitHub sau WordPress) trec pe paginile noi ale site-ului, cu textul la zi */
const OLD=/(meniu-2026|MENIU-2026-GOLD|oferta-all-inclusive|OFERTA-ALL-INCLUSIVE|oferta-barmani|PACHET-BARMANI)[^/]*\.pdf$/i;
const fixUrls=L=>{L=L.map(d=>{const n=DEF.find(x=>x.id===d.id);return n&&OLD.test(d.fisier||"")?{...d,titlu:n.titlu,desc:n.desc,fisier:n.fisier}:d});
  if(!L.some(d=>d.id==="calc")){const c=DEF.find(x=>x.id==="calc"),k=L.findIndex(d=>/^meniu/.test(d.id||""));L.splice(k<0?L.length:k+1,0,{...c})}
  return L};
/* documentele noi din listă (ex. meniul PDF, dec. 2026) apar și într-o listă salvată; meniul primește regula „10 din 14” */
const addNew=(L,removed)=>{const rm=Array.isArray(removed)?removed:[],out=L.map(d=>/^meniu/.test(d.id||"")&&!(d.desc||"").includes(ALEGE)?{...d,desc:((d.desc||"").replace(/\s*Din cele 14 cocktailuri cu alcool[^]*$/,"").replace(/\.?\s*$/,".")+" "+ALEGE).trim()}:d);
  DEF.forEach((n,k)=>{if(out.some(d=>d.id===n.id)||rm.includes(n.id))return;const prev=k?out.findIndex(d=>d.id===DEF[k-1].id):-1;out.splice(prev+1,0,{...n})});return out};
/* 16 dec. 2026: meniul e doar pliantul (fără cardul care ducea la pagina de pe site), iar oferta barmani + consumație o vede toată echipa.
   Se aplică o singură dată listei salvate (v < 2); ce schimbă Paul după aceea rămâne cum a pus el. */
/* 17 dec. 2026 (v3): ofertele All you can drink și barmani devin PDF-urile complete (le vede toată echipa), plus variantele scurte. */
const V_LISTA=3,OFERTE=["allinc","barmani","allinc-scurt","barmani-scurt"];
const laZi=x=>{const v=x.v||0,rm=(Array.isArray(x.removed)?x.removed:[]).filter(id=>!(v<2&&["barmani","meniu-pdf"].includes(id))&&!(v<3&&OFERTE.includes(id)));
  let L=v<2?x.docs.filter(d=>d.id!=="meniu"):x.docs;
  if(v<3)L=L.map(d=>{const n=DEF.find(q=>q.id===d.id&&OFERTE.includes(q.id));return n?{...d,titlu:n.titlu,desc:n.desc,fisier:n.fisier,cover:n.cover,toti:true}:d});
  return {docs:addNew(fixUrls(L),rm),removed:rm}};
const adm=()=>!!F.isAdmin;
window.__ofDocs=()=>docs||DEF;   // pentru căutarea de pe Acasă
const url=p=>{try{return new URL(p,location.href.split("#")[0]).href}catch(e){return p}};
async function load(){
  try{const d=await F.fs.doc(`${F.base}/config/oferte`).get();if(d.exists&&Array.isArray(d.data().docs))({docs,removed}=laZi(d.data()));else docs=DEF.map(x=>({...x}));saved=d.exists}
  catch(e){docs=DEF.map(x=>({...x}))}
  render();
}
async function persist(){
  try{await F.fs.doc(`${F.base}/config/oferte`).set({docs,removed,v:V_LISTA,at:new Date().toISOString()});saved=true;return true}
  catch(e){toast("Nu am putut salva lista. Verifică internetul.");return false}
}
function card(d,i){
  return `<div class="of-card">
    ${d.cover?`<a href="${esc(url(d.fisier))}" target="_blank" rel="noopener" class="of-cover"><img src="${esc(url(d.cover))}" alt="" loading="lazy" onerror="this.parentNode.classList.add('none')"></a>`:""}
    <div class="of-body"><b>${esc(d.titlu)}</b>${adm()&&!d.toti?` <span class="of-tag">doar eu</span>`:""}<p class="ev-file">${esc(d.desc||"")}</p>
    <div class="ct-b"><a class="btn primary" href="${esc(url(d.fisier))}" target="_blank" rel="noopener">Deschide</a>
      <button class="btn" data-share="${i}">Trimite clientului</button><button class="btn" data-copy="${i}">Copiază linkul</button>
      ${adm()?`<button class="btn" data-oed="${i}">Editează</button>`:""}</div></div></div>`;
}
function viewList(){
  if(!docs)return `<p class="ev-file">Se încarcă…</p>`;
  const L=docs.map((d,i)=>[d,i]).filter(([d])=>adm()||d.toti);
  let h=`<div class="st-top"><div><p class="ev-sub">Oferte și meniu</p><p class="ev-file">Deschide sau trimite clientului ultima variantă, direct de aici.</p></div>
    ${adm()?`<div class="st-acts"><button class="btn primary" data-opers="1">Ofertă personalizată</button><button class="btn" data-oadd="1">Adaugă document</button></div>`:""}</div>`;
  if(!L.length)return h+`<div class="ev-ok">Nu e niciun document încă.</div>`;
  h+=`<div class="of-grid">${L.map(([d,i])=>card(d,i)).join("")}</div>`;
  if(adm())h+=`<p class="ev-help">Ca să actualizezi o ofertă: în WordPress, la Media, deschide fișierul și folosește „Înlocuiește media”, cu opțiunea de a înlocui doar fișierul. Adresa rămâne aceeași, deci site-ul și aplicația arată imediat noua variantă. Pentru un document nou, apasă „Adaugă document” și alege PDF-ul; îl pun eu în Google Drive. Atenție: oricine are linkul unui PDF îl poate deschide, așa că pune acolo doar ce poți trimite clienților.</p>`;
  return h;
}
function viewEdit(){
  const d=editing.d,row=(k,l,ph)=>`<label>${l}<input data-od="${k}" value="${esc(d[k]||"")}" placeholder="${esc(ph||"")}"></label>`;
  return `<div class="st-top"><div><p class="ev-sub">${editing.i==null?"Document nou":"Editează documentul"}</p></div><div class="st-acts"><button class="btn" data-oback="1">Renunță</button></div></div>
    <div class="st-meta">${row("titlu","Titlu","Ofertă Nuntă 2027")}${row("desc","Descriere scurtă","")}</div>
    <div class="st-ai"><p class="ev-sub" style="margin:0 0 6px">Fișierul PDF</p>
      ${editing.up?`<p class="ev-file">Se încarcă în Google Drive…</p>`:d.fisier?`<p class="ev-file">✓ ${esc(editing.upName||"Fișier ales")} · <a href="${esc(url(d.fisier))}" target="_blank" rel="noopener">deschide</a></p>`:""}
      <label class="btn primary ct-up">${d.fisier?"Alege alt PDF":"Alege PDF-ul de pe calculator sau telefon"}<input type="file" id="ofFile" accept="application/pdf" hidden></label>
      <p class="ev-file">Îl pun în Google Drive, în dosarul „Oferte și meniuri”, cu link pe care îl poate deschide oricine îl primește.</p>
      <details${d.fisier&&!editing.upName?" open":""}><summary class="ev-file">Sau pune un link</summary><div class="st-meta">${row("fisier","Link către PDF","https://…")}${row("cover","Imagine copertă (opțional, link)","")}</div></details></div>
    <label class="ct-opt"><input type="checkbox" data-od="toti"${d.toti?" checked":""}><span>Îl vede toată echipa (altfel doar tu)</span></label>
    <div class="st-save">${editing.i!=null?`<button class="btn st-del" data-odel="1">Șterge din listă</button> `:""}<button class="btn primary" data-osave="1">Salvează</button></div>`;
}
function render(){V.innerHTML=editing?viewEdit():viewList()}
async function share(d,btn){
  const n=DEF.find(x=>x.id===d.id)||{},msg=d.msg||n.msg,nume=d.nume||n.nume;
  const u=url(d.fisier),lbl=btn.textContent,txt=msg||`${d.titlu} · Cocktail Philosophy${/^meniu/.test(d.id||"")?"\n"+ALEGE:""}`,wa=()=>window.open("https://wa.me/?text="+encodeURIComponent(d.doarLink?u:`${txt}\n${u}`),"_blank");
  btn.disabled=true;btn.textContent="Se pregătește…";
  if(msg){try{await navigator.clipboard.writeText(msg)}catch(e){}}   // dacă WhatsApp pierde textul, îl lipești
  try{
    if(navigator.canShare&&/\.pdf(\?|$)/i.test(u)){   // PDF-ul se trimite ca fișier; o pagină de pe site, ca link
      try{const r=await fetch(u);if(r.ok){const b=await r.blob(),file=new File([b],nume||decodeURIComponent(u.split("/").pop().split("?")[0])||"oferta.pdf",{type:b.type||"application/pdf"});
        if(navigator.canShare({files:[file]})){await navigator.share({files:[file],title:d.titlu,text:txt});if(msg)toast("Mesajul e și copiat: dacă nu apare în WhatsApp, lipește-l.");return}}}catch(x){if(x&&x.name==="AbortError")return}
    }
    if(navigator.share){await navigator.share(d.doarLink?{url:u}:{title:d.titlu,text:txt,url:u});return}
    wa();
  }catch(e){if(!e||e.name!=="AbortError")wa()}
  finally{btn.disabled=false;btn.textContent=lbl}
}
V.addEventListener("change",async e=>{
  if(e.target.id!=="ofFile"||!editing)return;const fl=e.target.files&&e.target.files[0];if(!fl)return;
  V.querySelectorAll("[data-od]").forEach(el=>{editing.d[el.dataset.od]=el.type==="checkbox"?el.checked:el.value.trim()});
  if(fl.type&&fl.type!=="application/pdf"){toast("Alege un fișier PDF.");return}
  if(!window.__gd){toast("Legătura cu Google Drive nu e disponibilă acum.");return}
  editing.up=true;render();
  try{const r=await window.__gd.uploadPublic(fl,"Oferte și meniuri");editing.d.fisier=r.link;editing.upName=r.name;if(!editing.d.titlu)editing.d.titlu=fl.name.replace(/\.pdf$/i,"");toast("PDF-ul e încărcat. Apasă Salvează.")}
  catch(err){console.warn(err);toast(err&&err.msg||"Nu am putut încărca PDF-ul în Drive.")}
  finally{editing.up=false;render()}
});
V.addEventListener("click",async e=>{
  const t=e.target;
  const sh=t.closest("[data-share]");if(sh){share(docs[+sh.dataset.share],sh);return}
  const cp=t.closest("[data-copy]");if(cp){const u=url(docs[+cp.dataset.copy].fisier);try{await navigator.clipboard.writeText(u);toast("Linkul e copiat. Îl poți lipi în mesaj sau e-mail.")}catch(x){prompt("Linkul documentului:",u)}return}
  const ed=t.closest("[data-oed]");if(ed){const i=+ed.dataset.oed;editing={i,d:{...docs[i]}};render();return}
  if(t.closest("[data-oadd]")){editing={i:null,d:{id:"d"+Date.now(),titlu:"",desc:"",fisier:"",cover:"",toti:false}};render();return}
  if(t.closest("[data-oback]")){editing=null;render();return}
  const grab=()=>V.querySelectorAll("[data-od]").forEach(el=>{editing.d[el.dataset.od]=el.type==="checkbox"?el.checked:el.value.trim()});
  if(t.closest("[data-osave]")){grab();if(!editing.d.titlu||!editing.d.fisier){toast("Completează titlul și alege PDF-ul.");return}delete editing.up;delete editing.upName;
    if(editing.i==null)docs.push(editing.d);else docs[editing.i]=editing.d;if(await persist()){editing=null;render();toast("Lista a fost salvată.")}return}
  if(t.closest("[data-odel]")){const gone=docs[editing.i];if(gone&&DEF.some(n=>n.id===gone.id)&&!removed.includes(gone.id))removed.push(gone.id);docs.splice(editing.i,1);if(await persist()){editing=null;render();toast("Documentul a fost scos din listă.")}return}
});
let started=false;
function start(){if(started)return;started=true;load()}
document.querySelectorAll("nav.tabs button").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.view==="oferte")start()}));
if(store.get("tab","evenimente")==="oferte")start();
})();
