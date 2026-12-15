/* ---------- Meniul personalizat al evenimentului ----------
   În Fișa evenimentului: butonul deschide Claude (aplicația sau site-ul, pe abonamentul lui Paul) cu cererea gata scrisă: evenimentul,
   cocktailurile, QR-ul, regulile pliantului și indicațiile. Poza sau PDF-ul cu tema se atașează acolo. Nu există cheie sau server AI aici.
   Meniul gata (PDF sau poze) se pune înapoi în fișă: PDF-ul în Drive (Evenimente → anul), iar paginile, ca imagini mici, în
   config/meniu-<cod> {pag, nume, link, at}, ca să le vadă și barmanii. */
const MP={docs:{},subs:{},st:{}};
const mpF=()=>window.CPFS||{};
const mpCod=e=>(e.ct?"ct-"+e.ct:window.__qr?window.__qr.code(e,D):"").replace(/[^A-Za-z0-9_-]/g,"-").slice(0,110);
const mpSt=k=>MP.st[k]=MP.st[k]||{txt:"",msg:"",lucru:"",fis:null,del:false};
const mpRef=k=>mpF().fs.doc(`${mpF().base}/config/meniu-${k}`);
function mpSub(k){if(!k||MP.subs[k]||!mpF().fs)return;MP.subs[k]=mpRef(k).onSnapshot(s=>{const v=JSON.stringify(MP.docs[k]||null);MP.docs[k]=s.exists?s.data():null;if(v!==JSON.stringify(MP.docs[k]))rerender()},()=>{MP.subs[k]=null})}

/* cocktailurile evenimentului: din meniul serii; fără el, cele alese de client; altfel tot meniul */
function mpCock(e){const cer=window.__cer?window.__cer.pentru(e):null,L=e.menu&&e.menu.length?e.menu:cer&&cer.menuIds.length?cer.menuIds:null;
  const gen=R.filter(r=>r.sec!==""&&r.sec!=null);if(!L)return gen;
  const S=new Set(L.map(norm));return gen.concat(R.filter(r=>!gen.includes(r))).filter(r=>S.has(norm(r.name))||S.has(norm(r.id)))}
const mpIng=r=>r.ingM||(r.ing||[]).map(i=>i.n).filter(Boolean).slice(0,5).join(", ");
const MP_MODEL="https://paulgeorgescutiberiu-web.github.io/COCKTAIL/site-nou/meniu-cocktail-philosophy-2026.pdf";
/* cererea pentru Claude; fără telefon, prețuri sau discuțiile cu clientul */
function mpCerere(e,txt){
  const c=window.__cer?window.__cer.pentru(e):null,L=mpCock(e),g=(t,f)=>{const x=L.filter(f);return x.length?`${t}:\n${x.map(r=>`- ${r.name}: ${mpIng(r)}`).join("\n")}`:""};
  const z=r=>r.zero||r.sec==="zero",cere=c?[c.obs,...c.det].filter(Boolean).join("\n").slice(0,3000):"";
  return [`Fă meniul tipărit personalizat pentru evenimentul de mai jos, al firmei mele Cocktail Philosophy (bar mobil de cocktailuri, Sibiu). Vreau PDF-ul gata de tipar.`,
    `EVENIMENTUL: ${[e.name,e.date?`${dLong(e.date)} ${e.date.getFullYear()}`:"",e.persons?e.persons+" persoane":""].filter(Boolean).join(", ")}`,
    `TEMA: e în poza sau PDF-ul pe care îl atașez aici. Dacă nu am atașat nimic și nici indicațiile de mai jos nu spun tema, cere-mi-o înainte să începi.`,
    txt.trim()?`INDICAȚIILE MELE:\n${txt.trim()}`:"",
    cere?`CE A CERUT CLIENTUL (dacă vrea cocktailuri în plus, pune-le pe meniu):\n${cere}`:"",
    `COCKTAILURILE, exact acestea:\n${[g("Signature",r=>!z(r)&&r.sec!=="cls"),g("Classics",r=>!z(r)&&r.sec==="cls"),g("Zero-proof signature",z)].filter(Boolean).join("\n")}`,
    `CUM TREBUIE SĂ FIE:
- Același format ca pliantul meu: ${MP_MODEL}. O foaie A5 pe lat (210 × 148 mm), împăturită la mijloc: pagina 1 = spatele (stânga) și coperta (dreapta), pagina 2 = interiorul.
- Pe copertă: logo-ul Cocktail Philosophy, numele evenimentului și logo-ul clientului, dacă e în ce am atașat. Culorile și desenele vin din temă.
- Pe spate: telefon 0743 785 655, cocktailphilosophy.ro și un cod QR către https://cocktailphilosophy.ro/bar/?e=${encodeURIComponent(window.__qr.code(e,D))}. Verifică să se scaneze.
- Aerisit, ușor de citit în lumină slabă, numele cocktailurilor colorate, nu negre. Fără aspect de imagine făcută de AI, fără degrade și sclipici.
- Text în română, cu diacritice.
- La final dă-mi două PDF-uri: unul pentru tipar, cu 3 mm în plus pe fiecare margine, și unul fără, de trimis clientului.`].filter(Boolean).join("\n\n").slice(0,12000);
}
/* copiază cererea și deschide Claude; fereastra se deschide în aceeași apăsare, altfel browserul o blochează */
function mpDeschide(e,app){
  const t=mpCerere(e,mpSt(mpCod(e)).txt),q=encodeURIComponent(t);
  try{navigator.clipboard.writeText(t).catch(()=>{})}catch(x){}
  if(app)location.href="claude://claude.ai/new?q="+q;else window.open("https://claude.ai/new?q="+q,"_blank","noopener");
  toast("Cererea e scrisă și copiată. În Claude atașezi tema și trimiți.");
}

