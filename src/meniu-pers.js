/* ---------- Meniul personalizat al evenimentului ----------
   În Fișa evenimentului: butonul deschide Claude (aplicația sau site-ul, pe abonamentul lui Paul) cu cererea gata scrisă: evenimentul,
   cocktailurile, QR-ul, regulile pliantului și indicațiile. Nu există cheie sau server AI aici.
   Linkul către Claude duce doar text, deci poza cu tema (invitația) merge separat: pe calculator se copiază și se lipește în Claude
   (Cmd/Ctrl+V), pe telefon pleacă prin „Trimite către”, împreună cu cererea. Tema nu se salvează nicăieri.
   Meniul gata (PDF sau poze) se pune înapoi în fișă: PDF-ul în Drive (Evenimente → anul), iar paginile, ca imagini mici, în
   config/meniu-<cod> {pag, nume, link, at}, ca să le vadă și barmanii. */
const MP={docs:{},subs:{},st:{}};
const mpF=()=>window.CPFS||{};
const mpCod=e=>(e.ct?"ct-"+e.ct:window.__qr?window.__qr.code(e,D):"").replace(/[^A-Za-z0-9_-]/g,"-").slice(0,110);
const mpSt=k=>MP.st[k]=MP.st[k]||{txt:"",msg:"",lucru:"",fis:null,del:false,tema:null,temaL:false};
const mpRef=k=>mpF().fs.doc(`${mpF().base}/config/meniu-${k}`);
function mpSub(k){if(!k||MP.subs[k]||!mpF().fs)return;MP.subs[k]=mpRef(k).onSnapshot(s=>{const v=JSON.stringify(MP.docs[k]||null);MP.docs[k]=s.exists?s.data():null;if(v!==JSON.stringify(MP.docs[k]))rerender()},()=>{MP.subs[k]=null})}

/* cocktailurile evenimentului: din meniul serii; fără el, cele alese de client; altfel tot meniul */
function mpCock(e){const cer=window.__cer?window.__cer.pentru(e):null,L=e.menu&&e.menu.length?e.menu:cer&&cer.menuIds.length?cer.menuIds:null;
  const gen=R.filter(r=>r.sec!==""&&r.sec!=null);if(!L)return gen;
  const S=new Set(L.map(norm));return gen.concat(R.filter(r=>!gen.includes(r))).filter(r=>S.has(norm(r.name))||S.has(norm(r.id)))}
