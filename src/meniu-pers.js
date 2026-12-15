/* ---------- Meniul personalizat al evenimentului ----------
   În Fișa evenimentului: Paul încarcă tema (poze, PDF) + indicații, Claude (pe server: functions/meniu.js) alege textele, culorile și
   desenele, iar aici se pun în șablonul pliantului A5 împăturit: pagina 1 = spate + copertă, pagina 2 = interiorul.
   Se ține în config/meniu-<cod> {json, vers, stare, err, at, img}: îl văd și barmanii. Mărimile sunt în mm. */
const MP={docs:{},subs:{},st:{},gata:{}};
const mpF=()=>window.CPFS||{};
const mpCod=e=>(e.ct?"ct-"+e.ct:window.__qr?window.__qr.code(e,D):"").replace(/[^A-Za-z0-9_-]/g,"-").slice(0,110);
const mpSt=k=>MP.st[k]=MP.st[k]||{txt:"",fis:[],msg:"",ed:false,mare:false,cere:""};
const mpRef=k=>mpF().fs.doc(`${mpF().base}/config/meniu-${k}`);
function mpSub(k){if(!k||MP.subs[k]||!mpF().fs)return;MP.subs[k]=mpRef(k).onSnapshot(s=>{const vechi=MP.docs[k];MP.docs[k]=s.exists?s.data():null;
  const st=mpSt(k),d=MP.docs[k];if(st.cere&&d&&d.cere===st.cere&&d.stare!=="lucreaza"){if(d.stare==="gata")mpGata(k);else st.cere="",st.msg=d.err||"Nu a mers. Încearcă din nou."}
  if(JSON.stringify(vechi||null)!==JSON.stringify(d))rerender()},()=>{MP.subs[k]=null})}
const mpSpec=k=>{try{const d=MP.docs[k];return d&&d.json?JSON.parse(d.json):null}catch(e){return null}};