/* ---------- meniul gata: pagini mici pentru fișă + originalul în Drive ---------- */
let mpPJ=null;
function mpPdfjs(){if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);const B="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/";
  if(!mpPJ)mpPJ=new Promise((res,rej)=>{const s=document.createElement("script");s.src=B+"pdf.min.js";s.onload=async()=>{try{
      // motorul se ia ca text: de pe alt site, browserul nu îl pornește direct
      window.pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([await(await fetch(B+"pdf.worker.min.js")).text()],{type:"text/javascript"}));res(window.pdfjsLib)}catch(x){mpPJ=null;rej(x)}};
    s.onerror=()=>{mpPJ=null;rej(new Error("internet"))};document.head.appendChild(s)});return mpPJ}
async function mpPagini(L){
  const C=[],alb=(w,h)=>{const c=document.createElement("canvas");c.width=Math.round(w);c.height=Math.round(h);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);return [c,x]};
  for(const f of L){
    if(f.type==="application/pdf"||/\.pdf$/i.test(f.name)){const P=await(await mpPdfjs()).getDocument({data:await f.arrayBuffer()}).promise;
      for(let i=1;i<=P.numPages&&C.length<4;i++){const p=await P.getPage(i),v0=p.getViewport({scale:1}),v=p.getViewport({scale:1600/Math.max(v0.width,v0.height)}),[c,x]=alb(v.width,v.height);await p.render({canvasContext:x,viewport:v}).promise;C.push(c)}}
    else if(C.length<4){const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,1600/Math.max(i.naturalWidth,i.naturalHeight)),[c,x]=alb(i.naturalWidth*k,i.naturalHeight*k);x.drawImage(i,0,0,c.width,c.height);C.push(c)}finally{URL.revokeObjectURL(u)}}}
  if(!C.length)throw new Error("gol");
  // un document din baza de date ține cel mult 1 MB: scad calitatea, apoi mărimea, până încape
  for(const [m,q] of [[1,.85],[1,.7],[.75,.75],[.6,.7],[.45,.6]]){const O=C.map(c=>{if(m===1)return c.toDataURL("image/jpeg",q);const [d,x]=alb(c.width*m,c.height*m);x.drawImage(c,0,0,d.width,d.height);return d.toDataURL("image/jpeg",q)});if(O.join("").length<850000)return O}
  throw new Error("mare");
}
async function mpDrive(k,st,e){const f=st.fis;st.lucru="Pun originalul în Drive…";st.msg="";
  const an=(e.date||new Date()).getFullYear(),up=window.__gd.upload(f,an);rerender();   // cererea către Google pleacă în aceeași apăsare
  try{const r=await up;await mpRef(k).set({link:r.link},{merge:true});st.fis=null}
  catch(x){st.msg="Meniul e în fișă, dar originalul nu a ajuns în Drive"+(x&&x.msg?": "+x.msg:". Încearcă din nou.")}
  st.lucru="";rerender()}
async function mpPune(k,L,e){const st=mpSt(k),pdf=L.find(f=>f.type==="application/pdf"||/\.pdf$/i.test(f.name))||L[0];
  const up=window.__gd?window.__gd.upload(pdf,(e.date||new Date()).getFullYear()):Promise.reject({});up.catch(()=>{});
  st.msg="";st.lucru="Pregătesc meniul…";rerender();
  let pag;try{pag=await mpPagini(L)}catch(x){console.warn(x);st.lucru="";st.msg=x.message==="mare"?"Fișierul are paginile prea încărcate. Încearcă varianta pentru client sau o poză.":"Nu am putut deschide fișierul. Încearcă PDF, JPG sau PNG.";rerender();return}
  try{await mpRef(k).set({pag,nume:pdf.name||"meniu",link:"",at:new Date().toISOString()})}catch(x){st.lucru="";st.msg="Meniul nu s-a salvat. Verifică internetul.";rerender();return}
  toast("Meniul e în fișă. Îl văd și barmanii.");st.lucru="Pun originalul în Drive…";rerender();
  try{const r=await up;await mpRef(k).set({link:r.link},{merge:true})}catch(x){st.fis=pdf;st.msg="Meniul e în fișă, dar originalul nu a ajuns în Drive"+(x&&x.msg?": "+x.msg:".")}
  st.lucru="";rerender()}