const mpIng=r=>r.ingM||(r.ing||[]).map(i=>i.n).filter(Boolean).slice(0,5).join(", ");
const MP_MODEL="https://paulgeorgescutiberiu-web.github.io/COCKTAIL/site-nou/meniu-cocktail-philosophy-2026.pdf";
/* cererea pentru Claude; fără telefon, prețuri sau discuțiile cu clientul */
function mpCerere(e,txt,tema){
  const c=window.__cer?window.__cer.pentru(e):null,L=mpCock(e),g=(t,f)=>{const x=L.filter(f);return x.length?`${t}:\n${x.map(r=>`- ${r.name}: ${mpIng(r)}`).join("\n")}`:""};
  const z=r=>r.zero||r.sec==="zero",cere=c?[c.obs,...c.det].filter(Boolean).join("\n").slice(0,3000):"";
  return [`Fă meniul tipărit personalizat pentru evenimentul de mai jos, al firmei mele Cocktail Philosophy (bar mobil de cocktailuri, Sibiu). Vreau PDF-ul gata de tipar.`,
    `EVENIMENTUL: ${[e.name,e.date?`${dLong(e.date)} ${e.date.getFullYear()}`:"",e.persons?e.persons+" persoane":""].filter(Boolean).join(", ")}`,
    tema?`TEMA: e în poza pusă de mine aici (invitația sau logo-ul clientului). Ia din ea culorile, desenele, stilul literelor și numele. Dacă nu vezi nicio poză în mesaj, NU începe și nu inventa o temă: spune-mi că lipsește și așteaptă să o atașez.`
      :`TEMA: e în poza sau PDF-ul pe care îl atașez aici. Dacă nu am atașat nimic și nici indicațiile de mai jos nu spun tema, cere-mi-o înainte să începi.`,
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
/* ---------- tema: invitația sau logo-ul clientului ---------- */
const mpTel=()=>/Android|iPhone|iPad/.test(navigator.userAgent);
const mpShare=T=>{try{return !!(T&&mpTel()&&navigator.canShare&&navigator.canShare({files:T.F}))}catch(x){return false}};
const mpTasta=()=>/Mac/.test(navigator.userAgent)?"⌘V":"Ctrl+V";
/* ecranul așteaptă cât timp se scrie în căsuță; aici se reface pe loc și cursorul revine unde era */
function mpArata(){const a=document.activeElement,s=a&&a.matches&&a.matches("#evView .mp-txt")?[a.selectionStart,a.selectionEnd]:null;if(s)a.blur();rerender();
  const n=s&&$("#evView .mp-txt");if(n){n.focus({preventScroll:true});n.setSelectionRange(...s)}}
/* toate pozele (sau paginile PDF-ului) una lângă alta, într-un singur PNG: atât primește clipboardul */
async function mpTema(k,L){const st=mpSt(k);st.temaL=true;st.msg="";mpArata();
  try{const pag=await mpPagini(L),I=await Promise.all(pag.map(async s=>{const i=new Image();i.src=s;await i.decode();return i}));
    const H=Math.min(1600,Math.max(...I.map(i=>i.naturalHeight))),W=I.reduce((a,i)=>a+i.naturalWidth*H/i.naturalHeight,0),m=Math.min(1,2800/W),c=document.createElement("canvas"),x=c.getContext("2d");
    c.width=Math.max(1,Math.round(W*m));c.height=Math.max(1,Math.round(H*m));let l=0;for(const i of I){const w=i.naturalWidth*H/i.naturalHeight*m;x.drawImage(i,l,0,w,H*m);l+=w}
    const blob=await new Promise((ok,nu)=>c.toBlob(b=>b?ok(b):nu(new Error("png")),"image/png"));st.tema={F:L,pag,blob}}
  catch(x){console.warn(x);st.msg="Nu am putut deschide poza cu tema. Încearcă JPG, PNG sau PDF."}
  st.temaL=false;mpArata()}
/* deschide Claude cu cererea scrisă. Fără temă: cererea e și copiată. Cu temă: în clipboard e poza, de lipit în Claude. */
async function mpDeschide(e,app){
  const st=mpSt(mpCod(e)),T=st.tema,t=mpCerere(e,st.txt,T),q=encodeURIComponent(t);let ok=false;
  if(T){try{await Promise.race([navigator.clipboard.write([new ClipboardItem({"image/png":T.blob})]),new Promise((_,nu)=>setTimeout(()=>nu(new Error("timp")),800))]);ok=true}catch(x){console.warn(x)}}
  else try{navigator.clipboard.writeText(t).catch(()=>{})}catch(x){}
  if(app)location.href="claude://claude.ai/new?q="+q;else window.open("https://claude.ai/new?q="+q,"_blank","noopener");
  if(T&&!ok){st.msg="Poza nu s-a putut copia. În Claude, atașeaz-o cu butonul + înainte să trimiți.";rerender();return}
  toast(T?`Poza e copiată. În Claude apasă ${mpTel()?"lung și Lipește":mpTasta()}, apoi trimite.`:"Cererea e scrisă și copiată. În Claude atașezi tema și trimiți.");
}
/* telefon: poza și cererea pleacă împreună către aplicația Claude; cererea e și copiată, dacă aplicația ia doar poza */
async function mpTrimite(e){const st=mpSt(mpCod(e)),T=st.tema,t=mpCerere(e,st.txt,T);
  try{navigator.clipboard.writeText(t).catch(()=>{})}catch(x){}
  try{await navigator.share({files:T.F,text:t})}catch(x){if(x&&x.name==="AbortError")return;console.warn(x);st.msg="Telefonul nu a putut trimite poza. Apasă „Deschide Claude” și atașeaz-o acolo cu butonul +.";rerender()}}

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
  const T=st.tema,sh=mpShare(T),calc=/Mac|Windows/.test(navigator.userAgent)&&!mpTel();
  h+=`<p class="sp-g">${are?"Altă variantă":"1. Fă-l în Claude"}</p>${are?"":`<p class="ev-file">Pune invitația sau logo-ul clientului și scrie ce vrei. Claude primește cererea gata scrisă: evenimentul, cele ${mpCock(e).length} cocktailuri, QR-ul și formatul pliantului.</p>`}
    ${T?`<div class="mp-tema">${T.pag.map((s,i)=>`<img src="${s}" alt="Tema, poza ${i+1}">`).join("")}</div>`:""}
    <p class="mp-b"><label class="btn mp-up">${st.temaL?"Pregătesc poza…":T?"Schimbă poza":"🖼 Invitația sau tema (poză, PDF)"}<input type="file" data-mptema="1" accept="image/*,application/pdf,.pdf" multiple hidden${st.temaL?" disabled":""}></label>${T?`<button type="button" class="btn" data-mpb="faratema">Scoate poza</button>`:""}</p>
    <textarea class="mp-in mp-txt" data-mptxt="1" rows="3" maxlength="3000" aria-label="Indicații pentru meniu" placeholder="ex. tema mării, albastru și auriu, pe copertă Ana și Dan">${esc(st.txt)}</textarea>
    ${T?`<p class="ev-file mp-pas">${sh?"Apasă butonul și alege <b>Claude</b> din listă. Dacă apare doar poza, lipește și textul: e deja copiat.":`După ce se deschide Claude, <b>${mpTel()?"apasă lung în căsuța de text și alege Lipește":"apasă "+mpTasta()}</b>: apare poza. Abia apoi trimite.`}</p>`:""}
    <p class="mp-b">${sh?`<button type="button" class="btn primary" data-mpb="trimite">Trimite la Claude</button>`:""}<button type="button" class="btn${sh?"":" primary"}" data-mpb="web"${st.temaL?" disabled":""}>Deschide Claude</button>${calc?`<button type="button" class="btn" data-mpb="app"${st.temaL?" disabled":""}>În aplicația Claude</button>`:""}</p>
    <p class="sp-g">${are?"Înlocuiește meniul":"2. Pune aici meniul gata, făcut de Claude"}</p>
    <label class="btn mp-up">${st.lucru?esc(st.lucru):"📎 Meniul gata (PDF sau poze)"}<input type="file" data-mpfis="1" accept="application/pdf,.pdf,image/*" multiple hidden${st.lucru?" disabled":""}></label>`;
  if(st.msg)h+=`<p class="ev-alert">${esc(st.msg)}</p>`;
  if(st.fis&&!st.lucru)h+=`<p class="mp-b"><button type="button" class="btn" data-mpb="drive">Pune originalul în Drive</button></p>`;
  return h+`</section>`;
}
$("#evView").addEventListener("change",ev=>{const t=ev.target,b=t.closest(".mp"),e=D&&D.events.find(x=>x.id===route);if(!b||!e||!(t.dataset.mpfis||t.dataset.mptema))return;const tema=!!t.dataset.mptema,L=[...t.files];t.value="";if(L.length)tema?mpTema(b.dataset.mp,L):mpPune(b.dataset.mp,L,e)});
$("#evView").addEventListener("input",ev=>{const t=ev.target,b=t.closest(".mp");if(b&&t.dataset.mptxt)mpSt(b.dataset.mp).txt=t.value});
$("#evView").addEventListener("click",async ev=>{const s=ev.target.closest(".mp"),e=D&&D.events.find(x=>x.id===route);if(!s||!e)return;const k=s.dataset.mp,st=mpSt(k);
  const z=ev.target.closest("[data-mpz]");if(z){const o=document.createElement("div");o.className="mp-mare";o.setAttribute("role","dialog");o.setAttribute("aria-label","Meniul");o.innerHTML=`<button type="button" class="btn">Închide</button>`;o.append(z.firstElementChild.cloneNode());o.onclick=x=>{if(x.target.tagName!=="IMG")o.remove()};document.body.append(o);return}
  const b=ev.target.closest("[data-mpb]");if(!b)return;const a=b.dataset.mpb;
  if(a==="web"||a==="app"){mpDeschide(e,a==="app");return}
  if(a==="trimite"){mpTrimite(e);return}
  if(a==="faratema"){st.tema=null;rerender();return}
  if(a==="drive"){mpDrive(k,st,e);return}
  if(a==="sterge"){if(!st.del){st.del=true;rerender();setTimeout(()=>{if(st.del){st.del=false;rerender()}},4000);return}
    st.del=false;try{await mpRef(k).delete();toast("Meniul e scos din fișă. Originalul rămâne în Drive.")}catch(x){toast("Nu s-a putut scoate. Verifică internetul.")}rerender()}});