/* ---------- desenele de la Claude: trec doar formele simple ---------- */
const MP_EL=["svg","g","path","circle","ellipse","rect","line","polyline","polygon"],MP_AT=["d","cx","cy","r","rx","ry","x","y","width","height","x1","y1","x2","y2","points","fill","stroke","stroke-width","stroke-linecap","stroke-linejoin","stroke-miterlimit","fill-rule","opacity","fill-opacity","stroke-opacity","transform"];
function mpCurat(s,x,y,w,h){
  let doc;try{doc=new DOMParser().parseFromString(String(s||"").replace(/<!DOCTYPE[^>]*>/gi,""),"image/svg+xml")}catch(e){return ""}
  const r=doc.documentElement;if(!r||r.nodeName!=="svg"||doc.querySelector("parsererror"))return "";
  const vb=(r.getAttribute("viewBox")||"0 0 100 100").trim().split(/[\s,]+/).map(Number);if(vb.length!==4||vb.some(v=>!isFinite(v))||!(vb[2]>0&&vb[3]>0))return "";
  const out=n=>{if(n.nodeType!==1||!MP_EL.includes(n.nodeName))return "";
    const a=[...n.attributes].filter(t=>MP_AT.includes(t.name)&&!/url\(|[<>&"]|javascript/i.test(t.value)).map(t=>`${t.name}="${t.value}"`).join(" ");
    return `<${n.nodeName==="svg"?"g":n.nodeName} ${n.nodeName==="svg"?"":a}>${[...n.childNodes].map(out).join("")}</${n.nodeName==="svg"?"g":n.nodeName}>`};
  const k=Math.min(w/vb[2],h/vb[3]),ox=x+(w-vb[2]*k)/2-vb[0]*k,oy=y+(h-vb[3]*k)/2-vb[1]*k;
  return `<g transform="translate(${ox.toFixed(3)} ${oy.toFixed(3)}) scale(${k.toFixed(5)})">${out(r)}</g>`;
}
/* ---------- culori: ce nu s-ar citi în lumină slabă se corectează ---------- */
const mpHex=(c,def)=>/^#[0-9a-f]{6}$/i.test(c||"")?c.toUpperCase():def;
const mpRGB=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mpLum=c=>{const [r,g,b]=mpRGB(c).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
const mpCon=(a,b)=>{const x=mpLum(a),y=mpLum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function mpCiteste(c,bg,min){const spre=mpLum(bg)>.35?0:255;let x=c;for(let i=0;i<24&&mpCon(x,bg)<min;i++)x="#"+mpRGB(x).map(v=>Math.round(v+(spre-v)*.1).toString(16).padStart(2,"0")).join("");return mpCon(x,bg)<min?(spre?"#FFFFFF":"#1A1A18"):x}
const mpPe=bg=>mpCon("#FFFFFF",bg)>=3?"#FFFFFF":"#1A1A18";

/* ---------- textul: măsurat cu fonturile din PDF ---------- */
const MP_FONT={anton:["Anton","Anton.ttf"],playfair:["MP Playfair","PlayfairDisplay-BoldItalic.ttf"],greatvibes:["MP Vibes","GreatVibes.ttf"],text:["MP Barlow","BarlowCondensed-SemiBold.ttf"]};
let mpFP=null;
function mpFonturi(){if(!mpFP)mpFP=Promise.all(Object.entries(MP_FONT).map(async([k,[fam,f]])=>{const b=await(await fetch("fonturi-meniu/"+f)).arrayBuffer();
    const ff=new FontFace(k==="anton"?"MP Anton":fam,b.slice(0));await ff.load();document.fonts.add(ff);return [k,b]})).then(L=>Object.fromEntries(L)).catch(e=>{mpFP=null;throw e});return mpFP}
MP_FONT.anton[0]="MP Anton";
const mpCtx=document.createElement("canvas").getContext("2d");
const mpW=(t,f,s)=>{mpCtx.font=`100px "${MP_FONT[f][0]}"`;return mpCtx.measureText(t).width*s/100};
function mpRupe(t,f,s,w){const L=[];let r="";String(t||"").split(/\s+/).filter(Boolean).forEach(c=>{const n=r?r+" "+c:c;if(r&&mpW(n,f,s)>w){L.push(r);r=c}else r=n});if(r)L.push(r);return L}
/* cel mai mare corp de literă la care textul încape în n rânduri */
function mpIncape(t,f,max,min,w,n){let s=max;for(;s>min;s-=.25){const L=mpRupe(t,f,s,w);if(L.length<=n&&L.every(x=>mpW(x,f,s)<=w))return {s,L}}return {s:min,L:mpRupe(t,f,min,w).slice(0,n)}}
const mpT=(t,x,y,s,f,c,a,extra)=>`<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${s.toFixed(2)}" font-family="${MP_FONT[f][0]}" fill="${c}" text-anchor="${a||"start"}"${extra||""}>${esc(t)}</text>`;

/* cocktailurile evenimentului: din meniul serii; fără el, cele alese de client; altfel tot meniul */
function mpCock(e){const cer=window.__cer?window.__cer.pentru(e):null,L=e.menu&&e.menu.length?e.menu:cer&&cer.menuIds.length?cer.menuIds:null;
  const gen=R.filter(r=>r.sec!==""&&r.sec!=null);if(!L)return gen;
  const ord=gen.concat(R.filter(r=>!gen.includes(r))),S=new Set(L.map(norm));return ord.filter(r=>S.has(norm(r.name))||S.has(norm(r.id)))}
const mpIng=r=>r.ingM||(r.ing||[]).map(i=>i.n).filter(Boolean).slice(0,5).join(", ");
/* lista de pe meniu: mereu după meniul serii de acum (dacă scoți un cocktail din fișă, dispare și de aici) */
function mpLista(e,sp){const by=Object.fromEntries((sp.cocktailuri||[]).map(c=>[c.id,c]));const L=mpCock(e).map(r=>{const c=by[r.id]||{};return {cat:r.zero||r.sec==="zero"?"zero":r.sec==="cls"?"cls":"sig",n:c.nume||r.name,i:c.ingrediente||mpIng(r),org:r.name}});
  const am=new Set(L.map(x=>norm(x.n)));(sp.extra||[]).forEach(x=>{if(x&&x.nume&&!am.has(norm(x.nume)))L.push({cat:x.alcool===false?"zero":"sig",n:x.nume,i:x.ingrediente||"",extra:true})});return L}

/* ---------- cele două pagini, ca SVG (aceleași pentru ecran și pentru tipar) ---------- */
function mpPagini(e,sp,img,qr){
  const c0=sp.culori||{},bg=mpHex(c0.fundal,"#FFFEF1"),C={bg,text:mpCiteste(mpHex(c0.text,"#2F5242"),bg,4.5),acc:mpCiteste(mpHex(c0.accent,"#C2862D"),bg,3),banda:mpHex(c0.banda,"#1A1A18"),sig:mpHex(c0.signature,"#C2862D"),zero:mpHex(c0.zero,"#467460")};
  const ft=MP_FONT[sp.font]&&sp.font!=="text"?sp.font:"anton",cap=t=>ft==="anton"?String(t||"").toLocaleUpperCase("ro-RO"):String(t||""),lh=ft==="anton"?1.2:1.12;
  const pag=h=>`<svg xmlns="http://www.w3.org/2000/svg" text-rendering="geometricPrecision" viewBox="VB"><rect x="-3" y="-3" width="216" height="154" fill="${bg}"/>${h}</svg>`;
  const logo=(x,y,w,c)=>{const l=(window.__qr&&window.__qr.logo||"").replace(/<defs>[\s\S]*?<\/defs>/,"").replace(/class="cls-1"/g,`fill="${c}" fill-rule="evenodd"`).replace(/class="cls-2"/g,`fill="${c}"`).replace(/^<svg[^>]*>|<\/svg>$/g,"").replace(/ (id|data-name)="[^"]*"/g,"");return `<g transform="translate(${x} ${y}) scale(${w/1200})">${l}</g>`};
  /* pagina 1, dreapta: coperta */
  let h=`<rect x="-3" y="125" width="216" height="26" fill="${C.banda}"/>`;const cx=157.5;let y=11;
  h+=logo(cx-27,y,54,mpCiteste("#1A1A18",bg,4.5));y+=12;
  if(img&&img.src&&sp.imagine>0){const k=Math.min(60/img.w,24/img.h),w=img.w*k,hh=img.h*k;h+=`<image x="${(cx-w/2).toFixed(2)}" y="${y}" width="${w.toFixed(2)}" height="${hh.toFixed(2)}" href="${img.src}" xlink:href="${img.src}"/>`;y+=hh+3}
  const ti=mpIncape(cap(sp.titlu||e.name),ft,ft==="greatvibes"?17:14,6,88,2);ti.L.forEach(l=>{y+=ti.s*lh*.92;h+=mpT(l,cx,y,ti.s,ft,C.acc,"middle")});y+=ti.s*.28;
  if(sp.subtitlu){const s=mpIncape(sp.subtitlu,"text",5.2,3.2,86,2);s.L.forEach(l=>{y+=s.s*1.25;h+=mpT(l,cx,y,s.s,"text",C.text,"middle")})}
  if(sp.data){const s=mpIncape(sp.data,"text",4.4,3,86,1);y+=s.s*1.45;h+=mpT(s.L[0]||"",cx,y,s.s,"text",C.text,"middle")}
  y+=4;h+=mpCurat(sp.ilustratie_svg,112,y,91,Math.max(20,122-y));
  h+=mpT("meniu",203,139,8,"anton",mpPe(C.banda),"end");
  /* pagina 1, stânga: spatele */
  const ci=mpIncape(cap(sp.citat||"Mai multe povești remarcabile au început de la „un pahar” decât de la „mâncând o salată”"),ft,ft==="greatvibes"?13:10.5,6,86,4);let yb=13;ci.L.forEach(l=>{yb+=ci.s*lh;h+=mpT(l,10,yb,ci.s,ft,C.acc)});
  const pq=mpPe(C.banda);
  h+=`<rect x="10" y="82" width="36" height="36" rx="3" fill="#FFFFFF" stroke="${C.sig}" stroke-width="0.7"/>`;
  if(qr)h+=`<g transform="translate(11 83) scale(${34/600})">${qr.replace(/^<svg[^>]*>|<\/svg>$/g,"").replace(/font-family="[^"]*"/g,`font-family="${MP_FONT.text[0]}"`).replace(/ (font-weight|letter-spacing)="[^"]*"/g,"")}</g>`;
  h+=mpT("SCANEAZĂ",51,94,7.4,"anton",C.acc)+mpT("MENIUL SERII",51,103,7.4,"anton",C.acc)+mpT("cocktailurile serii & ofertă",51,110,4.1,"text",C.text)+mpT("pentru evenimentul tău",51,115,4.1,"text",C.text);
  h+=mpT("0743 785 655  ·  cocktailphilosophy.ro",10,138,5,"text",pq);
  const p1=pag(h);
  /* pagina 2: interiorul */
  const L=mpLista(e,sp),g=k=>L.filter(x=>x.cat===k);let cls=g("cls"),sig=g("sig"),zero=g("zero");
  h=mpCurat(sp.ornament_svg,-1,-1,30,30);
  const bloc=(I,x,y0,y1,w)=>{if(!I.length)return "";let k=1,M;for(;;){M=I.map(it=>({n:mpRupe(it.n.toLocaleUpperCase("ro-RO"),"anton",6.1*k,w),i:mpRupe(it.i,"text",4.1*k,w)}));const H=M.reduce((s,m)=>s+m.n.length*6.6*k+m.i.length*4.6*k+2*k,0);if(H<=y1-y0||k<=.5){y0+=Math.max(0,(y1-y0-H)/2);break}k-=.03}
    let o="",yy=y0;M.forEach(m=>{m.n.forEach(l=>{yy+=6.6*k;o+=mpT(l,x,yy,6.1*k,"anton",C.acc,"end")});m.i.forEach(l=>{yy+=4.6*k;o+=mpT(l,x,yy,4.1*k,"text",C.text,"end")});yy+=2*k});return o};
  const fila=(x,y0,y1,w,c,t)=>{const s=Math.min(8.2,(Math.min(148,y1)-Math.max(0,y0)-9)/Math.max(1,mpW(t,"anton",1)));return `<rect x="${x}" y="${y0}" width="${w}" height="${y1-y0}" fill="${c}"/><g transform="translate(${x+(w>16?w-3:w)/2+s*.36} ${(Math.max(0,y0)+Math.min(148,y1))/2}) rotate(-90)">${mpT(t,0,0,s,"anton",mpPe(c),"middle")}</g>`};
  const nota=sp.nota||"Alte opțiuni și shot-uri? Vă așteptăm la bar!";
  let fs=["CLASSICS",C.banda];if(!cls.length){cls=sig;sig=[];fs=["SIGNATURE",C.sig]}
  h+=fila(90,-3,151,13,fs[1],fs[0])+bloc(cls,86,5,134,cls.length>8?68:74);
  {const s=mpIncape("*"+nota,"text",4,2.8,76,1);h+=mpT(s.L[0]||"",86,142,s.s,"text",C.text,"end")}
  const tot=sig.length+zero.length,ym=!zero.length?151:!sig.length?-3:Math.min(108,Math.max(40,148*sig.length/tot));
  if(sig.length)h+=fila(193,-3,ym,20,C.sig,"SIGNATURE")+bloc(sig,189,5,Math.min(144,ym-3),80);
  if(zero.length)h+=fila(193,ym,151,20,C.zero,"ZERO-PROOF SIGNATURE")+bloc(zero,189,Math.max(5,ym+3),144,80);
  if(sig.length&&zero.length)h+=`<rect x="107" y="${ym-.15}" width="86" height="0.3" fill="${C.sig}"/>`;
  return [p1,pag(h)];
}
const mpVB=(s,bleed)=>s.replace('viewBox="VB"',bleed?'viewBox="-3 -3 216 154"':'viewBox="0 0 210 148"').replace("<svg ",'<svg xmlns:xlink="http://www.w3.org/1999/xlink" ');
/* PDF: vectorial, cu fonturile incluse. Tipar = cu 3 mm în plus pe margini (bleed); client = exact A5 */
async function mpPDF(e,tip){
  const k=mpCod(e),sp=mpSpec(k);if(!sp)return;const [F0,pm]=await Promise.all([mpFonturi(),window.__pdf.load()]);
  const b64=b=>{let s="";const u=new Uint8Array(b);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
  const fonts={},vfs={};Object.entries(MP_FONT).forEach(([n,[fam,f]])=>{vfs[f]=b64(F0[n]);fonts[fam]={normal:f,bold:f,italics:f,bolditalics:f}});
  const q=await mpQR(e);if(!q)throw new Error("fără QR");const P=mpPagini(e,sp,(MP.docs[k]||{}).img,q),bl=tip==="tipar",W=(bl?216:210)*72/25.4,H=(bl?154:148)*72/25.4;
  const doc={pageSize:{width:W,height:H},pageMargins:0,info:{title:"Meniu "+(sp.titlu||e.name),author:"Cocktail Philosophy"},defaultStyle:{font:MP_FONT.text[0]},content:P.map((s,i)=>({svg:mpVB(s,bl),width:W,height:H,absolutePosition:{x:0,y:0},...(i?{pageBreak:"before"}:{})}))};
  const blob=await new Promise((res,rej)=>{try{pm.createPdf(doc,null,fonts,vfs).getBlob(res)}catch(x){rej(x)}});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`Meniu ${String(sp.titlu||e.name).normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^A-Za-z0-9 _-]+/g," ").replace(/\s+/g," ").trim()}${bl?" - tipar":""}.pdf`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
const MPQ={};
async function mpQR(e){const c=window.__qr.code(e,D);if(MPQ[c])return MPQ[c];try{return MPQ[c]=await window.__qr.svg(c)}catch(x){return ""}}

/* ---------- cardul din fișă ---------- */
function mpHTML(e){
  const k=mpCod(e);if(!k)return "";mpSub(k);const adm=evAdm(),d=MP.docs[k],sp=mpSpec(k),st=mpSt(k);
  if(!sp&&!adm)return "";
  let h=`<section class="sp-card mp" data-mp="${esc(k)}"><h3>Meniul personalizat</h3>`;
  if(sp){
    if(MP.gata.f){const c=window.__qr.code(e,D);if(!MPQ[c]&&!MP.gata[c]){MP.gata[c]=1;mpQR(e).then(()=>rerender())}
      const P=mpPagini(e,sp,d.img,MPQ[c]);h+=`<div class="mp-pg">${P.map((s,i)=>`<figure>${mpVB(s)}<figcaption>${i?"Interiorul":"Spatele și coperta"}</figcaption></figure>`).join("")}</div>`}
    else{h+=`<p class="ev-file">Se încarcă meniul…</p>`;mpFonturi().then(()=>{MP.gata.f=true;rerender()}).catch(()=>{})}
    const R1=mpLista(e,sp).filter(x=>x.org&&norm(x.org)!==norm(x.n)),X=mpLista(e,sp).filter(x=>x.extra);
    if(R1.length)h+=`<p class="ev-file"><b>Nume schimbate pe meniu:</b> ${R1.map(x=>`${esc(x.n)} = ${esc(x.org)}`).join(", ")}</p>`;
    if(X.length)h+=`<p class="ev-file"><b>În plus față de meniul serii:</b> ${X.map(x=>esc(x.n)).join(", ")}${adm?". Verifică să aibă rețetă în Rețetar și marfa în fișă.":""}</p>`;
    if(adm&&sp.explicatie)h+=`<p class="ev-file">${esc(sp.explicatie)}</p>`;
    h+=`<p class="mp-b">${adm?`<button type="button" class="btn primary" data-mpb="tipar">PDF pentru tipar</button>`:""}<button type="button" class="btn" data-mpb="client">${adm?"PDF pentru client":"Descarcă PDF"}</button>${adm?`<button type="button" class="btn" data-mpb="ed">${st.ed?"Închide textele":"Schimbă textele"}</button>${d.vers&&d.vers.length?`<button type="button" class="btn" data-mpb="inapoi">Varianta dinainte</button>`:""}`:""}</p>`;
    if(adm&&st.ed)h+=`<div class="mp-ed">${[["titlu","Titlul",40],["subtitlu","Sub titlu",60],["data","Data și locul",60],["citat","Fraza de pe spate",110],["nota","Nota de jos",80]].map(([f,t,n])=>`<label>${t}<input class="mp-in" data-mpf="${f}" maxlength="${n}" value="${esc(sp[f]||"")}"></label>`).join("")}<button type="button" class="btn primary" data-mpb="salv">Salvează textele</button></div>`;
  }
  if(adm){const lucru=!!st.cere;
    h+=sp?`<p class="sp-g">Schimbă cu Claude</p>`:`<p class="ev-file">Încarcă ce ai despre tema evenimentului (invitația, logo-ul, o poză, un PDF) și spune ce vrei. Claude face meniul pe modelul pliantului tău, cu cocktailurile din meniul serii (${mpCock(e).length}).</p>`;
    h+=`<label class="btn mp-up">📎 Adaugă poze sau PDF<input type="file" data-mpfis="1" accept="image/*,application/pdf,.pdf" multiple hidden${lucru?" disabled":""}></label>`;
    if(st.fis.length)h+=`<p class="mp-f">${st.fis.map((f,i)=>`<span class="ev-chip">${esc(f.nume)} <button type="button" class="sp-x" data-mpx="${i}" aria-label="Scoate ${esc(f.nume)}">×</button></span>`).join(" ")}</p>`;
    h+=`<textarea class="mp-in mp-txt" data-mptxt="1" rows="3" maxlength="3000" aria-label="Indicații pentru meniu" placeholder="${sp?"ex. fundalul mai deschis și titlul mai mare":"ex. nuntă cu tema mării, culori albastru și auriu, pe copertă Ana și Dan"}"${lucru?" disabled":""}>${esc(st.txt)}</textarea>
      <p class="mp-b"><button type="button" class="btn primary" data-mpb="${sp?"schimba":"fa"}"${lucru?" disabled":""}>${lucru?"Claude lucrează… (1–3 minute)":sp?"Schimbă meniul":"Fă meniul cu Claude"}</button>${sp&&!lucru?`<button type="button" class="btn" data-mpb="fa">Ia-o de la zero</button>`:""}</p>`;
    if(lucru)h+=`<p class="ev-file">Poți pleca de pe pagină; meniul apare aici când e gata.</p>`;
    if(st.msg)h+=`<p class="ev-alert">${esc(st.msg)}</p>`}
  return h+`</section>`;
}
/* poza: mică pentru Claude (1600 px), plus o copie care se poate pune pe copertă (logo, cu transparență) */
function mpPoza(f){return new Promise((res,rej)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{
    const mic=(max,t,q)=>{const k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(i.naturalWidth*k));c.height=Math.max(1,Math.round(i.naturalHeight*k));const x=c.getContext("2d");if(t==="image/jpeg"){x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height)}x.drawImage(i,0,0,c.width,c.height);return {src:c.toDataURL(t,q),w:c.width,h:c.height}};
    const a=mic(1600,"image/jpeg",.86);let cop=mic(900,"image/png");if(cop.src.length>380000)cop=mic(500,"image/png");if(cop.src.length>380000)cop=mic(900,"image/jpeg",.84);
    URL.revokeObjectURL(u);res({nume:f.name||"poză",tip:"image/jpeg",data:a.src.split(",")[1],cop})};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error("Nu pot deschide "+(f.name||"poza")+". Încearcă JPG, PNG sau PDF."))};i.src=u})}
async function mpFisiere(k,L){const st=mpSt(k);st.msg="";
  for(const f of L){try{if(st.fis.length>=5){st.msg="Cel mult 5 fișiere.";break}
      if(f.type==="application/pdf"||/\.pdf$/i.test(f.name)){if(f.size>6e6)throw new Error(`${f.name} e prea mare (cel mult 6 MB). Trimite o captură de ecran cu paginile importante.`);
        const s=await new Promise((r,j)=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.onerror=j;fr.readAsDataURL(f)});st.fis.push({nume:f.name,tip:"application/pdf",data:s.split(",")[1]})}
      else st.fis.push(await mpPoza(f))}catch(x){st.msg=x.message||"Nu am putut citi fișierul."}}
  rerender()}
async function mpCere(e,schimba){
  const k=mpCod(e),st=mpSt(k),sp=mpSpec(k),c=window.__cer?window.__cer.pentru(e):null;
  if(schimba&&!st.txt.trim()&&!st.fis.length){st.msg="Scrie ce vrei schimbat sau adaugă un fișier.";rerender();return}
  if(!schimba&&!st.txt.trim()&&!st.fis.length){st.msg="Adaugă o poză, un PDF sau scrie câteva cuvinte despre temă.";rerender();return}
  if(st.fis.reduce((s,f)=>s+f.data.length,0)>9e6){st.msg="Fișierele sunt prea mari împreună. Scoate unul.";rerender();return}
  st.msg="";st.cere=Date.now().toString(36)+Math.random().toString(36).slice(2,6);const id=st.cere;rerender();
  try{
    const poze=st.fis.filter(f=>f.cop);
    // imaginea de pe copertă: se păstrează toate copiile până alege Claude una (vezi mpImagine)
    st.cop=poze.map(f=>f.cop);
    const tok=await firebase.auth().currentUser.getIdToken();
    const r=await fetch(`https://europe-west1-${mpF().cfg.projectId}.cloudfunctions.net/meniuPersonalizat`,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tok},
      body:JSON.stringify({data:{base:mpF().base,cod:k,cere:id,indicatii:st.txt,anterior:schimba&&sp?JSON.stringify(sp):"",fisiere:st.fis.map(({tip,data})=>({tip,data})),
        eveniment:[`Numele din fișă: ${e.name}`,e.date?`Data: ${dLong(e.date)} ${e.date.getFullYear()}`:"",e.time?`Ora: ${e.time}`:"",e.persons?`Persoane: ${e.persons}`:""].filter(Boolean).join("\n"),
        cereriClient:c?[c.obs,...c.det].filter(Boolean).join("\n"):"",
        cocktailuri:mpCock(e).map(x=>({id:x.id,nume:x.name,ingrediente:mpIng(x),categorie:x.zero?"fără alcool":x.sec==="cls"?"classics":"signature"}))}})});
    const j=await r.json().catch(()=>null);
    if(!r.ok||!j)throw new Error(r.status===404?"LIPSA":j&&j.error&&j.error.message||"Nu a mers. Încearcă din nou.");
    const x=j.result||{};if(!x.ok)throw new Error(x.err||"Nu a mers. Încearcă din nou.");
    if(st.cere===id)await mpGata(k);
  }catch(x){const t=String(x&&x.message||x);
    if(/Failed to fetch|NetworkError|Load failed|LIPSA/i.test(t)){
      if(st.cere===id&&navigator.onLine!==false&&t!=="LIPSA"&&Date.now()-parseInt(id.slice(0,8),36)>15000){return}   // legătura s-a rupt, dar serverul lucrează: răspunsul vine prin baza de date
      st.msg=navigator.onLine===false?"Nu ai internet.":"Serverul pentru Claude nu e pornit încă. Pe Mac: dublu-clic pe Porneste-functiile.command și pui cheia Claude."}
    else st.msg=t;if(st.cere===id)st.cere=""}
  rerender()}