/* ---------- cardul din fișă ---------- */
function mpHTML(e){
  const k=mpCod(e);if(!k)return "";mpSub(k);const adm=evAdm(),d=MP.docs[k],P=(d&&Array.isArray(d.pag)?d.pag:[]).filter(s=>/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s)),st=mpSt(k),are=P.length>0;
  if(!are&&!adm)return "";
  let h=`<section class="sp-card mp" data-mp="${esc(k)}"><h3>Meniul personalizat</h3>`;
  if(are)h+=`<div class="mp-pg">${P.map((s,i)=>`<button type="button" data-mpz="${i}" aria-label="Mărește pagina ${i+1}"><img src="${s}" alt="Meniul, pagina ${i+1}"></button>`).join("")}</div>`;
  if(!adm)return h+`</section>`;
  if(are)h+=`<p class="mp-b">${/^https:\/\/drive\.google\.com\//.test(d.link||"")?`<a class="btn primary" href="${esc(d.link)}" target="_blank" rel="noopener">Deschide PDF-ul din Drive</a>`:""}<button type="button" class="btn" data-mpb="sterge">${st.del?"Sigur? Scoate meniul":"Scoate din fișă"}</button></p>`;
  h+=`<p class="sp-g">${are?"Altă variantă":"1. Fă-l în Claude"}</p>${are?"":`<p class="ev-file">Scrie ce vrei și apasă butonul. Se deschide Claude cu toată cererea scrisă: evenimentul, cele ${mpCock(e).length} cocktailuri, QR-ul și formatul pliantului. Acolo atașezi poza sau PDF-ul cu tema și trimiți.</p>`}
    <textarea class="mp-in mp-txt" data-mptxt="1" rows="3" maxlength="3000" aria-label="Indicații pentru meniu" placeholder="ex. tema mării, albastru și auriu, pe copertă Ana și Dan">${esc(st.txt)}</textarea>
    <p class="mp-b"><button type="button" class="btn primary" data-mpb="web">Deschide Claude</button>${/Mac|Windows/.test(navigator.userAgent)&&!/Android|iPhone|iPad/.test(navigator.userAgent)?`<button type="button" class="btn" data-mpb="app">În aplicația Claude</button>`:""}</p>
    <p class="sp-g">${are?"Înlocuiește meniul":"2. Pune aici meniul gata"}</p>
    <label class="btn mp-up">${st.lucru?esc(st.lucru):"📎 Alege PDF-ul sau pozele"}<input type="file" data-mpfis="1" accept="application/pdf,.pdf,image/*" multiple hidden${st.lucru?" disabled":""}></label>`;
  if(st.msg)h+=`<p class="ev-alert">${esc(st.msg)}</p>`;
  if(st.fis&&!st.lucru)h+=`<p class="mp-b"><button type="button" class="btn" data-mpb="drive">Pune originalul în Drive</button></p>`;
  return h+`</section>`;
}
$("#evView").addEventListener("change",ev=>{const t=ev.target,b=t.closest(".mp"),e=D&&D.events.find(x=>x.id===route);if(!b||!e||!t.dataset.mpfis)return;const L=[...t.files];t.value="";if(L.length)mpPune(b.dataset.mp,L,e)});
$("#evView").addEventListener("input",ev=>{const t=ev.target,b=t.closest(".mp");if(b&&t.dataset.mptxt)mpSt(b.dataset.mp).txt=t.value});
$("#evView").addEventListener("click",async ev=>{const s=ev.target.closest(".mp"),e=D&&D.events.find(x=>x.id===route);if(!s||!e)return;const k=s.dataset.mp,st=mpSt(k);
  const z=ev.target.closest("[data-mpz]");if(z){const o=document.createElement("div");o.className="mp-mare";o.setAttribute("role","dialog");o.setAttribute("aria-label","Meniul");o.innerHTML=`<button type="button" class="btn">Închide</button>`;o.append(z.firstElementChild.cloneNode());o.onclick=x=>{if(x.target.tagName!=="IMG")o.remove()};document.body.append(o);return}
  const b=ev.target.closest("[data-mpb]");if(!b)return;const a=b.dataset.mpb;
  if(a==="web"||a==="app"){mpDeschide(e,a==="app");return}
  if(a==="drive"){mpDrive(k,st,e);return}
  if(a==="sterge"){if(!st.del){st.del=true;rerender();setTimeout(()=>{if(st.del){st.del=false;rerender()}},4000);return}
    st.del=false;try{await mpRef(k).delete();toast("Meniul e scos din fișă. Originalul rămâne în Drive.")}catch(x){toast("Nu s-a putut scoate. Verifică internetul.")}rerender()}});