/* gata, pe oricare drum: răspunsul serverului sau baza de date */
async function mpGata(k){const st=mpSt(k);if(!st.cere)return;st.cere="";st.txt="";st.fis=[];st.msg="";toast("Meniul personalizat e gata.");try{await mpImagine(k,st)}catch(e){console.warn(e)}}
/* pune lângă meniu imaginea aleasă de Claude (logo-ul clientului) */
async function mpImagine(k,st){const d=(await mpRef(k).get()).data()||{};let sp=null;try{sp=JSON.parse(d.json)}catch(e){}
  const im=sp&&sp.imagine>0&&(st.cop||[])[sp.imagine-1];if(im)await mpRef(k).set({img:im},{merge:true})}
$("#evView").addEventListener("change",ev=>{const t=ev.target,b=t.closest(".mp");if(!b)return;if(t.dataset.mpfis){const L=[...t.files];t.value="";if(L.length)mpFisiere(b.dataset.mp,L)}});
$("#evView").addEventListener("input",ev=>{const t=ev.target,b=t.closest(".mp");if(b&&t.dataset.mptxt)mpSt(b.dataset.mp).txt=t.value});
$("#evView").addEventListener("click",async ev=>{const s=ev.target.closest(".mp");if(!s)return;const k=s.dataset.mp,st=mpSt(k),e=D&&D.events.find(x=>x.id===route);if(!e)return;
  const x=ev.target.closest("[data-mpx]");if(x){st.fis.splice(+x.dataset.mpx,1);rerender();return}
  const b=ev.target.closest("[data-mpb]");if(!b||b.disabled)return;const a=b.dataset.mpb;
  if(a==="fa"||a==="schimba"){mpCere(e,a==="schimba");return}
  if(a==="ed"){st.ed=!st.ed;rerender();return}
  if(a==="tipar"||a==="client"){const l=b.textContent;b.disabled=true;b.textContent="Se pregătește PDF-ul…";try{await mpPDF(e,a)}catch(er){console.warn(er);toast("PDF-ul nu a ieșit (meniul nu pleacă fără codul QR). Verifică internetul și încearcă din nou.")}b.disabled=false;b.textContent=l;return}
  try{
    if(a==="salv"){const sp=mpSpec(k);s.querySelectorAll("[data-mpf]").forEach(i=>sp[i.dataset.mpf]=i.value.trim());st.ed=false;await mpRef(k).set({json:JSON.stringify(sp),at:new Date().toISOString()},{merge:true});toast("Textele meniului sunt salvate.")}
    if(a==="inapoi"){const d=MP.docs[k],v=d.vers[0];await mpRef(k).set({json:v.json,at:new Date().toISOString(),vers:[...d.vers.slice(1),{json:d.json,at:d.at||""}]},{merge:true});toast("Am pus varianta dinainte.")}
  }catch(er){toast("Nu s-a salvat. Verifică internetul.")}
  rerender()});
