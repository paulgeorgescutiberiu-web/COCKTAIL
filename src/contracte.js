
/* ---------- Contracte (doar administrator) ---------- */
(function(){
const V=$("#v-contracte"),PV=$("#v-postare"),F=window.CPFS;
if(!V||!F)return;
const MONTHS=["ianuarie","februarie","martie","aprilie","mai","iunie","iulie","august","septembrie","octombrie","noiembrie","decembrie"];
const JUD={AB:"ALBA",AR:"ARAD",AG:"ARGEȘ",BC:"BACĂU",BH:"BIHOR",BN:"BISTRIȚA-NĂSĂUD",BT:"BOTOȘANI",BV:"BRAȘOV",BR:"BRĂILA",B:"BUCUREȘTI",BZ:"BUZĂU",CS:"CARAȘ-SEVERIN",CL:"CĂLĂRAȘI",CJ:"CLUJ",CT:"CONSTANȚA",CV:"COVASNA",DB:"DÂMBOVIȚA",DJ:"DOLJ",GL:"GALAȚI",GR:"GIURGIU",GJ:"GORJ",HR:"HARGHITA",HD:"HUNEDOARA",IL:"IALOMIȚA",IS:"IAȘI",IF:"ILFOV",MM:"MARAMUREȘ",MH:"MEHEDINȚI",MS:"MUREȘ",NT:"NEAMȚ",OT:"OLT",PH:"PRAHOVA",SM:"SATU MARE",SJ:"SĂLAJ",SB:"SIBIU",SV:"SUCEAVA",TR:"TELEORMAN",TM:"TIMIȘ",TL:"TULCEA",VS:"VASLUI",VL:"VÂLCEA",VN:"VRANCEA"};
const FIRMA_DEF={nume:"S.C. BAR PHILOSOPHY S.R.L",scurt:"SC Bar Philosophy SRL",sediu:"CISNĂDIE, str. DANIEL RENARD, nr. 2, județul SIBIU",orc:"SIBIU",reg:"J2015000379326",cui:"RO34409957",iban:"RO62REVO0000356839517265",banca:"REVOLUT BANK",repr:"GEORGESCU PAUL TIBERIU",functie:"ADMINISTRATOR",gClient:"924422421135-vt8hpctl4v8fh9tqbc5mp8g8jch5jeln.apps.googleusercontent.com",gCal:"cocktailphilosophy@gmail.com"};
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const bigDate=v=>{const m=String(v||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?`${+m[3]} ${MONTHS[+m[2]-1].toUpperCase()} ${m[1]}`:""};
const shortDate=v=>{const m=String(v||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?`${m[3]}.${m[2]}.${m[1]}`:""};
const up=s=>String(s||"").trim().toLocaleUpperCase("ro-RO");
function cnpOk(c){c=String(c||"").replace(/\D/g,"");if(c.length!==13||!/[1-9]/.test(c[0]))return false;const w="279146358279";let s=0;for(let i=0;i<12;i++)s+=+c[i]*+w[i];let k=s%11;if(k===10)k=1;return k===+c[12]}
const BLANK=()=>({id:null,nume:"",strada:"",nr:"",bl:"",sc:"",et:"",ap:"",localitate:"",judet:"",serie:"",nrCI:"",cnp:"",tel:"",
  dataContract:today(),obiect:"COCKTAIL CATERING",dataEv:"",locatie:"",invitati:"",pret:"",moneda:"EURO",unitate:"/ PERSOANĂ",tva:"fără TVA",
  ore:"10",semn:"Da",c1:true,c2:true,c3:true,c4:true,c5:false,c6:false,c7:true,c8:true,c9:false,menuFix:[],gdpr:true,supl:"",infl:"10",transport:"se achită separat",vase:"beneficiar",avans:"",monedaAvans:"RON",dataRest:"",plata:"în numerar",avansPlatit:false,restPlatit:false,oraEv:"",driveId:"",calId:"",sursa:"",recDe:"",recTel:"",ocr:{}});
let sig=null,list=[],sub=null,mode="list",f=null,cur=null,rentMsg="",noteDel=null,firma=null,q="",confirmDel=null,ocrMsg="",ocrBusy=false,errs=[];

function subscribe(){
  if(sub)return;
  sub=F.fs.collection(`${F.base}/contracte`).onSnapshot(s=>{list=s.docs.map(d=>({...d.data(),id:d.id}));if(ctAstept&&list.some(c=>c.id===ctAstept))window.__ctShow(ctAstept);else if(mode==="list")render()},
    e=>{V.innerHTML=`<p class="notice">Contractele nu se pot încărca. ${e&&e.code==="permission-denied"?"Verifică regulile din Firebase (contracte).":"Verifică internetul."}</p>`});
  F.fs.doc(`${F.base}/privat/semnatura`).get().then(d=>{sig=d.exists&&d.data().img||null;if(mode!=="list")render()}).catch(()=>{});
  F.fs.doc(`${F.base}/privat/firma`).get().then(d=>{firma=d.exists?{...FIRMA_DEF,...d.data()}:{...FIRMA_DEF};
    /* sediul, nr. de la Registrul Comerțului și CUI-ul vechi, dacă au rămas salvate la Datele firmei, se citesc ca cele noi (dec. 2026) */
    if(/slimnic/i.test(firma.sediu||""))firma.sediu=FIRMA_DEF.sediu;
    if(/J32\/379/i.test(firma.reg||""))firma.reg=FIRMA_DEF.reg;
    if(String(firma.cui||"").trim()==="34409957")firma.cui=FIRMA_DEF.cui;if(PV&&!PV.hidden)socRender()}).catch(()=>{firma={...FIRMA_DEF}});
}

/* ---------- Citirea buletinului, pe dispozitiv ---------- */
const OCR={js:"https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js",worker:"https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js",
  core:"https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0",lang:"https://cdn.jsdelivr.net/npm/@tesseract.js-data/ron@1.0.0/4.0.0_best_int"};
let tP=null;
function loadScript(src,glob){return new Promise((res,rej)=>{if(window[glob])return res(window[glob]);const s=document.createElement("script");s.src=src;s.onload=()=>window[glob]?res(window[glob]):rej(new Error("load"));s.onerror=()=>rej(new Error("load"));document.head.appendChild(s)})}
function getWorker(){
  if(!tP)tP=(async()=>{const T=await loadScript(OCR.js,"Tesseract");return T.createWorker("ron",1,{workerPath:OCR.worker,corePath:OCR.core,langPath:OCR.lang,gzip:true})})().catch(e=>{tP=null;throw e});
  return tP;
}
function fileToCanvas(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{
  const W=Math.min(2000,Math.max(1400,im.width)),s=W/im.width,c=document.createElement("canvas");c.width=W;c.height=Math.round(im.height*s);
  const x=c.getContext("2d");x.filter="grayscale(1) contrast(1.4)";x.drawImage(im,0,0,c.width,c.height);res(c)};im.src=fr.result};fr.readAsDataURL(file)})}
/* PDF (scanat sau digital): fiecare pagină devine o imagine; textul digital, dacă există, se ia direct */
const PDFJS={js:"https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",worker:"https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"};
const isPDF=f=>f&&(f.type==="application/pdf"||/\.pdf$/i.test(f.name||""));
async function pdfToPages(file,max=3){
  const L=await loadScript(PDFJS.js,"pdfjsLib");L.GlobalWorkerOptions.workerSrc=PDFJS.worker;
  const doc=await L.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise,out=[];
  for(let i=1;i<=Math.min(doc.numPages,max);i++){
    const pg=await doc.getPage(i),v0=pg.getViewport({scale:1}),s=Math.min(4,Math.max(1400,Math.min(2000,v0.width*2.5))/v0.width),v=pg.getViewport({scale:s});
    const c=document.createElement("canvas");c.width=Math.round(v.width);c.height=Math.round(v.height);const x=c.getContext("2d");
    x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v}).promise;
    const g=document.createElement("canvas");g.width=c.width;g.height=c.height;const gx=g.getContext("2d");gx.filter="grayscale(1) contrast(1.4)";gx.drawImage(c,0,0);
    let text="";try{const tc=await pg.getTextContent();let y=null;tc.items.forEach(it=>{const yy=it.transform&&it.transform[5];text+=(y!==null&&Math.abs(yy-y)>2?"\n":(text?" ":""))+it.str;y=yy})}catch(e){}
    out.push({c:g,text:text.trim()});
  }
  return out;
}
function crop(c,y0){const o=document.createElement("canvas");o.width=c.width;o.height=Math.round(c.height*(1-y0));o.getContext("2d").drawImage(c,0,c.height*y0,c.width,o.height,0,0,o.width,o.height);return o}
const fixMRZ=s=>String(s||"").toUpperCase().replace(/[«‹(\[{]/g,"<").replace(/\s+/g,"");
function parseMRZ(txt){
  const L=txt.split(/\n/).map(fixMRZ).filter(l=>l.length>=25&&/<{2,}|^ID|ROU/.test(l));
  const out={};
  const nameL=L.find(l=>/^[IT1L][DO0]ROU/.test(l)&&/<<[A-Z]/.test(l))||L.find(l=>/^[A-Z]+<<[A-Z]/.test(l));
  if(nameL){const nm=nameL.replace(/^[IT1L][DO0]ROU/,"").replace(/<+$/,"").replace(/0/g,"O").replace(/1/g,"I").replace(/5/g,"S").replace(/8/g,"B").replace(/[^A-Z<]/g,"");const [sur,giv]=nm.split("<<");
    if(sur&&giv)out.nume=`${sur.replace(/</g," ")} ${giv.replace(/</g," ")}`.replace(/\s+/g," ").trim()}
  /* buletin vechi (2 rânduri × 36): SERIE+NR, cifră, ROU, data nașterii, cifră, sex, expirare, cifră, prima cifră CNP + ultimele 6 */
  const td2=L.find(l=>/^[A-Z]{2}\d{6}/.test(l)&&/ROU\d{6}/.test(l));
  if(td2){out.serie=td2.slice(0,2);out.nrCI=td2.slice(2,8);
    const m=td2.match(/ROU(\d{6})\d([MF])\d{6}\d(\d)(\d{6})/);if(m){const c=m[3]+m[1]+m[4];if(cnpOk(c))out.cnp=c}}
  /* carte electronică (3 rânduri × 30) */
  const td1=L.find(l=>/^I[DO]ROU[A-Z]{2}\d{6,7}/.test(l));
  if(td1){const m=td1.match(/^I[DO]ROU([A-Z]{2})(\d{6,7})/);out.serie=m[1];out.nrCI=m[2];const cn=td1.match(/[1-9]\d{12}/);if(cn&&cnpOk(cn[0]))out.cnp=cn[0]}
  return out;
}
function parseVisual(txt){
  const out={},T=txt.replace(/\r/g,""),U=T.toUpperCase();
  const cn=(U.match(/[1-9]\d{12}/g)||[]).find(cnpOk);if(cn)out.cnp=cn;
  const sn=U.match(/SERIA\s*([A-Z]{2})\s*N[RTI]?\.?\s*(\d{6,7})/);if(sn){out.serie=sn[1];out.nrCI=sn[2]}
  const lines=T.split("\n").map(s=>s.trim()).filter(Boolean),lab=re=>lines.findIndex(l=>re.test(l));
  const iN=lab(/^(nume|nom)\b|last\s*name/i),iP=lab(/prenume|pr[eé]nom|first\s*name/i);
  const val=i=>i>=0&&lines[i+1]&&/^[A-ZĂÂÎȘȚŞŢ\- ]{2,}$/.test(lines[i+1].toUpperCase())?up(lines[i+1]):"";
  if(val(iN)&&val(iP))out.nume=`${val(iN)} ${val(iP)}`;
  const iD=lab(/domiciliu|adresse|address/i);
  if(iD>=0){const a=lines.slice(iD+1,iD+3).join(" ");
    const loc=a.match(/(?:mun\.?|or\.?|ora[sș]\.?|com\.?|sat)\s*([A-Za-zĂÂÎȘȚăâîșțşţ\- ]+?)\s*\(?\s*\(([A-Z]{1,2})\)/i)||a.match(/([A-Za-zĂÂÎȘȚăâîșțşţ\- ]+?)\s*\(([A-Z]{1,2})\)/);
    if(loc){out.localitate=up(loc[1]);out.judet=JUD[loc[2].toUpperCase()]||up(loc[2])}
    const st=a.match(/((?:str|bd|b-dul|bdul|calea|aleea|sos|șos|piața|p-ța|intr)\.?\s*[^,]*?)\s+nr\.?\s*([0-9A-Za-z]+)/i);
    if(st){out.strada=st[1].replace(/\s+/g," ").trim();out.nr=st[2]}
    const g=(re)=>{const m=a.match(re);return m?m[1]:""};
    out.bl=g(/\bbl\.?\s*([0-9A-Za-z]+)/i);out.sc=g(/\bsc\.?\s*([0-9A-Za-z]+)/i);out.et=g(/\bet\.?\s*([0-9]+)/i);out.ap=g(/\bap\.?\s*([0-9]+)/i);
    Object.keys(out).forEach(k=>{if(out[k]==="")delete out[k]});
  }
  return out;
}
async function ocrPage(w,c){
  await w.setParameters({tessedit_char_whitelist:"",tessedit_pageseg_mode:"3"});
  const full=(await w.recognize(c)).data.text;
  await w.setParameters({tessedit_char_whitelist:"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",tessedit_pageseg_mode:"6"});
  const mrz=(await w.recognize(crop(c,0.62))).data.text;
  await w.setParameters({tessedit_char_whitelist:"",tessedit_pageseg_mode:"3"});
  return {full,mrz};
}
/* textul tipărit are prioritate; zona MRZ completează ce lipsește */
const idFields=(full,mrz)=>({...Object.fromEntries(Object.entries(parseMRZ(mrz+"\n"+full)).filter(([k,v])=>v)),...parseVisual(full)});
async function readID(file){
  const pdf=isPDF(file);
  ocrBusy=true;ocrMsg=pdf?"Se deschide PDF-ul…":"Se pregătește cititorul (prima dată durează mai mult)…";grab();render();
  try{
    let r={};
    if(pdf){
      const pages=await pdfToPages(file);
      if(!pages.length)throw new Error("pdf gol");
      /* PDF digital: textul se citește direct, fără OCR */
      pages.forEach(p=>{if(p.text){const x=idFields(p.text,p.text);Object.keys(x).forEach(k=>{if(!r[k])r[k]=x[k]})}});
      if(!r.cnp||!r.nume){
        ocrMsg="Se pregătește cititorul (prima dată durează mai mult)…";render();const w=await getWorker();
        for(let i=0;i<pages.length;i++){
          ocrMsg=`Se citește buletinul din PDF${pages.length>1?` (pagina ${i+1} din ${pages.length})`:""}…`;render();
          const o=await ocrPage(w,pages[i].c),x=idFields(o.full,o.mrz);Object.keys(x).forEach(k=>{if(!r[k])r[k]=x[k]});
          if(r.cnp&&r.nume&&r.strada)break;
        }
      }
    }else{
      const [c,w]=await Promise.all([fileToCanvas(file),getWorker()]);
      ocrMsg="Se citește buletinul…";render();
      const o=await ocrPage(w,c);r=idFields(o.full,o.mrz);
    }
    const keys=Object.keys(r);f.ocr={};
    keys.forEach(k=>{f[k]=r[k];f.ocr[k]=true});
    ocrMsg=keys.length?`Am citit ${keys.length} câmpuri (marcate cu galben). Verifică-le cu buletinul în mână și completează ce lipsește.${r.strada?"":" Adresa nu apare pe buletinele noi: scrie-o din certificatul de domiciliu."}`:(pdf?"Nu am reușit să citesc buletinul din PDF. Scanează-l drept, clar, cu tot buletinul în pagină, sau completează manual.":"Nu am reușit să citesc buletinul. Fă o poză dreaptă, bine luminată, cu tot buletinul în cadru, sau completează manual.");
  }catch(e){console.warn(e);ocrMsg=pdf?"PDF-ul nu s-a putut deschide (poate e protejat cu parolă) sau cititorul nu s-a încărcat. Verifică internetul sau completează manual.":"Cititorul nu s-a putut încărca. Verifică internetul sau completează manual."}
  ocrBusy=false;render();
}

/* ---------- Formular ---------- */
const REQ={nume:"Numele clientului",strada:"Strada",nr:"Numărul",localitate:"Localitatea",judet:"Județul",serie:"Seria buletinului",nrCI:"Numărul buletinului",cnp:"CNP",tel:"Telefonul",
  dataContract:"Data contractului",dataEv:"Data evenimentului",locatie:"Locația",pret:"Prețul",avans:"Avansul",dataRest:"Data plății diferenței"};
function check(x){
  const e=Object.entries(REQ).filter(([k])=>!String(x[k]||"").trim()&&!(k==="cnp"&&!on(x.c8))).map(([k,l])=>({k,m:`Lipsește: ${l}`}));
  if(x.cnp&&!cnpOk(x.cnp))e.push({k:"cnp",m:"CNP-ul nu e valid (cifra de control nu se potrivește). Verifică-l."});
  if(x.serie&&!/^[A-Za-z]{2}$/.test(x.serie.trim()))e.push({k:"serie",m:"Seria buletinului are 2 litere (de ex. SB)."});
  if(x.nrCI&&!/^\d{6,7}$/.test(x.nrCI.trim()))e.push({k:"nrCI",m:"Numărul buletinului are 6 cifre (7 la cartea electronică)."});
  if(x.tel&&String(x.tel).replace(/\D/g,"").length<9)e.push({k:"tel",m:"Telefonul pare incomplet."});
  if(x.dataEv&&x.dataRest&&x.dataRest<x.dataContract)e.push({k:"dataRest",m:"Data plății diferenței e înaintea datei contractului."});
  return e;
}
const inp=(k,label,o={})=>`<label class="${o.cls||""}${f.ocr&&f.ocr[k]?" ct-ocr":""}${errs.some(e=>e.k===k)?" ct-bad":""}">${label}${REQ[k]?" *":""}
  <input data-f="${k}" value="${esc(f[k]??"")}"${o.type?` type="${o.type}"`:""}${o.im?` inputmode="${o.im}"`:""}${o.ph?` placeholder="${esc(o.ph)}"`:""}${o.ac?` autocomplete="${o.ac}"`:" autocomplete=\"off\""}></label>`;
const sel=(k,label,opts)=>`<label>${label}<select data-f="${k}">${opts.map(v=>`<option${f[k]===v?" selected":""}>${esc(v)}</option>`).join("")}</select></label>`;
function viewForm(){
  if(f&&!String(f.tva||"").trim())f.tva=TVA_NU;
  if(f&&!f.pachetTip){f.pachetTip=pachetTip(f);if(f.pachetTip===PACH_BAR&&!f.barmani)f.barmani="2";f.pretAuto=f.id?false:undefined}
  let h=`<div class="st-top"><div><p class="ev-sub">${f.id?"Editează contractul":"Contract nou"}</p><p class="ev-file">Câmpurile cu * sunt obligatorii. Ce lipsește îți arăt înainte de PDF.</p></div>
    <div class="st-acts"><button class="btn" data-c="back">Renunță</button></div></div>
    <div class="st-ai"><button class="btn primary" data-c="foto"${ocrBusy?" disabled":""}>Citește buletinul din poză sau PDF</button><input type="file" id="ctFoto" accept="image/*,application/pdf,.pdf" hidden>
    <p class="ev-file">Poza rămâne pe telefon: textul se citește direct aici, nu se trimite nicăieri și nu se salvează.</p>${ocrMsg?`<p class="${ocrBusy?"ev-sub":"ev-alert ct-msg"}">${esc(ocrMsg)}</p>`:""}</div>
    <h2 class="ev-h2">Beneficiar</h2><div class="st-meta">
    ${inp("nume","Nume și prenume",{ph:"BRANGA VLAD ALEXANDRU"})}${inp("tel","Telefon",{type:"tel",im:"tel"})}
    ${inp("serie","Seria CI",{ph:"SB"})}${inp("nrCI","Nr. CI",{im:"numeric"})}${inp("cnp","CNP",{im:"numeric"})}</div>
    <div class="st-meta">${inp("strada","Strada",{ph:"str. Ana Ipătescu"})}${inp("nr","Nr.")}${inp("bl","Bl.")}${inp("sc","Sc.")}${inp("et","Etaj")}${inp("ap","Ap.")}
    ${inp("localitate","Localitate",{ph:"SIBIU"})}${inp("judet","Județ",{ph:"SIBIU"})}</div>
    <h2 class="ev-h2">Eveniment</h2><div class="st-meta">
    ${inp("dataContract","Data contractului",{type:"date"})}${inp("dataEv","Data evenimentului",{type:"date"})}<div class="ct-full" id="ctOver">${window.__qr&&window.__qr.sameDayHTML?window.__qr.sameDayHTML(f.dataEv,f.id,true):""}</div>${inp("locatie","Locația",{ph:"SYMPHONY"})}
    ${inp("oraEv","Ora începerii (pentru calendar)",{type:"time"})}${inp("invitati","Nr. minim de invitați",{im:"numeric"})}${inp("obiect","Obiectul contractului")}</div>
    <h2 class="ev-h2">De unde a venit clientul</h2><p class="ev-file">Doar pentru tine: nu apare în contract și nici în portalul clientului.</p><div class="st-meta">
    ${sel("sursa","Sursa",["",...((window.CPCore||{}).SURSE||[])])}<label>Cine te-a recomandat<input data-f="recDe" list="recNume" value="${esc(f.recDe||"")}" placeholder="nume, locație sau eveniment" autocomplete="off"></label>${inp("recTel","Telefonul lui (pentru mulțumire)",{type:"tel",im:"tel"})}</div>
    <h2 class="ev-h2">Oferta</h2><div class="st-meta">${sel("pachetTip","Tipul ofertei",[PACH_AI,PACH_BAR,PACH_NEG])}${f.pachetTip===PACH_BAR?sel("barmani","Număr barmani",["1","2","3","4"]):""}${f.pachetTip===PACH_NEG?sel("unitate","Prețul e",["/ PERSOANĂ","TOTAL"]):""}</div>
    <h2 class="ev-h2">Preț și plată</h2><div class="st-meta">
    ${inp("pret",f.pachetTip===PACH_BAR||f.pachetTip===PACH_NEG&&f.unitate==="TOTAL"?"Preț total":"Preț de persoană",{im:"decimal"})}${sel("moneda","Moneda",["EURO","RON"])}${sel("tva","TVA",["fără TVA","cu TVA inclus",TVA_NU])}</div>
    <p class="ev-file">${esc(pretHint(f))}</p>
    <div class="st-meta">${inp("avans","Avans (cu TVA inclus)",{im:"decimal"})}${sel("monedaAvans","Moneda avansului",["RON","EURO"])}
    ${inp("dataRest","Data plății diferenței",{type:"date"})}${sel("plata","Plata se face",["în numerar","prin transfer bancar","în numerar sau prin transfer bancar"])}
    ${sig?sel("semn","Semnătura și ștampila mea pe PDF",["Da","Nu"]):""}</div>
    <h2 class="ev-h2">Condiții de preț (3.1.x)</h2><p class="ev-file">Bifează ce intră în contract. Numerotarea se reface singură.</p>
    <div class="ev-list ct-opts">
      <label class="ct-opt"><input type="checkbox" data-cb="c9"${f.c9===true?" checked":""}><span>Preț fix pentru tot pachetul, cu băuturile din meniu incluse</span></label>
      <label class="ct-opt"><input type="checkbox" data-cb="c1"${on(f.c1)?" checked":""}><span>Ajustare cu inflația (INS), maximum <input class="ev-rin ct-mini" data-f="infl" inputmode="numeric" value="${esc(f.infl)}">%</span></label>
      <label class="ct-opt"><input type="checkbox" data-cb="c2"${on(f.c2)?" checked":""}><span>Prețul e valabil pentru <input class="ev-rin ct-mini" data-f="ore" inputmode="numeric" value="${esc(f.ore)}"> ore de servire</span></label>
      <label class="ct-opt"><input type="checkbox" data-cb="c3"${on(f.c3)?" checked":""}><span>Transportul Sibiu - locație - Sibiu <select data-f="transport">${["se achită separat","este inclus în preț"].map(v=>`<option${f.transport===v?" selected":""}>${v}</option>`).join("")}</select></span></label>
      <label class="ct-opt"><input type="checkbox" data-cb="c6"${f.c6===true?" checked":""}><span>Supliment dacă băutura nu vine prin furnizorul nostru: <input class="ct-pct" data-f="supl" inputmode="numeric" value="${esc(f.supl||String((window.CP_PRETURI||{}).suplimentBauturaClient||30))}" aria-label="Supliment (%)">% la tariful serviciilor</span></label>
      <label class="ct-opt"><input type="checkbox" data-cb="c5"${f.c5===true?" checked":""}><span>Servicii + consumație: băutura se plătește exact cât se consumă, măsurat pe fiecare sticlă (și cele începute); ce rămâne se returnează</span></label>
      <label class="ct-opt"><input type="checkbox" data-cb="c4"${on(f.c4)?" checked":""}><span>„Taxa de vase” a locației e suportată de <select data-f="vase">${["beneficiar","prestator"].map(v=>`<option${f.vase===v?" selected":""}>${v}</option>`).join("")}</select></span></label>
    </div>
    <h2 class="ev-h2">Rânduri care pot lipsi</h2><p class="ev-file">Debifat = rândul nu apare deloc în contract. Bifat și necompletat = apare cu puncte.</p>
    <div class="ev-list ct-opts">
      <label class="ct-opt"><input type="checkbox" data-cb="c7"${on(f.c7)?" checked":""}><span>Numărul minim de invitați</span></label>
      <label class="ct-opt"><input type="checkbox" data-cb="c8"${on(f.c8)?" checked":""}><span>CNP-ul clientului</span></label>
    </div>
    <details class="ct-mf"${mfOf(f).length?" open":""}><summary class="ev-h2">Meniul stabilit deja cu clientul${mfOf(f).length?` (${mfOf(f).length})`:""}</summary>
    <p class="ev-file">Bifează cocktailurile stabilite: în portal clientul le vede doar pe ele, gata alese. Nimic bifat = alege el din tot meniul.</p>
    <div class="ev-list ct-opts">${porMenuOptions().map(o=>`<label class="ct-opt"><input type="checkbox" data-mf="${esc(o.id)}"${mfOf(f).includes(o.id)?" checked":""}><span>${esc(o.name)}${o.zero?" · fără alcool":""}</span></label>`).join("")}</div></details>
    ${errs.length?`<div class="ev-alert" id="ctErr"><b>Necompletat (contractul se salvează oricum; în PDF apar cu puncte, de completat de mână):</b><ul>${errs.map(e=>`<li>${esc(e.m)}</li>`).join("")}</ul></div>`:""}
    <div class="st-save"><button class="btn" data-c="save">Salvează</button> <button class="btn" data-c="pdf">Salvează și descarcă PDF</button> <button class="btn primary" data-c="gsync">Salvează în Drive + calendar</button></div>${gPick()}`;
  return h;
}
/* „Doar meniu”: clienți fără contract care primesc doar linkul de alegere a cocktailurilor.
   Se țin tot la contracte (marcate doarMeniu), ca alegerea lor să ajungă singură în QR-ul de la bar și în fișa evenimentului. */
function menuCard(c){
  return `<div class="ct-card ct-dm"><div class="ct-h"><b>${esc(c.nume||"Fără nume")}</b><span>${esc(shortDate(c.dataEv))}${c.locatie?" · "+esc(c.locatie):""}</span></div>
    <div class="ct-m"><span class="ct-chip">Doar alegerea meniului, fără contract</span>${c.invitati?` · ${esc(c.invitati)} invitați`:""}${c.tel?` · ${esc(c.tel)}`:""}</div>
    ${portalRow(c)}
    ${detRow(c)}
    <div class="ct-b"><button class="btn" data-fisa="${c.id}">Fișă eveniment</button><button class="btn" data-ed="${c.id}">Editează</button>
    <button class="btn st-del" data-del="${c.id}">${confirmDel===c.id?"Sigur? Șterge":"Șterge"}</button></div></div>`;
}
function viewMeniu(){
  const row=(k,l,o={})=>`<label>${l}${o.req?" *":""}<input data-f="${k}" value="${esc(f[k]??"")}"${o.type?` type="${o.type}"`:""}${o.im?` inputmode="${o.im}"`:""}></label>`;
  return `<div class="st-top"><div><p class="ev-sub">${f.id?"Editează":"Doar alegerea meniului"}</p><p class="ev-file">Pentru clienții fără contract: primesc un link unde aleg cocktailurile. Alegerea ajunge singură în QR-ul de la bar și în fișa evenimentului.</p></div>
    <div class="st-acts"><button class="btn" data-c="back">Renunță</button></div></div>
    <div class="st-meta">${row("nume","Numele clientului",{req:1})}${row("tel","Telefon",{im:"tel"})}${row("dataEv","Data evenimentului",{type:"date",req:1})}${row("oraEv","Ora",{type:"time"})}${row("locatie","Locația")}${row("invitati","Invitați",{im:"numeric"})}</div>
    <div class="st-save"><button class="btn primary" data-c="savemeniu">Salvează și fă linkul</button></div>`;
}
async function saveMeniu(){
  grab();const x={nume:String(f.nume||"").trim(),tel:String(f.tel||"").trim(),dataEv:f.dataEv||"",oraEv:f.oraEv||"",locatie:up(f.locatie),invitati:String(f.invitati||"").trim(),doarMeniu:true};
  if(!x.nume||!x.dataEv){toast("Scrie numele clientului și data evenimentului.");return}
  try{if(f.id)await F.fs.doc(`${F.base}/contracte/${f.id}`).set(x,{merge:true});else{const r=await F.fs.collection(`${F.base}/contracte`).add({...x,dataContract:today()});f.id=r.id}}
  catch(e){toast("Nu s-a salvat. Verifică internetul.");return}
  const c={...(list.find(y=>y.id===f.id)||{}),...x,id:f.id};f=null;mode="list";render();
  await portalPublish(c,false);
}
const MORE=new Set();
/* căutarea: fără diacritice, după mai multe cuvinte (toate trebuie să apară), în nume, locație, telefon, dată, notițe */
const srcN=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ").trim();
const srcCt=c=>srcN([c.nume,c.locatie,c.tel,String(c.tel||"").replace(/\D/g,""),c.email,c.obiect,c.dataEv,shortDate(c.dataEv),c.pachetTip,c.recDe,...(c.notes||[]).map(n=>n.t)].join(" "));
const srcHit=(hay,qq)=>qq.split(" ").every(w=>hay.includes(w)||(/^\d{3,}$/.test(w)&&hay.replace(/\s/g,"").includes(w)));
function viewList(){
  const qq=srcN(q),now=today();
  const L=list.filter(c=>!qq||srcHit(srcCt(c),qq))
    .sort((a,b)=>{const fa=(a.dataEv||"")>=now,fb=(b.dataEv||"")>=now;if(fa!==fb)return fa?-1:1;return fa?String(a.dataEv).localeCompare(b.dataEv):String(b.dataEv).localeCompare(a.dataEv)});
  let h=`<div class="st-top"><div><p class="ev-sub">${list.length} ${list.length===1?"contract":"contracte"}</p><p class="ev-file">Le vezi doar tu. Barmanii nu au acces la contracte.</p></div>
    <div class="st-acts"><button class="btn primary" data-c="new">Contract nou</button><button class="btn" data-c="meniu">Doar meniu (fără contract)</button></div></div>`;
  h+=`<div class="ct-sbar"><input class="search ct-q" type="search" placeholder="🔍 Caută: nume, locație, telefon, dată (12.06), notițe…" value="${esc(q)}" aria-label="Caută contracte și cereri">${q?`<button class="btn" data-c="qclr">Șterge căutarea</button>`:""}</div>`;
  if(!qq)h+=ciHTML();
  if(qq){
    /* în timp ce cauți: doar rezultatele (contracte + cereri de ofertă), fără celelalte casete */
    const LD=((window.__qr&&window.__qr.data&&window.__qr.data().LEADS)||[]).filter(x=>srcHit(srcN([x.nume,x.tel,x.loc,x.msg,x.evn,x.data,shortDate(x.data)].join(" ")),qq));
    h+=`<p class="ev-file">${L.length} ${L.length===1?"contract":"contracte"} · ${LD.length} ${LD.length===1?"cerere":"cereri"} de ofertă</p>`;
    if(LD.length)h+=`<h2 class="ev-h2">Cereri de ofertă</h2>`+LD.slice(0,20).map(x=>`<div class="ct-card"><div class="ct-h"><b>${esc(tcase(x.nume||""))}</b><span>${esc([shortDate(x.data),x.inv?x.inv+" invitați":"",x.loc||""].filter(Boolean).join(" · "))}</span></div>
      <div class="ct-m">${esc(x.tel||"")}${x.msg?" · "+esc(String(x.msg).slice(0,140)):""}${x.st==="ct"?" · <b>devenit contract</b>":x.st==="pierdut"?" · pierdută":x.offer?" · ofertă trimisă":""}</div>
      ${x.tel?`<div class="ct-b"><a class="btn" href="https://wa.me/${telWa(x.tel)}" target="_blank" rel="noopener">WhatsApp</a><a class="btn" href="tel:${esc(String(x.tel).replace(/\s/g,""))}">Sună</a></div>`:""}</div>`).join("");
    if(!L.length&&!LD.length)return h+`<div class="ev-ok">Nimic găsit pentru „${esc(q)}”.</div>`;
    if(L.length)h+=`<h2 class="ev-h2">Contracte</h2>`;
  }else{
  h+=gPick();
  if(window.__qr)h+=window.__qr.leadsHTML();
  h+=calCard();h+=thanksHTML();
  bkHTML();   /* doar pornește copia automată când Google e conectat; cardul stă la Acasă → Date și backup, amintirea la Calendar, în restanțe */
  if(!list.length)return h+`<div class="ev-ok">Niciun contract încă. Apasă „Contract nou”.</div>`;
  const R=list.filter(c=>c.rent&&c.rent.calc&&(c.dataEv||"")<now);
  if(R.length){const v=R.reduce((a,c)=>a+c.rent.calc.venit,0),pr=R.reduce((a,c)=>a+c.rent.calc.profit,0);
    h+=`<div class="ct-card"><div class="ct-h"><b>Rentabilitate, evenimente trecute</b><span>${R.length} ${R.length===1?"eveniment":"evenimente"} calculate</span></div><div class="ct-m">Venit ${lei(v)} · profit <b>${lei(pr)}</b> · marjă medie ${pct(v?pr/v:0)}</div></div>`}
  }
  let lastPast=null;
  L.forEach(c=>{const past=(c.dataEv||"")<now;
    if(past!==lastPast){h+=`<h2 class="ev-h2">${past?"Trecute":"Următoarele"}</h2>`;lastPast=past}
    if(c.doarMeniu){h+=menuCard(c);return}
    /* cardul arată starea dintr-o privire și 3 butoane; restul e la „Mai mult” (rămâne deschis cât lucrezi pe el) */
    const st=[c.signedId?`<span class="ct-chip on">✓ Semnat</span>`:`<span class="ct-chip">Nesemnat</span>`,
      c.avansPlatit?`<span class="ct-chip on">✓ Avans</span>`:`<span class="ct-chip">Avans neîncasat</span>`,
      c.restPlatit?`<span class="ct-chip on">✓ Diferență</span>`:"",
      c.portalResp&&(c.portalResp.menu||[]).length?`<span class="ct-chip on">✓ Meniu ales</span>`:c.portalTok?`<span class="ct-chip">Portal trimis</span>`:""].join("");
    h+=`<div class="ct-card"><div class="ct-h"><b>${esc(c.nume||"Fără nume")}</b><span>${esc(shortDate(c.dataEv))}${c.locatie?" · "+esc(c.locatie):""}</span></div>
      <div class="ct-m">${esc(c.pret||"")} ${esc(c.moneda||"")} ${esc(c.unitate==="TOTAL"?"total":"/ persoană")} · avans ${esc(c.avans||"—")} ${esc(c.monedaAvans||"")} · diferența la ${esc(shortDate(c.dataRest)||"—")}</div>
      <div class="ct-b ct-st">${st}</div>
      <div class="ct-b"><button class="btn" data-ed="${c.id}">Editează</button><button class="btn" data-fisa="${c.id}">Fișă eveniment</button><button class="btn" data-notes="${c.id}" data-aud="1">🎙️ Înregistrare</button><button class="btn${MORE.has(c.id)?" on":""}" data-more="${c.id}" aria-expanded="${MORE.has(c.id)}">${MORE.has(c.id)?"Mai puțin ▴":"Mai mult ▾"}</button></div>
      ${MORE.has(c.id)?`<div class="ct-more">
      <h4>Client</h4>
      ${portalRow(c)}
      ${detRow(c)}
      <div class="ct-b ct-sg">${c.signedId?`<a class="ct-chip on" href="https://drive.google.com/file/d/${esc(c.signedId)}/view" target="_blank" rel="noopener">✓ Semnat de client${c.signedAt?" · "+esc(shortDate(c.signedAt)):""} · vezi</a>`:`<span class="ct-chip">Nesemnat de client</span>`}
      <label class="btn${c.signedId?"":" primary"} ct-up">${c.signedId?"Înlocuiește contractul semnat":"Încarcă contractul semnat de client"}<input type="file" accept="application/pdf,image/*" data-sgn="${c.id}" hidden></label></div>
      <h4>Bani</h4>
      ${rcvRow(c)}
      <div class="ct-b"><button class="ct-chip ${c.restPlatit?"on":""}" data-tog="restPlatit" data-id="${c.id}">${c.restPlatit?"✓ Diferență încasată":"Diferență neîncasată"}</button></div>
      ${invRow(c)}
      ${c.rent&&c.rent.calc?`<div class="ct-m">Rentabilitate: venit ${lei(c.rent.calc.venit)} · profit <b>${lei(c.rent.calc.profit)}</b> (${pct(c.rent.calc.marja)})</div>`:""}
      <h4>Contract</h4>
      <div class="ct-b"><button class="btn" data-pdf="${c.id}">PDF</button><button class="btn${c.calId?"":" primary"}" data-gs="${c.id}">${c.calId?"✓ Actualizează Drive + calendar":"Drive + calendar"}</button><button class="btn" data-rent="${c.id}">Rentabilitate</button><button class="btn" data-notes="${c.id}">Notițe${(c.notes||[]).length?` (${c.notes.length})`:""}</button><button class="btn" data-dup="${c.id}">Copie</button>
      <button class="btn st-del" data-del="${c.id}">${confirmDel===c.id?"Sigur? Șterge":"Șterge"}</button></div></div>`:""}</div>`});
  return h;
}
function viewFirma(){
  const x=firma||FIRMA_DEF,row=(k,l)=>`<label>${l}<input data-fi="${k}" value="${esc(x[k]||"")}"></label>`;
  return `<div class="st-top"><div><p class="ev-sub">Date și backup</p><p class="ev-file">Copia de siguranță, datele care apar în contracte și legăturile cu Google, Make și SmartBill.</p></div><div class="st-acts"></div></div>
    ${bkHTML()||`<div class="ct-card"><div class="ct-h"><b>Backup în Google Drive</b><span>la zi</span></div><div class="ct-b"><button class="btn" data-bk="1">Fă backup acum</button></div></div>`}
    <h2 class="ev-h2">Datele firmei</h2><div class="st-meta">${row("nume","Denumire")}${row("scurt","Denumire la semnătură")}${row("sediu","Sediul social")}${row("orc","Registrul Comerțului")}${row("reg","Nr. înregistrare")}
    ${row("cui","Cod fiscal")}${row("iban","Cont IBAN")}${row("banca","Banca")}${row("repr","Reprezentant")}${row("functie","Funcția")}</div>
    <h2 class="ev-h2">Semnătura și ștampila</h2>
    <div class="st-ai">${sig?`<img src="${sig}" alt="Semnătura și ștampila" class="ct-sig">`:`<p class="ev-file">Nu ai încărcat încă semnătura.</p>`}
    <p class="ev-file">Fă o poză cu semnătura și ștampila pe o foaie albă. Fundalul alb dispare singur. Imaginea se păstrează doar în zona ta privată, nu pe site.</p>
    <div class="st-acts"><button class="btn primary" data-c="sigup">${sig?"Înlocuiește":"Încarcă"} semnătura</button>${sig?`<button class="btn" data-c="sigdel">Șterge semnătura</button>`:""}</div>
    <input type="file" id="ctSig" accept="image/*" hidden></div>
    <h2 class="ev-h2">Google Drive și Calendar</h2><p class="ev-file">Pentru butonul „Drive + calendar”. Contractele se salvează în Drive, în dosarul Evenimente / Evenimente ANUL, iar evenimentul apare în calendarul de mai jos.</p>
    <div class="st-meta">${row("gClient","Google Client ID (OAuth, aplicație web)")}<label>Calendarul evenimentelor<input data-fi="gCal" value="${esc(x.gCal||"cocktailphilosophy@gmail.com")}"></label><label>Contul Google pentru taskuri<input data-fi="gTask" value="${esc(x.gTask||"cocktailphilosophy@gmail.com")}"></label></div>
    <h2 class="ev-h2">Instagram și Facebook</h2><p class="ev-file">Pentru butonul „Postează pe Instagram”. E adresa webhook-ului din Make (scenariul „Postare Instagram + Facebook”). Se păstrează doar în zona ta privată.</p>
    <div class="st-meta">${row("socialHook","Adresa webhook Make (https://hook.eu1.make.com/…)")}</div>
    <h2 class="ev-h2">TikTok (clipuri video)</h2><p class="ev-file">Pentru „Postare → Video”. Clipul se urcă în Drive, în „TikTok Cocktail Philosophy / De postat”, apoi aplicația îl trimite la webhook-ul din Make (scenariul „Postare TikTok”), care îl pune în coada din Upload-Post. Cheia Upload-Post stă doar în Make.</p>
    <div class="st-meta">${row("ttHook","Adresa webhook Make pentru TikTok")}${row("ttLimit","Postări pe lună în planul Upload-Post (ex: 10)")}</div>
    <h2 class="ev-h2">Facturare SmartBill</h2><p class="ev-file">Pentru butoanele „Factură avans” și „Factură finală” de la contracte. E adresa webhook-ului din Make (scenariul „Factură SmartBill”). Cheia SmartBill stă doar în Make, nu în aplicație.</p>
    <div class="st-meta">${row("invHook","Adresa webhook Make pentru facturi")}${row("sbSerie","Seria facturilor în SmartBill (ex: CPH)")}<label>TVA<select data-fi="sbTva">${[["neplatitor","Neplătitor de TVA"],["21","Plătitor, 21%"],["11","Plătitor, 11%"]].map(([v,n])=>`<option value="${v}"${(x.sbTva||"neplatitor")===v?" selected":""}>${n}</option>`).join("")}</select></label><label>Cum se creează<select data-fi="sbDraft"><option value="da"${(x.sbDraft||"da")==="da"?" selected":""}>Ciornă (o verific în SmartBill)</option><option value="nu"${x.sbDraft==="nu"?" selected":""}>Factură emisă direct</option></select></label></div>
    <h2 class="ev-h2">Ce echipament și oameni ai</h2><p class="ev-file">Când faci un contract pe o zi în care mai ai evenimente, aplicația îți spune dacă îți ajung.</p>
    <div class="st-meta">${row("capBar","Baruri mobile")}${row("capCar","Mașini / remorci")}${row("capPpl","Barmani disponibili")}</div>
    <h2 class="ev-h2">Alegerea cocktailurilor (portalul clientului)</h2><p class="ev-file">Câte cocktailuri <b>cu alcool</b> poate alege clientul. Implicit cel mult 10. Cele fără alcool sunt incluse mereu și nu se numără.</p>
    <div class="st-meta"><label>Minim<input data-fi="menuMin" inputmode="numeric" value="${esc(x.menuMin||"1")}"></label><label>Maxim<input data-fi="menuMax" inputmode="numeric" value="${esc(x.menuMax||"10")}"></label></div>
    <h2 class="ev-h2">Pagina de la bar (QR)</h2><p class="ev-file">Apar pe pagina pe care o deschid invitații când scanează QR-ul de pe bar. Linkul de recenzie îl iei din Google Maps: profilul tău → „Cere recenzii” → Copiază linkul.</p>
    <div class="st-meta">${row("reviewUrl","Link recenzie Google (https://g.page/r/…)")}${row("leadHook","Webhook Make pentru notificare la cerere nouă (opțional)")}${row("igUrl","Instagram (implicit instagram.com/cocktailphilosophy)")}${row("fbUrl","Facebook (implicit facebook.com/cocktailphilosophy)")}</div>
    <div class="st-save"><button class="btn primary" data-c="savefirma">Salvează</button></div>`;
}
function prepSig(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{
  const s=Math.min(1,1400/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
  const x=c.getContext("2d");x.drawImage(im,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height),p=d.data;
  let x0=c.width,y0=c.height,x1=0,y1=0;
  for(let i=0;i<p.length;i+=4){const mn=Math.min(p[i],p[i+1],p[i+2]),mx=Math.max(p[i],p[i+1],p[i+2]),sat=mx-mn;
    let a=Math.max(0,Math.min(255,(235-mn)*4+(sat-25)*3));if(mn>215&&sat<40)a=0;p[i+3]=a;
    if(a>60){const k=i/4,px=k%c.width,py=(k/c.width)|0;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py}}
  if(x1<=x0||y1<=y0)return rej(new Error("empty"));
  x.putImageData(d,0,0);x0=Math.max(0,x0-8);y0=Math.max(0,y0-8);x1=Math.min(c.width,x1+8);y1=Math.min(c.height,y1+8);
  const k=Math.min(1,700/(x1-x0)),o=document.createElement("canvas");o.width=Math.round((x1-x0)*k);o.height=Math.round((y1-y0)*k);
  o.getContext("2d").drawImage(c,x0,y0,x1-x0,y1-y0,0,0,o.width,o.height);res(o.toDataURL("image/png"))};im.src=fr.result};fr.readAsDataURL(file)})}
function render(){try{if(!G.tc)gPrep()}catch(e){}
  const y=window.scrollY,a=document.activeElement,fq=a&&a.classList&&a.classList.contains("ct-q");
  V.innerHTML=mode==="meniu"?viewMeniu():mode==="form"?viewForm():mode==="firma"?viewFirma():mode==="rent"?viewRent():mode==="notes"?viewNotes():mode==="det"?viewDet():(gConnHTML()+viewList());
  if(fq){const i=V.querySelector(".ct-q");if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}
  window.scrollTo(0,y);
  if(mode==="list")portalAuto();
}
function grab(){if((mode!=="form"&&mode!=="meniu")||!f)return;V.querySelectorAll("[data-f]").forEach(el=>{const k=el.dataset.f,v=el.value;if(f.ocr&&f.ocr[k]&&f[k]!==v)delete f.ocr[k];f[k]=v});
  V.querySelectorAll("[data-cb]").forEach(el=>{f[el.dataset.cb]=el.checked});
  const mf=[...V.querySelectorAll("[data-mf]")];if(mf.length)f.menuFix=mf.filter(el=>el.checked).map(el=>el.dataset.mf)}
/* cocktailurile stabilite deja cu clientul (id-uri); gol = alege el din tot meniul */
const mfOf=c=>Array.isArray(c&&c.menuFix)?c.menuFix:[];
const clean=x=>{const o={...x};delete o.id;delete o.ocr;delete o.pretAuto;if(o.pachetTip===PACH_AI||o.pachetTip===PACH_BAR)o.unitate=o.pachetTip===PACH_BAR?"TOTAL":"/ PERSOANĂ";if(o.pachetTip===PACH_NEG&&o.unitate!=="TOTAL")o.unitate="/ PERSOANĂ";if(o.pachetTip!==PACH_BAR)delete o.barmani;["nume","strada","localitate","judet","serie","locatie","obiect"].forEach(k=>o[k]=k==="strada"?String(o[k]||"").trim():up(o[k]));o.cnp=String(o.cnp||"").replace(/\D/g,"");o.at=new Date().toISOString();return o};
const CT_KEEP=["notes","driveId","calId","calHash","signedId","signedName","signedMime","signedAt","portalTok","portalResp","portalSaved","portalC","payOrder","thanksAt","thanksSkip","recMultAt","recSkip","rent","det","avansPlatit","restPlatit","evSkip"];
async function save(){
  const data=clean(f);
  try{if(f.id){
      /* câmpurile pe care formularul nu le editează (semnătura, portalul, plățile, notițele, Drive/calendar) le iau din baza de date,
         nu din copia de când s-a deschis formularul: altfel o salvare le-ar șterge dacă s-au schimbat între timp */
      const ref=F.fs.doc(`${F.base}/contracte/${f.id}`),now=await ref.get().then(d=>d.exists?d.data():null).catch(()=>null);
      if(now)CT_KEEP.forEach(k=>{if(k in now){data[k]=now[k];f[k]=now[k]}else{delete data[k];delete f[k]}});
      if(areGdpr(data))data.gdpr=f.gdpr=true;
      await ref.set(data)}else{const r=await F.fs.collection(`${F.base}/contracte`).add(data);f.id=r.id}MORE.add(f.id);ciScoate();ciStart();return true}
  catch(e){toast(e&&e.code==="permission-denied"?"Nu am drept să salvez contractul. Verifică regulile din Firebase (contracte).":"Contractul nu s-a salvat. Verifică internetul.");return false}
}

/* ---------- PDF ---------- */
let pmP=null;
function loadPdfMake(){
  if(!pmP)pmP=(async()=>{await loadScript("https://cdn.jsdelivr.net/npm/pdfmake@0.2.23/build/pdfmake.min.js","pdfMake");
    if(!window.pdfMake.vfs||!Object.keys(window.pdfMake.vfs).length)await new Promise((res,rej)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/pdfmake@0.2.23/build/vfs_fonts.js";s.onload=res;s.onerror=rej;document.head.appendChild(s)});
    return window.pdfMake})().catch(e=>{pmP=null;throw e});
  return pmP;
}
/* ---------- contractul început și nesalvat ----------
   Rămâne pe acest dispozitiv dacă închizi aplicația sau ieși din formular; îl continui sau îl ștergi din lista de contracte. */
const CI_K="cp-ct-ciorne";let ciT=0,ciBaza="",ciCheie="";
const ciCurat=x=>{const o={...x};["ocr","clientSig","portalResp"].forEach(k=>delete o[k]);return o};
function ciToate(){try{return JSON.parse(localStorage.getItem(CI_K)||"{}")||{}}catch(e){return {}}}
function ciScrie(o){try{Object.keys(o).length?localStorage.setItem(CI_K,JSON.stringify(o)):localStorage.removeItem(CI_K)}catch(e){}}
function ciScoate(k){clearTimeout(ciT);const o=ciToate();delete o[k||ciCheie];ciScrie(o)}
function ciPune(){clearTimeout(ciT);if(mode!=="form"||!f||!ciCheie)return false;grab();if(JSON.stringify(ciCurat(f))===ciBaza)return false;
  if(!f.id&&!["nume","tel","dataEv","locatie","pret","invitati"].some(k=>String(f[k]||"").trim()))return false;
  ciScrie({...ciToate(),[ciCheie]:{at:new Date().toISOString(),f:ciCurat(f)}});return true}
/* formularul tocmai deschis: de aici se vede dacă s-a schimbat ceva. Fiecare contract are ciorna lui */
function ciStart(){grab();ciCheie=f?f.id||"nou-"+Date.now():"";ciBaza=f?JSON.stringify(ciCurat(f)):""}
function ciHTML(){const p=n=>String(n).padStart(2,"0");
  return Object.entries(ciToate()).filter(([,x])=>x&&x.f).sort((a,b)=>String(b[1].at).localeCompare(a[1].at)).map(([k,x])=>{const d=new Date(x.at);
    return `<div class="ct-card ct-ciorna"><div class="ct-h"><b>Contract început, nesalvat: ${esc(tcase(x.f.nume||x.f.locatie||"fără nume"))}</b><span>${p(d.getDate())}.${p(d.getMonth()+1)}, ${p(d.getHours())}:${p(d.getMinutes())}</span></div>
    <p class="ev-file">E păstrat doar pe acest dispozitiv.</p><div class="ct-b"><button class="btn primary" data-c="ci-da" data-k="${esc(k)}">Continuă</button><button class="btn" data-c="ci-nu" data-k="${esc(k)}">Șterge ciorna</button></div></div>`}).join("")}
V.addEventListener("input",()=>{if(mode==="form"){clearTimeout(ciT);ciT=setTimeout(ciPune,500)}});
V.addEventListener("change",()=>{if(mode==="form"){clearTimeout(ciT);ciT=setTimeout(ciPune,50)}});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")ciPune()});
window.addEventListener("pagehide",ciPune);

/* Clauzele 3.1.x, fiecare opțională; numerotarea se reface după ce rămâne bifat */
const on=v=>v!==false&&v!=="false";
function clauses31(c){const o=[];
  if(c.c9===true)o.push("Prețul este fix, pentru tot pachetul, și include băuturile din meniul convenit.");
  if(on(c.c1))o.push(`Prețul se ajustează, în caz de nevoie, cu rata anuală a inflației conform INS, dar nu mai mult de ${c.infl||10}%!`);
  if(on(c.c2))o.push(`Prețul este valabil pentru ${c.ore||10} ore de servire din momentul începerii evenimentului!`);
  if(on(c.c3))o.push(c.transport==="este inclus în preț"?"Transportul de la Sibiu - locație - Sibiu este inclus în prețul prestației.":"Prețul transportului de la Sibiu - locație - Sibiu se achită separat.");
  if(on(c.c4))o.push(`În cazul unei eventuale „taxe de vase” solicitate de locația gazdă, aceasta este suportată de către ${c.vase||"beneficiar"}!`);
  if(c.c5===true)o.push(CONSUM_CLAUZA);
  if(c.c6===true)o.push(suplClauza(c));
  return o}
/* tipul ofertei: ales în contract; la contractele vechi îl ghicesc (clauza de consumație, pachet barmani la rentabilitate, obiectul, prețul total) */
/* „nu se menționează”: contractul nu scrie nimic despre TVA, nici la preț, nici la avans (Paul, 30 dec. 2026) */
const TVA_NU="nu se menționează",tvaTxt=c=>{const t=String(c.tva||"").trim();return t===TVA_NU?"":t};
const PACH_AI="All you can drink",PACH_BAR="Barmani + consumație",PACH_NEG="Tarif negociat";   // negociat: prețul și unitatea le pui tu, nu se completează nimic singur
function pachetTip(c){
  if(c.pachetTip===PACH_AI||c.pachetTip===PACH_BAR||c.pachetTip===PACH_NEG)return c.pachetTip;
  const o=String(c.obiect||"");
  if(c.c5===true||c.rent&&c.rent.bauturaClient||/barman|consum/i.test(o))return PACH_BAR;
  if(/all|inclusive|drink/i.test(o))return PACH_AI;
  return c.unitate==="TOTAL"?PACH_BAR:PACH_AI;
}
/* prețul se pune singur din tipul ofertei: All you can drink = prețul de pe site pentru numărul de invitați (/ persoană),
   Barmani + consumație = tariful pentru numărul de barmani (total). Dacă Paul scrie alt preț, nu i-l mai schimb. */
const CPPR=window.CP_PRETURI||{};
function aiPret(n){const T=CPPR.allInclusive||[],P=T.map(t=>[t[1]===null?375:(t[0]+t[1])/2,t[2]]);if(!P.length||!n)return null;
  if(n<=P[0][0])return P[0][1];const L=P[P.length-1];if(n>=L[0])return L[1];
  for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];if(n<=b[0])return Math.round((a[1]+(b[1]-a[1])*(n-a[0])/(b[0]-a[0]))*10)/10}return L[1]}
function pretAuto(x){
  if(x.pachetTip===PACH_NEG){if(x.unitate!=="TOTAL")x.unitate="/ PERSOANĂ";x.pretAuto=false;return}
  const bar=x.pachetTip===PACH_BAR;x.unitate=bar?"TOTAL":"/ PERSOANĂ";
  if(bar&&!x.barmani)x.barmani="2";
  const v=bar?(CPPR.barmani||{})[x.barmani]:aiPret(parseInt(String(x.invitati||"").replace(/\D/g,""),10));
  if(v!=null&&(x.pretAuto!==false||!String(x.pret||"").trim())&&x.moneda!=="RON"){x.pret=String(v).replace(".",",");x.pretAuto=true}
}
function pretHint(x){
  if(x.pachetTip===PACH_NEG)return `Tarif negociat: scrii tu prețul${x.unitate==="TOTAL"?" total":" de persoană"}; nu se completează nimic din prețurile de pe site. Bifează mai jos clauzele potrivite (consumație, supliment).`;
  if(x.pachetTip===PACH_BAR){const v=(CPPR.barmani||{})[x.barmani];return `Preț total pentru ${x.barmani} ${x.barmani==="1"?"barman":"barmani"}${v?`: tariful e ${v} €`:""}. Băutura se plătește separat, după consum.`}
  const n=parseInt(String(x.invitati||"").replace(/\D/g,""),10),v=aiPret(n);
  return n?`Preț de persoană. Pentru ${n} invitați, prețul de pe site e ${String(v).replace(".",",")} €.`:"Preț de persoană. Scrie numărul de invitați și pun prețul de pe site.";
}
/* supliment când băutura nu e luată prin furnizorul nostru (procentul implicit din preturi.js, ca pe site) */
function suplClauza(c){const p=String(c.supl||(window.CP_PRETURI||{}).suplimentBauturaClient||30).replace(/[^\d.,]/g,"")||"30";
  return `Băutura (alcool, siropuri, sucuri) se achiziționează prin furnizorul prestatorului. Dacă beneficiarul asigură băutura din altă sursă, tariful serviciilor prestatorului crește cu ${p}%, iar prestatorul nu răspunde de calitatea și cantitatea băuturii aduse de beneficiar.`}
/* servicii + consumație: se plătește exact cât s-a consumat, măsurat pe fiecare sticlă */
const CONSUM_CLAUZA="Băutura (alcool și siropuri) se achită separat, după consumul real: la finalul evenimentului se măsoară fiecare sticlă, iar beneficiarul plătește exact cantitatea consumată, inclusiv fracțiunile din sticlele începute (de exemplu, dacă din 10 sticle s-au consumat 8,5, se plătesc 8,5 sticle, nu 9). Băutura rămasă, în sticle pline sau începute, se returnează prestatorului și nu se plătește.";
/* Protecția datelor (GDPR), din 29 dec. 2026. Contractele semnate înainte rămân cum au fost semnate: fără articolul 10 nou.
   Acordul pentru poze e separat, Da sau Nu: clientul îl alege în portal (resp.foto) sau îl bifează de mână; gol = nu. */
const areGdpr=c=>c.gdpr===true||!(c.signedId||c.portalResp&&c.portalResp.signedAt);
function gdprDoc(c,H,P){
  const r=(c.clientSig&&c.clientSig.foto)||(c.portalResp&&c.portalResp.foto)||"",x=v=>r===v?"[ X ]":"[    ]";
  return [H("10. PROTECȚIA DATELOR CU CARACTER PERSONAL"),
    P("10.1. Prestatorul prelucrează datele Beneficiarului (de identificare, de contact, despre eveniment și despre plăți) pentru încheierea și executarea contractului și pentru îndeplinirea obligațiilor legale, inclusiv fiscale, în temeiul art. 6 alin. (1) lit. b) și c) din Regulamentul (UE) 2016/679 (GDPR)."),
    P("10.2. Datele ajung numai la furnizorii de care Prestatorul are nevoie pentru aceste scopuri (contabilitate, facturare, servicii bancare, găzduire și servicii IT) și la autorități, când legea o cere. Se păstrează pe durata contractului și apoi cât impune legea sau cât este necesar pentru apărarea unui drept."),
    P("10.3. Beneficiarul are dreptul de acces, rectificare, ștergere, restricționare, portabilitate și opoziție, printr-o cerere la cocktailphilosophy@gmail.com, și poate depune plângere la ANSPDCP (www.dataprotection.ro). Informarea completă: cocktailphilosophy.ro/politica-de-confidentialitate."),
    {unbreakable:true,stack:[P("10.4. Acord separat, opțional: Beneficiarul este de acord ca fotografii și filmări de la eveniment în care apare să fie folosite de Prestator pe site, pe rețelele sociale și în materialele de prezentare:"),
      {text:`${x("Da")}  DA            ${x("Nu")}  NU`,bold:true,margin:[24,3,0,3]},
      P("Refuzul sau lipsa unei alegeri înseamnă NU și nu afectează contractul. Acordul poate fi retras oricând, la aceeași adresă de e-mail.")]}];
}
function contractDoc(c,F0){
  const G=areGdpr(c)&&c.faraGdpr!==true,U=G?11:10;
  const B=t=>String(t||"").trim()?{text:String(t).trim(),bold:true}:{text:"………………………",color:"#555"}   /* necompletat: puncte, se completează de mână */,P=(...parts)=>({text:parts,margin:[0,2,0,2]}),H=t=>({text:t,bold:true,margin:[0,12,0,4]});
  const adr=[c.strada,c.nr?`nr. ${c.nr}`:"",c.bl?`bl. ${c.bl}`:"",c.sc?`sc. ${c.sc}`:"",c.et?`etaj ${c.et}`:"",c.ap?`ap. ${c.ap}`:""].filter(Boolean).join(", ");
  const loc=[c.localitate,c.judet].filter(Boolean).join(" / ");
  const L=(t,i)=>({text:t,margin:[i||12,1,0,1]});
  return {pageSize:"A4",pageMargins:[54,50,54,54],defaultStyle:{font:"Roboto",fontSize:10.5,lineHeight:1.18},
   footer:(p,n)=>({text:`${p} / ${n}`,alignment:"center",fontSize:8,color:"#777",margin:[0,18,0,0]}),
   content:[
    {text:"CONTRACT DE PRESTĂRI SERVICII",bold:true,fontSize:15,alignment:"center"},
    {text:["Încheiat astăzi: ",B(bigDate(c.dataContract))],alignment:"center",margin:[0,4,0,10]},
    H("1. PĂRȚILE CONTRACTANTE"),
    P("1.1. ",B(F0.nume),`, cu sediul social în ${F0.sediu}, înregistrată la Oficiul Registrului Comerțului ${F0.orc}, sub nr. ${F0.reg}, cod fiscal ${F0.cui}, având contul nr. ${F0.iban} deschis la ${F0.banca}, reprezentată de `,B(F0.repr),`, cu funcția de ${F0.functie}, în calitate de `,B("Prestator"),", pe de o parte, și"),
    P("1.2. D-l/D-na ",B(c.nume)," domiciliat(ă) în: ",B(adr),", Localitate/Județ: ",B(loc),", posesor(oare) al(a) Buletinului (Cărții) de Identitate seria ",B(c.serie)," nr. ",B(c.nrCI),...(on(c.c8)?[", Cod Numeric Personal ",B(c.cnp)]:[]),", nr. tel: ",B(c.tel),", în calitate de ",B("Beneficiar"),", pe de altă parte,"),
    {text:"au convenit să încheie prezentul contract de prestări de servicii, cu respectarea următoarelor clauze:",margin:[24,8,0,0]},
    H("2. OBIECTUL ȘI DURATA CONTRACTULUI"),
    P("2.1. Obiectul contractului îl reprezintă ",B(c.obiect)),
    P("2.2. Evenimentul va avea loc în data de: ",B(bigDate(c.dataEv))),
    P("2.3. În următoarea locație: ",B(c.locatie)),
    ...(on(c.c7)?[P("2.4. Număr de invitați minim: ",B(c.invitati))]:[]),
    H("3. PREȚUL STABILIT ȘI MODALITĂȚI DE PLATĂ"),
    P("3.1. Prețul prestației este de ",B(`${c.pret} ${c.moneda} ${c.unitate==="TOTAL"?`(TOTAL${c.pachetTip===PACH_BAR&&c.barmani?`, ${c.barmani} ${c.barmani==="1"?"BARMAN":"BARMANI"}`:""})`:"/ PERSOANĂ"}${tvaTxt(c)?` (${tvaTxt(c)})`:""}`)),
    ...clauses31(c).map((t,i)=>L(`3.1.${i+1}. ${t}`)),
    P(`3.2. Se va achita prestatorului de către beneficiar ${c.plata} astfel: un avans${tvaTxt(c)?" (cu TVA inclus)":""} de `,B(`${c.avans} ${c.monedaAvans}`)," la data semnării prezentului contract și diferența în data de: ",B(bigDate(c.dataRest))),
    H("4. OBLIGAȚIILE PĂRȚILOR"),
    P("4.1. Prestatorul de servicii se obligă:"),
    L("a. Să asigure livrarea băuturilor convenite în meniu pe toată durata evenimentului!"),
    L("b. Să transporte aparatura în condiții bune la locația convenită, în data și la ora stabilite în prezentul contract;"),
    L("c. Să se prezinte la ora și data stabilite."),
    P("4.2. Beneficiarul serviciilor se obligă să achite suma către prestator la datele stabilite prin prezentul contract."),
    H("5. LITIGII"),
    P("5.1. Părțile au convenit ca toate neînțelegerile privind validitatea prezentului contract sau rezultate din interpretarea, executarea sau încetarea acestuia să fie rezolvate pe cale amiabilă."),
    P("5.2. În cazul în care nu este posibilă rezolvarea litigiilor pe cale amiabilă, părțile se vor adresa instanțelor judecătorești competente."),
    H("6. RĂSPUNDERE CONTRACTUALĂ"),
    P("6.1. BENEFICIARUL se obligă să răspundă material pentru pagubele produse din vina sa sau a invitaților și să îl despăgubească pe PRESTATOR pentru orice reclamație primită în legătură cu aceasta."),
    P("6.2. PRESTATORUL garantează efectuarea serviciilor conform comenzii BENEFICIARULUI din prezentul contract. În cazul în care serviciile care fac obiectul contractului nu au o calitate corespunzătoare, Prestatorul se obligă să pună imediat la dispoziția Beneficiarului alte servicii de aceeași calitate și la aceleași standarde convenite la semnarea contractului."),
    H("7. FORȚA MAJORĂ ȘI CAZUL FORTUIT"),
    P("7.1. Forța majoră și cazul fortuit exonerează de răspundere părțile, în cazul neexecutării parțiale sau totale a obligațiilor asumate prin prezentul contract."),
    H("8. ÎNCETAREA CONTRACTULUI"),
    P("8.1. Părțile convin de comun acord încetarea contractului;"),
    P("8.2. Expirarea duratei contractului;"),
    P("8.3. Una dintre părți denunță unilateral prezentul contract, cu transformarea avansului achitat în voucher transmisibil;"),
    P("8.4. Neîndeplinirea sau îndeplinirea defectuoasă a obligațiilor contractuale de către una dintre părți;"),
    P("8.5. În cazul de dizolvare, lichidare, faliment, retragerea autorizației de funcționare a unuia dintre contractanți, caz în care Contractul de Prestări Servicii va fi considerat nul, părțile însă fiind ținute a îndestula datoriile uneia către alta, datoriile rezultate până la momentul intervenției cauzei de dispariție."),
    H("9. CONFIDENȚIALITATE"),
    P("9.1. Informațiile care sunt comunicate de oricare din părți celeilalte, în cursul îndeplinirii obligațiilor contractuale, vor fi considerate ca având caracter confidențial atât în timpul, cât și timp de 5 ani după terminarea contractului și vor fi utilizate doar pentru ducerea la îndeplinire a obligațiilor contractuale."),
    P("9.2. Părțile nu vor fi ținute de obligația de confidențialitate dacă:"),
    L("a) informațiile erau cunoscute înainte de a fi fost obținute de la cealaltă parte;",24),
    L("b) informațiile confidențiale au fost dezvăluite la cererea unui organ de stat, în măsura în care obligația de dezvăluire a informației rezultă din lege;",24),
    L("c) informația a fost dezvăluită numai după ce s-a primit acordul scris pentru aceasta.",24),
    ...(G?gdprDoc(c,H,P):[]),
    {unbreakable:true,stack:[
    H(`${U}. CLAUZE FINALE`),
    P(U+".1. Prezentul Contract de Prestări Servicii va fi guvernat și interpretat în conformitate cu prevederile legislației române;"),
    P(U+".2. Toate aspectele și reperele orare menționate în prezentul Contract de Prestări Servicii au valoare contractuală și vor fi respectate de părți întocmai;"),
    P(U+".3. Prezentul Contract de Prestări Servicii s-a încheiat în 2 (două) exemplare, câte unul pentru fiecare parte, astăzi, ",B(bigDate(c.dataContract)),", fiind semnat de către părți, producându-și efectele de la data semnării lui."),
    {columns:[{stack:[{text:"PRESTATOR:",bold:true},{text:F0.scurt},...(sig&&c.semn!=="Nu"?[{image:sig,width:165,margin:[0,4,0,0]}]:[{text:"\n\n\n______________________"}])]},
              {stack:[{text:"BENEFICIAR:",bold:true},{text:c.nume},...(c.clientSig&&c.clientSig.img?[{image:c.clientSig.img,width:150,margin:[0,4,0,0]},{text:`Semnat electronic de ${c.clientSig.nume||c.nume}, ${c.clientSig.at||""}, prin portalul Cocktail Philosophy`,fontSize:7,color:"#555"}]:[{text:"\n\n\n______________________"}])],alignment:"right"}],margin:[0,30,0,0]}
    ]}
  ]};
}
async function downloadPDF(c,btn){
  const lbl=btn&&btn.textContent;if(btn){btn.disabled=true;btn.textContent="Se pregătește…"}
  try{const pm=await loadPdfMake(),F0=firma||FIRMA_DEF;
    const name=`contract_${up(c.nume).replace(/[^\p{L}\p{N}]+/gu,"_")}_${c.dataEv||c.dataContract}.pdf`;
    pm.createPdf(contractDoc(c,F0)).download(name);toast("Contractul PDF e gata.")}
  catch(e){console.warn(e);toast("Nu am putut genera PDF-ul. Verifică internetul și încearcă din nou.")}
  if(btn&&document.contains(btn)){btn.disabled=false;btn.textContent=lbl}
}

/* ---------- Portalul clientului ---------- */
const PORTAL_URL="https://paulgeorgescutiberiu-web.github.io/COCKTAIL/portal.html";
const POR={busy:{},seen:{}};
const porTok=()=>{const a=new Uint8Array(24);crypto.getRandomValues(a);const A="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";return [...a].map(x=>A[x%A.length]).join("")};
const porLink=c=>`${PORTAL_URL}#t=${c.portalTok}`;
/* limitele se aplică doar cocktailurilor cu alcool (dec. 2026: cel mult 10; cele fără alcool sunt incluse mereu).
   Vechiul implicit „între 10 și 14” (din tot meniul) devine noua regulă. */
function menuLim(F0){const n=v=>parseInt(String(v||"").replace(/\D/g,""),10);let mn=n(F0&&F0.menuMin),mx=n(F0&&F0.menuMax);
  if(mn===10&&mx===14){mn=1;mx=10}
  if(!(mn>0))mn=1;if(!(mx>0))mx=10;if(mx<mn)mx=mn;return {min:mn,max:mx}}
function porMenuOptions(){let R0=[];try{R0=JSON.parse(document.getElementById("recipes-data").textContent)}catch(e){}
  return R0.filter(r=>r.sec!=="").map(r=>({id:r.id,name:r.name,zero:!!r.zero,sec:r.sec||(r.zero?"zero":"cls"),gust:r.gust||"",desc:r.desc||"",
    ing:r.ingM?r.ingM.split(/\s*,\s*/).filter(Boolean):(r.ing||[]).map(i=>i.n).filter(Boolean).slice(0,5)}))}
const b64=blob=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(",")[1]);fr.onerror=rej;fr.readAsDataURL(blob)});
function portalRow(c){
  if(POR.busy[c.id])return `<div class="ct-b"><button class="btn" disabled>Se pregătește portalul…</button></div>`;
  if(!c.portalTok)return `<div class="ct-b"><button class="btn" data-porn="${c.id}">🔗 Portal pentru client</button></div>`;
  const r=c.portalResp||{},chips=[`<span class="ct-chip ${r.seenAt?"on":""}">${r.seenAt?"✓ A deschis portalul":"Portal nedeschis"}</span>`,
    `<span class="ct-chip ${r.menu&&r.menu.length?"on":""}">${r.menu&&r.menu.length?(r.menu.length>=porMenuOptions().length?"✓ Meniu: toate cocktailurile":`✓ Meniu: ${r.menu.length} cocktailuri`):"Meniu neales"}</span>`,
    `<span class="ct-chip ${r.signedAt?"on":""}">${r.signedAt?"✓ Semnat în portal":"Nesemnat în portal"}</span>`,
    r.signedAt?`<span class="ct-chip ${r.foto==="Da"?"on":""}">${r.foto==="Da"?"✓ Acord poze: DA":"Fără acord pentru poze"}</span>`:""].join("");
  return `<div class="ct-b">${chips}</div>
    ${r.menu&&r.menu.length||r.obs?`<div class="ct-m">${r.menu&&r.menu.length?`Meniu ales: ${esc(r.menu.join(", "))}`:""}${r.obs?`<br>Preferințe: ${esc(r.obs)}`:""}</div>`:""}
    <div class="ct-b"><button class="btn primary" data-porwa="${c.id}">Trimite portalul pe WhatsApp</button><button class="btn" data-porcp="${c.id}">Copiază linkul</button><button class="btn" data-porup="${c.id}">Actualizează portalul</button>${r.signedAt&&!c.portalSaved?`<button class="btn primary" data-porsg="${c.id}">Salvează contractul semnat în Drive</button>`:""}</div>`;
}
const PDF_K=["nume","strada","nr","bl","sc","et","ap","localitate","judet","serie","nrCI","cnp","tel","dataContract","obiect","dataEv","locatie","invitati","pret","moneda","unitate","tva","pachetTip","barmani","ore","semn","c1","c2","c3","c4","c5","c6","c7","c8","c9","supl","infl","transport","vase","avans","monedaAvans","dataRest","plata"];
const pdfDate=(c,F0)=>{const o={};PDF_K.forEach(k=>{o[k]=c[k]===undefined?null:c[k]});
  o.firmaPdf={};["nume","scurt","sediu","orc","reg","cui","iban","banca","repr","functie"].forEach(k=>{o.firmaPdf[k]=F0[k]||""});return o};
const dinPdf=c=>{const o={...c};if(c.portalC)Object.entries(c.portalC).forEach(([k,v])=>{if(v===null)delete o[k];else o[k]=v});return o};
async function portalPublish(c,quiet){
  POR.busy[c.id]=true;if(!quiet)render();
  try{
    if(!c.dataEv)throw {msg:"Completează întâi data evenimentului în contract."};
    const tok=c.portalTok||porTok(),F0=firma||FIRMA_DEF;
    /* ce a semnat clientul nu se mai schimbă: după semnare, PDF-ul din portal rămâne cel semnat (30 dec. 2026) */
    const vechi=c.portalTok?await F.fs.doc(`portal/${tok}`).get().then(d=>d.exists?d.data():null):null,vr=(vechi&&vechi.resp)||{},semnat=!!vr.signedAt;
    let pdf=null;if(!c.doarMeniu&&!semnat)try{pdf=await b64(await pdfBlob(c));if(pdf.length>850000)pdf=null}catch(e){pdf=null}
    const isTotal=c.unitate==="TOTAL";
    const MF=mfOf(c),opts=porMenuOptions().filter(o=>!MF.length||MF.includes(o.id)),nAlc=opts.filter(o=>!o.zero).length;
    const G=areGdpr(c);   /* 1 = PDF-ul din portal are articolul despre date, deci portalul întreabă și de poze */
    const doc={v:1,gdpr:G?1:0,updatedAt:new Date().toISOString(),
      ev:{dataEv:c.dataEv||"",oraEv:c.oraEv||"",locatie:tcase(c.locatie||""),invitati:String(c.invitati||""),pachet:tcase(c.obiect||""),pret:String(c.pret||""),moneda:c.moneda==="EURO"?"€":"RON",unitate:isTotal?"total":"/ persoană",tva:c.c9===true?["Preț fix, cu băuturile incluse",tvaTxt(c)].filter(Boolean).join(" · "):tvaTxt(c),ore:c.ore||"",avans:String(c.avans||""),avansPrimit:c.avansPlatit?{suma:String(c.avansSuma||c.avans||""),moneda:(c.avansMoneda||payCur(c)),data:c.avansPlatitLa||""}:null,monedaAvans:c.monedaAvans==="EURO"?"EUR":"RON",dataRest:c.dataRest||"",plata:c.plata||""},
      client:{nume:tcase(c.nume||""),prenume:tcase(String(c.nume||"").trim().split(/\s+/).slice(-1)[0]||"")},
      firma:{nume:F0.nume,iban:F0.iban,banca:F0.banca,tel:"0743 785 655"},
      oferte:MF.length||c.c9===true?[{t:"Site-ul Cocktail Philosophy",u:"https://cocktailphilosophy.ro/"}]:[{t:"Meniul 2026",u:"https://cocktailphilosophy.ro/meniu/"},(pachetTip(c)===PACH_BAR||pachetTip(c)===PACH_NEG&&c.unitate==="TOTAL")?{t:"Oferta pachet barmani",u:"https://cocktailphilosophy.ro/oferte/#pachet-barmani"}:{t:"Oferta All you can drink",u:"https://cocktailphilosophy.ro/oferte/#all-inclusive"}],
      menuOpts:opts,menuFix:MF.length>0,
      menuMin:MF.length?1:menuLim(F0).min,menuMax:MF.length?Math.max(1,nAlc):menuLim(F0).max,doarMeniu:!!c.doarMeniu,
      pay:null,
      pdf};
    if(semnat){delete doc.pdf;delete doc.gdpr}
    /* meniul stabilit cu clientul e deja ales, dacă el n-a ales altceva */
    if(MF.length&&!(vr.menuIds||[]).length)doc.resp={menuIds:opts.map(o=>o.id),menu:opts.map(o=>o.name),menuAt:new Date().toISOString()};
    await F.fs.doc(`portal/${tok}`).set(doc,{merge:true});
    /* datele din care s-a făcut PDF-ul trimis clientului: varianta semnată se face din ele, nu din ce s-a schimbat între timp */
    const pc=pdf?{portalC:pdfDate(c,F0)}:{};
    if(!c.portalTok||pdf){await F.fs.doc(`${F.base}/contracte/${c.id}`).update({...pc,...(c.portalTok?{}:{portalTok:tok})});c.portalTok=tok;if(pdf)c.portalC=pc.portalC}
    if(semnat)toast("Portalul e actualizat. Contractul din el rămâne cel semnat de client.");
    else if(quiet)toast(pdf?"Contractul a fost salvat și portalul clientului e actualizat.":"Contractul a fost salvat. Portalul e actualizat, dar fără PDF-ul contractului (prea mare).");
    else toast(pdf?"Portalul e gata. Trimite linkul clientului.":"Portalul e gata, dar fără PDF-ul contractului (prea mare).");
  }catch(e){console.warn(e);toast((quiet?"Contractul e salvat, dar portalul nu s-a actualizat. Apasă „Actualizează portalul”. ":"")+(e&&e.msg||(e&&e.code==="permission-denied"?"Nu am drept să creez portalul. Adaugă regulile noi în Firebase (portal).":"Nu am putut crea portalul. Verifică internetul.")))}
  finally{delete POR.busy[c.id];if(!quiet||mode==="list")render()}
}
async function portalRefresh(c,quiet){
  if(!c.portalTok)return;
  try{const d=await F.fs.doc(`portal/${c.portalTok}`).get();if(!d.exists)return;const r=(d.data()||{}).resp||{};
    const nr={seenAt:r.seenAt||"",menu:r.menu||[],menuIds:r.menuIds||[],obs:r.obs||"",signedAt:r.signedAt||"",nume:r.nume||"",det:r.det||null,...(r.foto?{foto:r.foto}:{})};
    if(JSON.stringify(nr)!==JSON.stringify(c.portalResp||{})){
      const was=c.portalResp||{};await F.fs.doc(`${F.base}/contracte/${c.id}`).set({portalResp:nr},{merge:true});
      if(nr.signedAt&&!was.signedAt)toast(`${tcase(surname(c.nume))} a semnat contractul în portal ✓`);
      else if(nr.menu.length&&!(was.menu||[]).length)toast(`${tcase(surname(c.nume))} a ales meniul în portal.`);
      else if(nr.det&&nr.det.by==="client"&&nr.det.at!==((was.det||{}).at))toast(`${tcase(surname(c.nume))} a completat detalii despre eveniment.`);
    }else if(!quiet)toast("Nimic nou în portal.");
  }catch(e){if(!quiet)toast("Nu am putut citi portalul.")}
}
function portalAuto(){let n=0;const t=today();list.forEach(c=>{if(n<12&&c.portalTok&&(!c.portalSaved||(c.dataEv||"")>=t)&&!POR.seen[c.id]){POR.seen[c.id]=1;n++;portalRefresh(c,true)}})}
/* aplicația rămasă deschisă pe telefon: la revenire (cel mult o dată la 10 minute) citește din nou ce a scris clientul */
let porAt=Date.now();
document.addEventListener("visibilitychange",()=>{if(document.visibilityState!=="visible"||Date.now()-porAt<6e5)return;porAt=Date.now();POR.seen={};portalAuto()});
async function portalSaveSigned(c,btn){
  if(btn){btn.disabled=true;btn.textContent="Se pregătește contractul semnat…"}
  try{const d=await F.fs.doc(`portal/${c.portalTok}`).get(),pd=d.data()||{},r=pd.resp||{};
    if(!r.sig||!r.signedAt)throw {msg:"Clientul nu a semnat încă în portal."};
    const at=new Date(r.signedAt),ats=`${String(at.getDate()).padStart(2,"0")}.${String(at.getMonth()+1).padStart(2,"0")}.${at.getFullYear()} ${String(at.getHours()).padStart(2,"0")}:${String(at.getMinutes()).padStart(2,"0")}`;
    const blob=await pdfBlob({...dinPdf(c),gdpr:!!pd.gdpr,faraGdpr:!pd.gdpr,clientSig:{img:r.sig,nume:r.nume||c.nume,at:ats,foto:r.foto||""}});
    const file=new File([blob],"contract_semnat.pdf",{type:"application/pdf"});
    await uploadSigned(c,{files:[file],closest:()=>null,value:""});
    await F.fs.doc(`${F.base}/contracte/${c.id}`).set({portalSaved:true,gdpr:!!pd.gdpr},{merge:true});
  }catch(e){console.warn(e);toast(e&&e.msg||"Nu am putut salva contractul semnat.");if(btn&&document.contains(btn)){btn.disabled=false;btn.textContent="Salvează contractul semnat în Drive"}}
}
/* ---------- Detaliile evenimentului (aceleași întrebări ca în portal, din detalii.js) ---------- */
const DT=window.CPDet;
const detOf=c=>DT?DT.nou(c.det||null,(c.portalResp&&c.portalResp.det)||null):null;
const zileLa=iso=>{if(!iso)return 99;const a=new Date(today()+"T12:00:00"),b=new Date(iso+"T12:00:00");return Math.round((b-a)/864e5)};
function detRow(c){if(!DT)return "";
  const d=detOf(c)||{},pr=DT.progres(d),z=zileLa(c.dataEv),viit=z>=0;
  const red=viit&&z<=4&&!pr.complet,L=DT.rinduri(d);
  let h=`<div class="ct-b"><button class="ct-chip ${pr.complet?"on":red?"dt-red":""}" data-det="${c.id}">${pr.complet?"✓ ":""}Detalii: ${pr.gata}/${pr.total}${d.by==="client"?" · de la client":""}</button>
    <button class="btn" data-det="${c.id}">Detalii eveniment</button>`;
  if(viit&&z<=7&&!pr.complet&&c.portalTok)h+=`<button class="btn${red?" primary":""}" data-detwa="${c.id}">Reamintește pe WhatsApp</button>`;
  h+=`</div>`;
  if(L.length)h+=`<details class="ct-m"><summary>Ce știm până acum</summary><ul class="dt-sum">${L.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></details>`;
  return h}
function detMsg(c){const pr=DT.progres(detOf(c)||{}),t=DT.termen(c.dataEv),ex=pr.lipsa.slice(0,3).map(x=>x.toLowerCase()).join(", ");
  return `Bună ziua! Ca să pregătim barul pentru evenimentul din ${shortDate(c.dataEv)}, ne mai trebuie câteva detalii${ex?` (${ex})`:""}. Le puteți completa aici${t&&t>=today()?`, până pe ${shortDate(t)}`:""}: ${porLink(c)}\nDurează 2 minute. Mulțumim! Cocktail Philosophy`}
function viewDet(){const c=cur,d=detOf(c)||{},pr=DT.progres(d);
  return `<div class="st-top"><div><p class="ev-sub">Detalii eveniment · ${esc(c.nume||"")}</p><p class="ev-file">${esc(shortDate(c.dataEv))}${c.locatie?" · "+esc(c.locatie):""} · ${pr.gata} din ${pr.total} completate${d.at?` · ultima modificare ${esc(shortDate(String(d.at).slice(0,10)))}, de ${d.by==="client"?"client":"tine"}`:""}.
    ${c.portalTok?"Clientul vede și completează aceleași întrebări în portal.":"Clientul le vede în portal după ce îi faci linkul."}</p></div>
    <div class="st-acts"><button class="btn" data-c="back">Înapoi</button></div></div>
    <div class="dt-box" id="dtBox">${DT.formHTML(d,esc,{})}</div>
    <div class="st-save"><button class="btn primary" data-c="savedet">Salvează detaliile</button></div>`}
async function saveDet(){const box=$("#dtBox");if(!box)return;const c=cur,d={...DT.citeste(box),at:new Date().toISOString(),by:"paul"};
  try{await F.fs.doc(`${F.base}/contracte/${c.id}`).set({det:d},{merge:true});
    if(c.portalTok)await F.fs.doc(`portal/${c.portalTok}`).set({resp:{det:d}},{merge:true}).catch(()=>toast("Detaliile sunt salvate, dar portalul nu s-a actualizat. Apasă „Actualizează portalul”."));
    const o=list.find(x=>x.id===c.id);if(o)o.det=d;mode="list";cur=null;render();toast("Detaliile au fost salvate.")}
  catch(e){toast("Nu am putut salva detaliile. Verifică internetul.")}}
function porMsg(c){if(c.doarMeniu)return `Bună ziua! Aici puteți alege cocktailurile pentru evenimentul din ${shortDate(c.dataEv)}: ${porLink(c)}\nMulțumim! Cocktail Philosophy`;if(mfOf(c).length)return `Bună ziua! Aici găsiți tot pentru evenimentul din ${shortDate(c.dataEv)}: contractul de semnat online, meniul de cocktailuri deja stabilit și datele pentru avans: ${porLink(c)}\nMulțumim! Cocktail Philosophy`;return `Bună ziua! Aici găsiți tot pentru evenimentul din ${shortDate(c.dataEv)}: oferta, alegerea cocktailurilor, contractul de semnat online și plata avansului: ${porLink(c)}\nMulțumim! Cocktail Philosophy`}

/* ---------- Avans cu cardul (Revolut prin Make) ---------- */
const PAY={busy:{},checked:{}};
const payAmount=c=>{const v=String(c.avans||"").trim().replace(/\s/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",",".");const n=Number(v);return isFinite(n)&&n>0?Math.round(n*100):0};
const payCur=c=>c.monedaAvans==="EURO"?"EUR":"RON";
const telWa=t=>{let d=String(t||"").replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);if(d.startsWith("0"))d="4"+d;return d};
function payRow(c){
  if(c.avansPlatit){return c.avansCard?`<div class="ct-m">💳 Avans plătit cu cardul${c.avansPlatitLa?" · "+esc(shortDate(c.avansPlatitLa)):""}</div>`:""}
  if(!payAmount(c))return "";
  if(PAY.busy[c.id])return `<div class="ct-b"><button class="btn" disabled>Se pregătește linkul…</button></div>`;
  const o=c.payOrder;
  if(o&&o.url)return `<div class="ct-b"><button class="btn primary" data-paywa="${c.id}">Trimite linkul de plată pe WhatsApp</button><button class="btn" data-paycp="${c.id}">Copiază linkul</button><button class="btn" data-paychk="${c.id}">Verifică plata</button></div>
    <div class="ct-m">Link de plată creat ${esc(shortDate(String(o.at||"").slice(0,10)))} · ${esc(c.avans)} ${esc(c.monedaAvans)}. Când clientul plătește, avansul se bifează singur.</div>`;
  return `<div class="ct-b"><button class="btn" data-paynew="${c.id}">💳 Link de plată avans (${esc(c.avans)} ${esc(c.monedaAvans)})</button></div>`;
}
/* ---------- Recepția avansului: suma, data și cum s-a plătit ---------- */
const RCV={f:null,undo:null};
const MET=[["transfer","Transfer bancar"],["numerar","Numerar"],["card","Card"]];
function rcvRow(c){
  if(c.avansPlatit){const met=(MET.find(m=>m[0]===(c.avansMet||(c.avansCard?"card":"")))||[])[1];
    return `<div class="ct-b"><span class="ct-chip on">✓ Avans primit${c.avansSuma||c.avans?`: ${esc(c.avansSuma||c.avans)} ${esc(c.avansMoneda||payCur(c))}`:""}${c.avansPlatitLa?" · "+esc(shortDate(c.avansPlatitLa)):""}${met?" · "+esc(met.toLowerCase()):""}</span>`+
      (RCV.undo===c.id?`<button class="btn" data-rcvundo="${c.id}" data-ok="1">Sigur? Anulează recepția</button><button class="btn" data-rcvundo="">Renunță</button>`:`<button class="btn" data-rcvundo="${c.id}">Anulează</button>`)+`</div>`}
  const o=RCV.f&&RCV.f.id===c.id?RCV.f:null;
  if(!o)return `<div class="ct-b"><button class="btn primary" data-rcv="${c.id}">💰 Recepție avans${c.avans?` (${esc(c.avans)} ${esc(payCur(c))})`:""}</button></div>`;
  return `<div class="st-meta ct-rcv"><label>Suma primită<input data-rv="suma" inputmode="decimal" value="${esc(o.suma)}"></label>
    <label>Moneda<select data-rv="moneda">${["RON","EUR"].map(m=>`<option${o.moneda===m?" selected":""}>${m}</option>`).join("")}</select></label>
    <label>Data<input type="date" data-rv="data" value="${esc(o.data)}"></label>
    <label>Cum a plătit<select data-rv="met">${MET.map(([k,n])=>`<option value="${k}"${o.met===k?" selected":""}>${n}</option>`).join("")}</select></label></div>
    <div class="ct-b"><button class="btn primary" data-rcvok="${c.id}">Salvează avansul primit</button><button class="btn" data-rcv="">Renunță</button></div>`;
}
async function rcvSave(c){
  const g=k=>{const i=V.querySelector(`[data-rv=${k}]`);return i?i.value.trim():""};
  const suma=g("suma").replace(/\s/g,""),n=Number(suma.replace(/\.(?=\d{3}(\D|$))/g,"").replace(",","."));
  if(!(isFinite(n)&&n>0))return toast("Scrie suma primită.");
  const upd={avansPlatit:true,avansSuma:suma,avansMoneda:g("moneda")||"RON",avansPlatitLa:g("data")||today(),avansMet:g("met")||"transfer"};upd.avansCard=upd.avansMet==="card";
  try{await F.fs.doc(`${F.base}/contracte/${c.id}`).set(upd,{merge:true});RCV.f=null;Object.assign(c,upd);
    toast(`Avansul de la ${tcase(surname(c.nume))} e notat ✓ Îl găsești și la Bani.`);render();
    if(c.portalTok&&c.dataEv)portalPublish(c,true)}
  catch(e){toast("Nu am putut salva avansul. Verifică internetul.")}
}
/* ---------- Facturare SmartBill (prin scenariul Make „Factură SmartBill”) ---------- */
const INV={busy:{},arm:{}};
const cnum=v=>{const n=Number(String(v||"").trim().replace(/\s/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",","."));return isFinite(n)&&n>0?n:0};
function invTotal(c){const p=cnum(c.pret);if(!p)return 0;return c.unitate==="TOTAL"?p:p*cnum(c.invitati)}
function invAvans(c){return cnum(c.avans)}
function invRow(c){
  const hook=(firma&&firma.invHook||"").trim();if(!hook)return "";
  const A=c.invAvans,Fi=c.invFinal,tot=invTotal(c),av=invAvans(c),cur=c.moneda==="EURO"?"EUR":"RON",avCur=c.monedaAvans==="EURO"?"EUR":"RON";
  const done=x=>`🧾 ${esc(x.series||"")} ${esc(x.number||"")}${x.draft?" (ciornă)":""} · ${esc(shortDate(String(x.at||"").slice(0,10)))}`;
  if(INV.busy[c.id])return `<div class="ct-b"><button class="btn" disabled>Se emite factura…</button></div>`;
  let h=`<div class="ct-b">`;
  if(A)h+=`<span class="ct-chip on">Avans: ${done(A)}</span>`;else if(av)h+=`<button class="btn" data-inv="avans" data-id="${c.id}">${INV.arm[c.id+"avans"]?"Sigur? Emite factura de avans":`🧾 Factură avans ${esc(String(av))} ${avCur}`}</button>`;
  if(Fi)h+=`<span class="ct-chip on">Finală: ${done(Fi)}</span>`;else if(tot){const sub=(A||c.avansPlatit)&&avCur===cur;h+=`<button class="btn" data-inv="final" data-id="${c.id}">${INV.arm[c.id+"final"]?"Sigur? Emite factura finală":`🧾 Factură ${sub?"rest":"finală"} ${esc(String(Math.round((tot-(sub?av:0))*100)/100))} ${cur}`}</button>`}
  return h+`</div>`}
async function invNew(c,kind){
  const hook=(firma&&firma.invHook||"").trim();INV.busy[c.id]=true;render();
  try{const cur=c.moneda==="EURO"?"EUR":"RON",avCur=c.monedaAvans==="EURO"?"EUR":"RON",tot=invTotal(c),av=invAvans(c);
    const withAv=kind==="final"&&(c.invAvans||c.avansPlatit)&&avCur===cur;
    const amount=kind==="avans"?av:Math.round((tot-(withAv?av:0))*100)/100,currency=kind==="avans"?avCur:cur;
    const evd=shortDate(c.dataEv),loc=tcase(c.locatie||"");
    const product=kind==="avans"?`Avans servicii bar cocktail - eveniment ${evd}${loc?", "+loc:""}`:`Servicii bar cocktail - eveniment ${evd}${loc?", "+loc:""}${withAv?" (rest de plată după avans)":""}`;
    const adr=[c.strada&&("Str. "+tcase(c.strada)),c.nr&&("nr. "+c.nr),c.bl&&("bl. "+c.bl),c.sc&&("sc. "+c.sc),c.et&&("et. "+c.et),c.ap&&("ap. "+c.ap)].filter(Boolean).join(", ");
    const vat=(firma.sbTva||"neplatitor").trim(),draft=(firma.sbDraft||"da")!=="nu";
    const r=await fetch(hook,{method:"POST",body:new URLSearchParams({action:"invoice",kind,ref:c.id,cif:String(firma.cui||"").replace(/\D/g,""),series:(firma.sbSerie||"").trim(),draft:draft?"true":"false",
      issueDate:today(),client_name:tcase(c.nume||""),client_cnp:c.cnp||"",client_address:adr,client_city:tcase(c.localitate||""),client_county:tcase(c.judet||""),client_phone:c.tel||"",
      product,amount:String(amount),currency,vat,taxIncluded:c.tva==="cu TVA inclus"||vat==="neplatitor"?"true":"false",mentions:`Contract din ${shortDate(c.dataContract)}`})});
    const t=await r.text();let j=null;try{j=JSON.parse(t)}catch(e){}
    if(!r.ok||!j||j.errorText||!j.number)throw {msg:"SmartBill a refuzat factura"+(j&&j.errorText?": "+j.errorText:". Verifică scenariul „Factură SmartBill” din Make.")};
    const x={series:j.series||"",number:String(j.number),draft,amount,currency,at:new Date().toISOString()};
    await F.fs.doc(`${F.base}/contracte/${c.id}`).set({[kind==="avans"?"invAvans":"invFinal"]:x},{merge:true});
    toast(draft?`Factura e creată ca ciornă în SmartBill (${x.series} ${x.number}). O verifici și o emiți de acolo.`:`Factura ${x.series} ${x.number} e emisă în SmartBill.`)}
  catch(e){console.warn(e);toast(e&&e.msg||"Nu am putut emite factura. Verifică internetul.")}
  finally{delete INV.busy[c.id];render()}}
async function payCall(params){
  const hook=(firma&&firma.payHook||"").trim();
  if(!/^https:\/\/hook\.[a-z0-9]+\.make\.com\//.test(hook))throw {msg:"Lipsește adresa webhook-ului pentru plăți. Pune-o la Datele firmei → Plata avansului cu cardul."};
  const r=await fetch(hook,{method:"POST",body:new URLSearchParams(params)});
  const t=await r.text();let j=null;try{j=JSON.parse(t)}catch(e){}
  if(!r.ok||!j)throw {msg:"Revolut nu a răspuns cum trebuie. Verifică scenariul „Avans Revolut” din Make."};
  return j;
}
async function payNew(c){
  PAY.busy[c.id]=true;render();
  try{const evd=shortDate(c.dataEv),j=await payCall({action:"create",ref:c.id,amount:String(payAmount(c)),currency:payCur(c),
      description:`Avans Cocktail Philosophy · eveniment ${evd}${c.locatie?" · "+tcase(c.locatie):""}`});
    const url=j.checkout_url||j.url,id=j.id||j.order_id;if(!url||!id)throw {msg:"Revolut nu a dat linkul de plată."};
    const payOrder={id,url,at:new Date().toISOString()};
    await F.fs.doc(`${F.base}/contracte/${c.id}`).set({payOrder},{merge:true});c.payOrder=payOrder;toast("Linkul de plată e gata. Trimite-l clientului.")}
  catch(e){console.warn(e);toast(e&&e.msg||"Nu am putut crea linkul de plată.")}
  finally{delete PAY.busy[c.id];render()}
}
function payMsg(c){return `Bună ziua! Pentru rezervarea datei de ${shortDate(c.dataEv)}, avansul de ${c.avans} ${c.monedaAvans==="EURO"?"EUR":"RON"} se poate plăti cu cardul aici: ${c.payOrder.url}\nMulțumim! Cocktail Philosophy`}
async function payCheck(c,quiet){
  if(!c.payOrder||!c.payOrder.id||c.avansPlatit)return;
  try{const j=await payCall({action:"status",order:c.payOrder.id}),st=String(j.state||"").toLowerCase();
    if(st==="completed"){await F.fs.doc(`${F.base}/contracte/${c.id}`).set({avansPlatit:true,avansCard:true,avansPlatitLa:today()},{merge:true});toast(`Avansul de la ${tcase(surname(c.nume))} a fost plătit cu cardul ✓`)}
    else if(!quiet)toast(st==="pending"?"Clientul nu a plătit încă.":st==="authorised"||st==="processing"?"Plata e în curs de procesare.":"Plata nu e finalizată ("+(st||"necunoscut")+").")}
  catch(e){if(!quiet)toast(e&&e.msg||"Nu am putut verifica plata.")}
}
function payAuto(){if(!(firma&&firma.payHook))return;let n=0;list.forEach(c=>{if(n<6&&c.payOrder&&c.payOrder.id&&!c.avansPlatit&&!PAY.checked[c.id]){PAY.checked[c.id]=1;n++;payCheck(c,true)}})}

/* ---------- Postare Instagram + Facebook ---------- */
const SOC={mode:"foto",img:null,name:"",ratio:"45",pos:0.5,caption:"",busy:false,arm:false,msg:"",ai:false,aiMsg:"",ctx:"",
  when:"now",at:"",coada:null,postate:[],subQ:null,idei:null,ideiBusy:false,ideiMsg:"",ideiOpen:false,del:null};
const socModes=()=>`<div class="ct-b soc-m">${[["foto","📷 Poză · Instagram + Facebook"],["video","🎬 Video · TikTok"]].map(([k,l])=>`<button class="ct-chip ${SOC.mode===k?"on":""}" data-sm="${k}">${l}</button>`).join("")}</div>`;
const SOC_TPL=()=>{const t=today(),ev=list.filter(c=>c.dataEv&&c.dataEv<=t).sort((a,b)=>String(b.dataEv).localeCompare(a.dataEv))[0];
  const loc=ev&&ev.locatie?tcase(ev.locatie):"";
  return `${loc?`Seară frumoasă la ${loc}! `:""}Barul gata, garniturile la locul lor, zâmbetul la fel. 🍊
Cocktailuri gândite de noi, cu siropuri făcute în casă și garnituri alese una câte una.
Tu te distrezi, noi ne ocupăm de bar. 🍸

Ai un eveniment în plan? Scrie-ne pe WhatsApp: 0743 785 655

#cocktailphilosophy #barmobil #cocktailbar #evenimentesibiu #nuntasibiu #barman #cocktails #mixology #sibiu`};
const SOC_R={"45":4/5,"11":1,"169":1.91};
function socDims(){const im=SOC.img;if(!im)return null;const r=SOC_R[SOC.ratio],W=im.naturalWidth,H=im.naturalHeight;
  let cw=W,ch=Math.round(W/r);if(ch>H){ch=H;cw=Math.round(H*r)}
  const sx=Math.round((W-cw)*(cw<W?SOC.pos:0.5)),sy=Math.round((H-ch)*(ch<H?SOC.pos:0.5));return {sx,sy,cw,ch}}
function viewSocial(){
  if(SOC.mode==="video")return socModes()+viewVid();
  const hook=(firma&&firma.socialHook||"").trim();
  let h=socModes()+`<div class="st-top"><div><p class="ev-sub">Postează pe Instagram + Facebook</p><p class="ev-file">Alegi poza, verifici textul, apeși Postează. Apare pe Instagram și pe pagina de Facebook în 1–2 minute.</p></div></div>`;
  if(!hook)h+=`<div class="ev-alert">Lipsește adresa webhook-ului din Make. Pune-o la <b>Datele firmei → Instagram și Facebook</b>.</div>`;
  h+=`<div class="st-ai"><label class="btn primary ct-up">${SOC.img?"Altă poză":"Alege poza (galerie sau cameră)"}<input type="file" accept="image/*" id="socFile" hidden></label>`;
  if(SOC.img){const d=socDims(),canMove=d&&(d.cw<SOC.img.naturalWidth||d.ch<SOC.img.naturalHeight);
    h+=`<div class="ct-b soc-r">${[["45","Portret 4:5"],["11","Pătrat"],["169","Lat"]].map(([k,l])=>`<button class="ct-chip ${SOC.ratio===k?"on":""}" data-sr="${k}">${l}</button>`).join("")}</div>
      <canvas id="socCv" class="soc-cv"></canvas>
      ${canMove?`<label class="ct-full">Încadrare (mută poza)<input type="range" id="socPos" min="0" max="100" value="${Math.round(SOC.pos*100)}"></label>`:""}`}
  h+=`</div>${SOC.img?`<label class="ct-full">Ceva anume despre poză? (opțional: tipul evenimentului, locația, cocktailul)<input id="socCtx" value="${esc(SOC.ctx)}" placeholder="ex: nunta Ioanei și a lui Vlad la Montana, cocktailul Harmony"></label>`:""}
    <label class="ct-full">Textul postării${SOC.ai?" · scriu textul după poză…":""}<textarea id="socTxt" rows="9"${SOC.ai?" disabled":""}>${esc(SOC.caption||SOC_TPL())}</textarea></label>
    ${SOC.aiMsg?`<p class="ev-alert ct-msg">${esc(SOC.aiMsg)}</p>`:""}
    <div class="ct-b">${SOC.img?`<button class="btn primary" data-c="socai"${SOC.ai?" disabled":""}>✨ ${SOC.caption&&SOC.caption!==SOC_TPL()?"Alt text după poză":"Scrie textul după poză"}</button>`:""}<button class="btn" data-c="soctpl">Pune textul gata scris</button></div>
    <div class="vid-opt soc-when"><label><input type="radio" name="socWhen" value="now"${SOC.when!=="plan"?" checked":""}> Acum</label><label><input type="radio" name="socWhen" value="plan"${SOC.when==="plan"?" checked":""}> Programează</label>${SOC.when==="plan"?`<input type="datetime-local" id="socAt" value="${esc(SOC.at||socDefAt())}" min="${socLocal(Date.now()+5*60e3)}">`:""}</div>
    ${SOC.when==="plan"?`<p class="ev-file">Se publică singură la ora aleasă, și dacă telefonul e închis. Orele bune: seara între 19 și 21, în weekend și la prânz.</p>`:""}
    ${SOC.msg?`<p class="ev-alert ct-msg">${esc(SOC.msg)}</p>`:""}
    <div class="st-save"><button class="btn primary" data-c="socpost"${!SOC.img||!hook||SOC.busy||SOC.ai?" disabled":""}>${socBtnTxt()}</button></div>`;
  return h+socCoadaHTML()+socIdeiHTML();
}
function drawSoc(){const cv=$("#socCv"),d=socDims();if(!cv||!d)return;const w=1080,hh=Math.round(w*d.ch/d.cw);cv.width=w;cv.height=hh;
  cv.getContext("2d").drawImage(SOC.img,d.sx,d.sy,d.cw,d.ch,0,0,w,hh)}
function socLoad(fl){const u=URL.createObjectURL(fl),im=new Image();im.onload=()=>{SOC.img=im;SOC.name=fl.name;SOC.pos=0.5;SOC.arm=false;SOC.msg="";
    SOC.ratio=im.naturalWidth/im.naturalHeight>1.3?"169":im.naturalWidth/im.naturalHeight>0.95?"11":"45";socRender();socAI(false)};
  im.onerror=()=>toast("Nu am putut deschide poza. Încearcă alt fișier (JPG sau PNG).");im.src=u}
async function socPost(btn){
  const hook=(firma&&firma.socialHook||"").trim(),txt=($("#socTxt").value||"").trim();SOC.caption=txt;
  if(!/^https:\/\/hook\.[a-z0-9]+\.make\.com\//.test(hook)){toast("Adresa webhook-ului din Make nu pare corectă.");return}
  if(!txt){toast("Scrie un text pentru postare.");return}
  if(!SOC.arm){SOC.arm=true;socRender();return}
  SOC.busy=true;SOC.arm=false;socRender();
  try{const cv=$("#socCv");let q=0.9,blob=await new Promise(r=>cv.toBlob(r,"image/jpeg",q));
    while(blob.size>7.5e6&&q>0.5){q-=0.1;blob=await new Promise(r=>cv.toBlob(r,"image/jpeg",q))}
    const fd=new FormData(),id=today()+"_"+Date.now().toString(36);fd.append("id",id);fd.append("caption",txt);fd.append("photo",blob,id+".jpg");
    const r=await fetch(hook,{method:"POST",body:fd});if(!r.ok)throw new Error(r.status);
    SOC.img=null;SOC.caption="";SOC.msg="";SOC.busy=false;socRender();toast("Trimis! Apare pe Instagram și Facebook în 1–2 minute.");
  }catch(e){console.warn(e);SOC.busy=false;SOC.msg="Nu am putut trimite poza. Verifică internetul și că scenariul din Make e pornit, apoi încearcă din nou.";socRender()}
}

function socEvent(){const t=today();return list.filter(c=>c.dataEv&&c.dataEv<=t).sort((a,b)=>String(b.dataEv).localeCompare(a.dataEv))[0]||null}
function socPrompt(){
  const ev=socEvent(),loc=ev&&ev.locatie?tcase(ev.locatie):"",d=ev?shortDate(ev.dataEv):"",inv=ev&&ev.invitati?String(ev.invitati):"";
  const menu=ev&&ev.portalResp&&ev.portalResp.menu&&ev.portalResp.menu.length?ev.portalResp.menu.join(", "):"";
  return `Ești social media managerul Cocktail Philosophy, un bar mobil de cocktailuri pentru evenimente din Sibiu (nunți, petreceri private, evenimente corporate).
Primești o poză făcută la un eveniment. Scrie textul pentru o postare pe Instagram și Facebook, în limba română, potrivit EXACT cu ce se vede în poză (cocktailuri, barul, garniturile, oamenii, atmosfera, locul, lumina).

Stilul: jucăuș dar profesionist, cald, uman, deloc plictisitor. 2–4 propoziții scurte, cu 1–3 emoji potrivite. Variază începutul, nu începe mereu la fel.
Reguli:
- Nu inventa nume de oameni și nu spune cine sunt persoanele din poză. Nu da prețuri.
- Nu pomeni flori comestibile. Siropurile sunt „făcute în casă” (nu „de mână”).
- Poți folosi, dacă se potrivește, sloganul: „Tu te distrezi, noi ne ocupăm de bar.”
- Încheie cu un rând separat: „Ai un eveniment în plan? Scrie-ne pe WhatsApp: 0743 785 655”
- Apoi un rând cu 8–12 hashtag-uri relevante pentru poză, mereu cu #cocktailphilosophy și câteva locale (#sibiu, #evenimentesibiu, #nuntasibiu dacă pare nuntă).
${loc?`Context: evenimentul cel mai recent a fost la ${loc}${d?" pe "+d:""}${inv?", cu "+inv+" invitați":""}. Pomenește locația doar dacă poza pare de acolo.`:""}
${menu?`Cocktailurile din meniul evenimentului: ${menu}. Numește unul doar dacă se potrivește cu ce se vede.`:""}
${SOC.ctx?`Detalii de la Paul despre poză: ${SOC.ctx}`:""}
Răspunde DOAR cu JSON: {"text":"textul complet al postării, cu rânduri noi ca \\n"}`;
}
async function socAI(again){
  const X=window.__cpAI;if(!SOC.img)return;
  if(!X||!X.ready()){SOC.aiMsg="Textul automat nu e disponibil acum. Folosește textul gata scris.";socRender();return}
  const cur=(($("#socTxt")||{}).value||"").trim();
  if(!again&&cur&&cur!==SOC_TPL().trim()&&SOC.caption&&SOC.caption.trim()!==SOC_TPL().trim())return;
  SOC.ai=true;SOC.aiMsg="";SOC.arm=false;socRender();
  try{SOC.caption=await aiCaption(SOC.img,socPrompt(),again);SOC.aiMsg=""}
  catch(e){SOC.aiMsg=aiErrMsg(e,"poză")}
  finally{SOC.ai=false;socRender()}
}
async function aiCaption(src,prompt,again){
  const X=window.__cpAI,s=Math.min(1,1280/Math.max(src.naturalWidth||src.width,src.naturalHeight||src.height)),cv=document.createElement("canvas");
  cv.width=Math.round((src.naturalWidth||src.width)*s);cv.height=Math.round((src.naturalHeight||src.height)*s);cv.getContext("2d").drawImage(src,0,0,cv.width,cv.height);
  const part={inlineData:{data:cv.toDataURL("image/jpeg",0.85).split(",")[1],mimeType:"image/jpeg"}};
  const {aiM,ai}=await X.loadAI();let res,last;
  for(const m of X.models){try{const model=aiM.getGenerativeModel(ai,{model:m,generationConfig:{responseMimeType:"application/json",temperature:again?1:0.8}});res=await model.generateContent([prompt,part]);break}
    catch(e){last=e;if(!/not.?found|404|unsupported|is not available|invalid.*model/i.test(String(e&&e.message)))throw e}}
  if(!res)throw last;
  let t=res.response.text();try{const j=JSON.parse(t.replace(/^```(json)?|```$/g,"").trim());t=j.text||t}catch(e){}
  t=String(t).replace(/\\n/g,"\n").trim();if(!t)throw new Error("gol");return t}
function aiErrMsg(e,what){console.warn(e);const X=window.__cpAI||{},raw=String(e&&(e.message||e.code)||e).replace(/https?:\/\/\S+/g,"…").replace(/^AI: Error fetching from …:?\s*/,"").replace(/\s+/g," ").slice(0,220);
  const why=X.err?X.err(e).replace("Citirea facturii nu a reușit. Încearcă din nou sau completează manual.","Textul automat nu a mers."):"";
  return `Nu am putut scrie textul după ${what}. ${why} Poți folosi textul gata scris. (detaliu: ${raw})`}

/* ---------- Postări programate ----------
   Poza (JPEG, sub 900 KB) stă în socialPoze/{id}, restul în socialCoada/{id}. Funcția postariProgramate (functions/)
   se uită la 10 minute, trimite la webhook-ul Make ce a ajuns la ora lui și mută postarea în socialPostate/{id}. */
const socLocal=ms=>{const d=new Date(ms),z=n=>String(n).padStart(2,"0");return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`};
const socDefAt=()=>{const d=new Date();d.setDate(d.getDate()+1);d.setHours([0,6].includes(d.getDay())?12:19,30,0,0);return socLocal(d.getTime())};
const socZi=ms=>{const d=new Date(ms),z=n=>String(n).padStart(2,"0");return `${["dum","lun","mar","mie","joi","vin","sâm"][d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}, ${z(d.getHours())}:${z(d.getMinutes())}`};
function socBtnTxt(){if(SOC.busy)return SOC.when==="plan"?"Se programează…":"Se trimite…";
  if(SOC.when==="plan"){const ms=new Date(SOC.at||socDefAt()).getTime();return SOC.arm?`Sigur? Apasă din nou (${socZi(ms)})`:`Programează pe ${isFinite(ms)?socZi(ms):"…"}`}
  return SOC.arm?"Sigur? Apasă din nou ca să postezi":"Postează pe Instagram + Facebook"}
function socSubscribe(){if(SOC.subQ)return;
  SOC.subQ=F.fs.collection("socialCoada").orderBy("cand").onSnapshot(s=>{SOC.coada=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(a.cand||0)-(b.cand||0));if(PV&&!PV.hidden&&SOC.mode==="foto")socRender()},
    e=>{console.warn(e);SOC.coada=[];SOC.coadaErr=e&&e.code==="permission-denied"?"Postările programate nu se pot citi: pune regulile noi în Firebase (socialCoada, socialPoze, socialPostate).":"Postările programate nu se pot încărca. Verifică internetul.";if(PV&&!PV.hidden)socRender()});
  F.fs.collection("socialPostate").orderBy("postatLa","desc").limit(5).onSnapshot(s=>{SOC.postate=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.postatLa||0)-(a.postatLa||0)).slice(0,5);if(PV&&!PV.hidden&&SOC.mode==="foto")socRender()},()=>{});
  F.fs.doc(`${F.base}/privat/socialIdei`).get().then(d=>{if(d.exists&&Array.isArray(d.data().lista))SOC.idei=d.data();if(PV&&!PV.hidden&&SOC.mode==="foto")socRender()}).catch(()=>{})}
async function socJpeg(cv,max){let q=0.88,u=cv.toDataURL("image/jpeg",q);while(u.length>max&&q>0.4){q-=0.08;u=cv.toDataURL("image/jpeg",q)}
  if(u.length>max){const c2=document.createElement("canvas"),k=Math.sqrt(max/u.length)*0.95;c2.width=Math.round(cv.width*k);c2.height=Math.round(cv.height*k);c2.getContext("2d").drawImage(cv,0,0,c2.width,c2.height);u=c2.toDataURL("image/jpeg",0.8)}
  return u.split(",")[1]}
function socMic(cv){const c=document.createElement("canvas"),k=160/cv.width;c.width=160;c.height=Math.round(cv.height*k);c.getContext("2d").drawImage(cv,0,0,c.width,c.height);return c.toDataURL("image/jpeg",0.7)}
async function socPlan(){
  const hook=(firma&&firma.socialHook||"").trim(),txt=($("#socTxt").value||"").trim();SOC.caption=txt;
  if(!/^https:\/\/hook\.[a-z0-9]+\.make\.com\//.test(hook)){toast("Adresa webhook-ului din Make nu pare corectă.");return}
  if(!txt){toast("Scrie un text pentru postare.");return}
  if(txt.length>2200){toast(`Textul are ${txt.length} de caractere. Instagram primește cel mult 2200.`);return}
  if(((txt.match(/#[\p{L}\p{N}_]+/gu)||[]).length)>30){toast("Instagram primește cel mult 30 de hashtag-uri.");return}
  const at=($("#socAt")||{}).value||SOC.at,ms=new Date(at).getTime();
  if(!isFinite(ms)){toast("Alege data și ora.");return}
  if(ms<Date.now()+2*60e3){toast("Alege o oră din viitor (măcar peste 5 minute) sau „Acum”.");return}
  SOC.at=at;if(!SOC.arm){SOC.arm=true;socRender();return}
  SOC.busy=true;SOC.arm=false;socRender();
  try{const cv=$("#socCv"),id=socLocal(ms).replace(/[T:]/g,"-")+"_"+Date.now().toString(36),img=await socJpeg(cv,900e3);
    await F.fs.doc(`socialPoze/${id}`).set({img});
    await F.fs.doc(`socialCoada/${id}`).set({cand:ms,caption:txt,hook,mic:socMic(cv),stare:"programat",incercari:0,creat:Date.now()});
    SOC.img=null;SOC.caption="";SOC.msg="";SOC.ctx="";SOC.busy=false;SOC.when="now";SOC.aiMsg="";socRender();toast(`Programată: ${socZi(ms)} ✓`);
  }catch(e){console.warn(e);SOC.busy=false;SOC.msg=e&&e.code==="permission-denied"?"Firebase nu a lăsat salvarea. Pune regulile noi (socialCoada, socialPoze, socialPostate) din src/reguli-firestore.txt.":"Nu am putut programa postarea. Verifică internetul și încearcă din nou.";socRender()}
}
async function socDel(id){try{await F.fs.doc(`socialCoada/${id}`).delete();await F.fs.doc(`socialPoze/${id}`).delete().catch(()=>{});toast("Postarea programată a fost ștearsă.")}
  catch(e){toast("Nu am putut șterge. Verifică internetul.")}}
function socCoadaHTML(){
  const c=SOC.coada,serv=c&&c.some(x=>x.stare==="programat"&&x.cand<Date.now()-30*60e3);
  let h=`<div class="soc-box"><p class="ev-sub">📅 Programate${c&&c.length?` (${c.length})`:""}</p>`;
  if(SOC.coadaErr)h+=`<div class="ev-alert">${esc(SOC.coadaErr)}</div>`;
  else if(!c)h+=`<p class="ev-file">Se încarcă…</p>`;
  else if(!c.length)h+=`<p class="ev-file">Nimic programat. Alege o poză, scrie textul și apasă „Programează”.</p>`;
  if(serv)h+=`<div class="ev-alert">Sunt postări care trebuiau publicate de peste o jumătate de oră. Verifică dacă funcția <b>postariProgramate</b> e publicată (functions/README.md).</div>`;
  (c||[]).forEach(x=>{const st=x.stare==="eroare"?`<b class="soc-err">Nu a mers${x.incercari>=3?"":`, reîncerc (${x.incercari||0}/3)`}</b>${x.err?` · ${esc(String(x.err).slice(0,120))}`:""}`:x.stare==="trimit"?"Se trimite acum…":"";
    h+=`<div class="soc-it">${x.mic?`<img src="${esc(x.mic)}" alt="">`:""}<div><b>${socZi(x.cand)}</b><p>${esc(String(x.caption||"").split("\n")[0].slice(0,110))}</p>${st?`<p class="ev-file">${st}</p>`:""}
      <div class="ct-b">${x.stare==="eroare"?`<button class="ct-chip" data-c="socretry" data-id="${esc(x.id)}">Reîncearcă</button>`:x.stare==="programat"?`<button class="ct-chip" data-c="socnow" data-id="${esc(x.id)}">Publică acum</button>`:""}
      <button class="ct-chip" data-c="socdel" data-id="${esc(x.id)}">${SOC.del===x.id?"Sigur? Apasă din nou":"Șterge"}</button></div></div></div>`});
  if(SOC.postate.length)h+=`<p class="ev-file soc-ok">Publicate recent: ${SOC.postate.map(x=>`${socZi(x.postatLa)} · ${esc(String(x.caption||"").split("\n")[0].slice(0,40))}`).join(" · ")}</p>`;
  return h+`</div>`}

/* Idei: o listă pe lună, gata scrisă, plus un plan pe 4 săptămâni făcut de AI cu evenimentele tale. */
const IDEI_LUNA={
  0:["Logodnă de sărbători? Nunta se rezervă acum: datele din vară se ocupă primele","Cocktailul lunii: rețeta pe scurt, fără alcool (dry january)","Bilanțul anului: câte evenimente, câte cocktailuri, mulțumire clienților"],
  1:["Valentine's: un cocktail pentru doi, pas cu pas","Târgurile de nunți: unde ne găsești","Cum alegi meniul de cocktailuri pentru nuntă (3 sfaturi)"],
  2:["Primăvara în pahar: cocktailuri cu fructe proaspete","Ce înseamnă „bar mobil”: ce aducem, ce nu-ți faci griji","Rezervări pentru botezuri și cununii de primăvară"],
  3:["Paște: cocktail de sărbătoare pentru masa în familie","Culisele: cum pregătim siropurile făcute în casă","Barul la cununia civilă: varianta mai mică, la fel de frumoasă"],
  4:["Începe sezonul nunților: prima nuntă a anului, în poze","Echipa: prezintă un barman (cu acordul lui)","Mocktailuri pentru invitații care nu beau alcool"],
  5:["Cocktailurile verii: răcoroase, cu gheață multă","Recenzia unui client (screenshot sau citat)","Barul la evenimente corporate: team building, lansări"],
  6:["O seară la o nuntă, în 5 poze (carusel)","Spritz, mojito, margarita: ce se cere cel mai mult vara","Ce se întâmplă la bar înainte să vină invitații (montajul)"],
  7:["Piramida de shoturi: momentul serii","Cele mai frumoase locații din Sibiu unde am fost","Ultimele date libere din sezon"],
  8:["Toamna în pahar: scorțișoară, măr, pere","Mulțumire pentru sezonul de nunți","Petreceri de firmă de final de an: rezervările încep acum"],
  9:["Halloween: cocktail fumuriu / colorat","Barul la aniversări: 18 ani, 30, 50","Culisele: garniturile, una câte una"],
  10:["Petrecerea de Crăciun a firmei: barul vine la voi (Pachetul Final de An)","Cocktailuri calde de iarnă: vin fiert, hot toddy","Ultimele date libere în decembrie"],
  11:["Cocktailul de Crăciun: rețeta noastră","Revelion: shoturi și cocktailuri pentru miezul nopții","Mulțumire pentru anul acesta + cele mai frumoase momente"]};
const IDEI_MEREU=["Rețeta unui cocktail din meniu, în 3 pași","Înainte și după: locul gol, apoi barul gata","„Știai că…”: un lucru despre gheață, citrice sau siropuri","Întrebare pentru urmăritori: ce cocktail ați vrea la nuntă?","Un moment din spatele barului (mâini, shaker, turnare)"];
function socIdeiHTML(){
  const m=new Date().getMonth(),urm=(m+1)%12,ai=SOC.idei&&SOC.idei.lista||[];
  let h=`<div class="soc-box"><div class="soc-hd"><p class="ev-sub">💡 Idei de postări</p><button class="ct-chip" data-c="socidei">${SOC.ideiOpen?"Ascunde":"Arată"}</button></div>`;
  if(!SOC.ideiOpen)return h+`<p class="ev-file">Ce să postezi luna asta, plus un plan pe 4 săptămâni făcut după evenimentele tale. „Folosește” pune textul și ziua; tu alegi poza.</p></div>`;
  const li=(k,arr)=>arr.map((t,i)=>`<li>${esc(t)} <button class="ct-chip" data-c="socidee" data-k="${k}" data-i="${i}">Folosește</button></li>`).join("");
  h+=`<p class="ev-file"><b>${MONTHS[m]}</b></p><ul class="soc-id">${li("m",IDEI_LUNA[m])}</ul><p class="ev-file"><b>Pregătește pentru ${MONTHS[urm]}</b></p><ul class="soc-id">${li("u",IDEI_LUNA[urm])}</ul><p class="ev-file"><b>Merg oricând</b></p><ul class="soc-id">${li("x",IDEI_MEREU)}</ul>`;
  h+=`<p class="ev-sub soc-ai-h">✨ Plan pe 4 săptămâni</p>`;
  if(ai.length)h+=`<ul class="soc-id soc-plan">${ai.map((x,i)=>`<li><b>${esc(x.zi?shortDate(x.zi):"")} ${esc(x.ora||"")}</b> · ${esc(x.titlu||"")}<br><span class="ev-file">${esc(x.poza?"Poza: "+x.poza:"")}</span> <button class="ct-chip" data-c="socidee" data-k="a" data-i="${i}">Folosește</button></li>`).join("")}</ul>`;
  if(SOC.ideiMsg)h+=`<p class="ev-alert ct-msg">${esc(SOC.ideiMsg)}</p>`;
  return h+`<div class="ct-b"><button class="btn primary" data-c="socideiai"${SOC.ideiBusy?" disabled":""}>${SOC.ideiBusy?"Mă gândesc…":ai.length?"Alt plan":"Fă-mi un plan"}</button></div></div>`}
function socIdeiPrompt(){
  const t=today(),ev=list.filter(c=>c.dataEv&&c.dataEv>=addDaysS(t,-21)&&c.dataEv<=addDaysS(t,35)).sort((a,b)=>String(a.dataEv).localeCompare(b.dataEv))
    .map(c=>`- ${c.dataEv}${c.dataEv<t?" (a fost)":""}: ${c.locatie?tcase(c.locatie):"locație necunoscută"}${c.invitati?", "+c.invitati+" invitați":""}`).join("\n");
  return `Ești social media managerul Cocktail Philosophy, un bar mobil de cocktailuri pentru evenimente din Sibiu (nunți, petreceri private, evenimente corporate, Pachetul Final de An pentru petrecerile de firmă).
Azi e ${t}. Fă un plan de postări pe Instagram și Facebook pentru următoarele 4 săptămâni: 8 postări (2 pe săptămână), fiecare cu o poză.
Amestecă: momente de la evenimente reale, culise (siropuri făcute în casă, garnituri, montajul barului), rețete scurte, sezonul și sărbătorile din perioada asta, oferte de sezon (fără prețuri), recenzii, întrebări pentru urmăritori.
Orele: în timpul săptămânii 19:00–20:30, în weekend 11:00–12:30. Prima postare cel mai devreme mâine.
${ev?`Evenimentele din calendar (după un eveniment, postează poze de acolo în 1–3 zile; nu inventa nume de oameni):\n${ev}`:"Nu sunt evenimente în calendar în perioada asta."}
Pentru fiecare postare scrie textul complet, în română: jucăuș dar profesionist, cald, 2–4 propoziții scurte, 1–3 emoji, apoi rândul „Ai un eveniment în plan? Scrie-ne pe WhatsApp: 0743 785 655” și un rând cu 8–12 hashtag-uri (mereu #cocktailphilosophy, plus câteva locale ca #sibiu, #evenimentesibiu). Nu da prețuri, nu pomeni flori comestibile, siropurile sunt „făcute în casă”.
Răspunde DOAR cu JSON: {"lista":[{"zi":"AAAA-LL-ZZ","ora":"HH:MM","titlu":"ideea în câteva cuvinte","poza":"ce poză să aleagă Paul","text":"textul complet, cu rânduri noi ca \\n"}]}`}
const addDaysS=(iso,n)=>{const d=new Date(iso+"T12:00:00");d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
async function socIdeiAI(){
  const X=window.__cpAI;if(!X||!X.ready()){SOC.ideiMsg="AI-ul nu e disponibil acum. Folosește ideile de mai sus.";socRender();return}
  SOC.ideiBusy=true;SOC.ideiMsg="";socRender();
  try{const {aiM,ai}=await X.loadAI();let res,last;
    for(const m of X.models){try{res=await aiM.getGenerativeModel(ai,{model:m,generationConfig:{responseMimeType:"application/json",temperature:0.9}}).generateContent(socIdeiPrompt());break}
      catch(e){last=e;if(!/not.?found|404|unsupported|is not available|invalid.*model/i.test(String(e&&e.message)))throw e}}
    if(!res)throw last;
    const j=JSON.parse(res.response.text().replace(/^```(json)?|```$/g,"").trim()),t=today();
    const lista=(Array.isArray(j.lista)?j.lista:[]).filter(x=>x&&x.text&&/^\d{4}-\d{2}-\d{2}$/.test(x.zi||"")&&x.zi>t).slice(0,12)
      .map(x=>({zi:x.zi,ora:/^\d{2}:\d{2}$/.test(x.ora||"")?x.ora:"19:30",titlu:String(x.titlu||"").slice(0,120),poza:String(x.poza||"").slice(0,200),text:String(x.text).replace(/\\n/g,"\n").slice(0,2200)}));
    if(!lista.length)throw new Error("planul a venit gol");
    SOC.idei={lista,la:Date.now()};F.fs.doc(`${F.base}/privat/socialIdei`).set(SOC.idei).catch(()=>{});
  }catch(e){SOC.ideiMsg=aiErrMsg(e,"idei").replace("Nu am putut scrie textul după idei.","Nu am putut face planul.").replace("Poți folosi textul gata scris.","Folosește ideile de mai sus.")}
  finally{SOC.ideiBusy=false;socRender()}}
function socFoloseste(k,i){
  const m=new Date().getMonth();
  if(k==="a"){const x=SOC.idei&&SOC.idei.lista[i];if(!x)return;SOC.caption=x.text;SOC.ctx=x.titlu;SOC.when="plan";SOC.at=`${x.zi}T${x.ora}`;
    toast(x.poza?`Alege poza: ${x.poza}`:"Alege poza.")}
  else{const t=(k==="m"?IDEI_LUNA[m]:k==="u"?IDEI_LUNA[(m+1)%12]:IDEI_MEREU)[i];if(!t)return;SOC.ctx=t;SOC.when="plan";if(!SOC.at)SOC.at=socDefAt();
    if(SOC.img)socAI(true);else toast("Alege poza; textul îl scriu după poză și după idee.")}
  SOC.arm=false;socRender();window.scrollTo({top:0,behavior:"smooth"})}

/* ---------- Postare video (TikTok, opțional și Reel pe Instagram) ----------
   Clipul se urcă în Drive („TikTok Cocktail Philosophy / De postat”), apoi aplicația trimite la webhook-ul Make
   doar linkul și textul. Make îl pune în coada Upload-Post (sloturi fixe) sau îl publică imediat. */
const VID={file:null,url:"",frame:null,dur:0,w:0,h:0,caption:"",ctx:"",reel:false,when:"queue",busy:false,arm:false,pct:0,msg:"",ai:false,aiMsg:"",hist:null};
const VID_TPL=()=>`Așa arată o seară cu barul nostru 🍸
Tu te distrezi, noi ne ocupăm de bar.

Ai un eveniment în plan? Scrie-ne pe WhatsApp: 0743 785 655

#cocktailphilosophy #barmobil #sibiu #evenimentesibiu #cocktails`;
const vidMB=b=>(b/1048576).toFixed(b<1048576*10?1:0).replace(".",",")+" MB";
const vidMonth=()=>today().slice(0,7);
function vidUsed(){return (VID.hist||[]).filter(x=>String(x.at||"").slice(0,7)===vidMonth()).length}
function vidLimit(){const n=parseInt((firma&&firma.ttLimit)||"",10);return n>0?n:0}
function vidHistLoad(){if(VID.hist)return;VID.hist=[];F.fs.doc(`${F.base}/privat/tiktok`).get().then(d=>{VID.hist=d.exists&&Array.isArray(d.data().items)?d.data().items:[];if(SOC.mode==="video")socRender()}).catch(()=>{})}
function vidPrompt(){
  const ev=socEvent(),loc=ev&&ev.locatie?tcase(ev.locatie):"";
  return `Ești social media managerul Cocktail Philosophy, un bar mobil de cocktailuri pentru evenimente din Sibiu (nunți, petreceri private, evenimente corporate).
Primești un cadru dintr-un clip video scurt, vertical, care se postează pe TikTok${VID.reel?" și ca Reel pe Instagram":""}. Scrie descrierea clipului, în limba română, potrivită cu ce se vede (cocktailuri, barul, barmanii, atmosfera).

Stilul TikTok: scurt și viu. Primul rând e un cârlig care te face să privești clipul până la capăt. Apoi cel mult o propoziție. 1–2 emoji.
Reguli:
- Nu inventa nume de oameni și nu spune cine sunt persoanele. Nu da prețuri.
- Nu pomeni flori comestibile. Siropurile sunt „făcute în casă”.
- Încheie cu un rând separat: „Ai un eveniment în plan? Scrie-ne pe WhatsApp: 0743 785 655”
- Apoi un rând cu 4–6 hashtag-uri, mereu cu #cocktailphilosophy și #sibiu.
${loc?`Context: evenimentul cel mai recent a fost la ${loc}. Pomenește locația doar dacă se potrivește.`:""}
${VID.ctx?`Detalii de la Paul despre clip: ${VID.ctx}`:""}
Răspunde DOAR cu JSON: {"text":"textul complet, cu rânduri noi ca \\n"}`;
}
function vidBtnTxt(){return VID.busy?(VID.pct<100?`Se urcă clipul… ${VID.pct}%`:"Se trimite…"):VID.arm?"Sigur? Apasă din nou":VID.when==="now"?"Postează acum pe TikTok":"Pune la coadă pe TikTok"}
function viewVid(){
  vidHistLoad();
  const hook=(firma&&firma.ttHook||"").trim(),lim=vidLimit(),used=vidUsed();
  let h=`<div class="st-top"><div><p class="ev-sub">Postează un clip pe TikTok</p><p class="ev-file">Alegi clipul, verifici textul și apeși „Pune la coadă”. Clipul apare singur la următorul loc liber din programul setat în Upload-Post.${lim?` Luna asta: <b>${used} din ${lim}</b> postări.`:""}</p></div></div>`;
  if(!hook)h+=`<div class="ev-alert">Lipsește adresa webhook-ului pentru TikTok. Pune-o la <b>Datele firmei → TikTok</b>.</div>`;
  if(lim&&used>=lim)h+=`<div class="ev-alert">Ai folosit toate cele ${lim} postări din luna asta. Clipurile trimise acum pot fi refuzate de Upload-Post până luna viitoare.</div>`;
  h+=gConnHTML();
  h+=`<div class="st-ai"><label class="btn primary ct-up">${VID.file?"Alt clip":"Alege clipul (galerie sau cameră)"}<input type="file" accept="video/*" id="vidFile" hidden></label>`;
  if(VID.file){
    h+=`<video id="vidPv" class="vid-pv" controls playsinline muted></video>
      <p class="ev-file">${esc(VID.file.name)} · ${vidMB(VID.file.size)}${VID.dur?` · ${Math.round(VID.dur)} s`:""}${VID.w&&VID.w>VID.h?" · <b>clipul e orizontal</b>, pe TikTok arată mai bine vertical":""}</p>
      <div class="ct-b"><button class="btn" data-c="vidclear">Renunță la clip</button></div>`}
  h+=`</div>`;
  if(VID.file)h+=`<label class="ct-full">Ceva anume despre clip? (opțional: evenimentul, locația, cocktailul)<input id="vidCtx" value="${esc(VID.ctx)}" placeholder="ex: montajul barului la Montana, cocktailul Pornstar Cuban"></label>`;
  h+=`<label class="ct-full">Textul clipului${VID.ai?" · scriu textul după clip…":""}<textarea id="vidTxt" rows="7"${VID.ai?" disabled":""}>${esc(VID.caption||VID_TPL())}</textarea></label>
    ${VID.aiMsg?`<p class="ev-alert ct-msg">${esc(VID.aiMsg)}</p>`:""}
    <div class="ct-b">${VID.file?`<button class="btn primary" data-c="vidai"${VID.ai||!VID.frame?" disabled":""}>✨ ${VID.caption&&VID.caption!==VID_TPL()?"Alt text după clip":"Scrie textul după clip"}</button>`:""}<button class="btn" data-c="vidtpl">Pune textul gata scris</button></div>
    <div class="vid-opt"><label><input type="radio" name="vidWhen" value="queue"${VID.when!=="now"?" checked":""}> La coadă (următorul loc liber)</label><label><input type="radio" name="vidWhen" value="now"${VID.when==="now"?" checked":""}> Acum</label><label><input type="checkbox" id="vidReel"${VID.reel?" checked":""}> Și ca Reel pe Instagram</label></div>
    ${VID.busy?`<div class="vid-bar"><i style="width:${VID.pct}%"></i></div>`:""}
    ${VID.msg?`<p class="ev-alert ct-msg">${esc(VID.msg)}</p>`:""}
    <div class="st-save"><button class="btn primary" data-c="vidpost" data-ttg="1"${!VID.file||!hook||VID.busy||VID.ai?" disabled":""}>${vidBtnTxt()}</button></div>`;
  const hs=(VID.hist||[]).slice(0,6);
  if(hs.length)h+=`<h2 class="ev-h2">Trimise recent</h2><ul class="vid-h ev-file">${hs.map(x=>`<li>${esc(shortDate(String(x.at).slice(0,10)))} · ${x.when==="now"?"postat acum":"la coadă"}${x.reel?" · și Reel":""} · <a href="https://drive.google.com/file/d/${esc(x.fileId)}/view" target="_blank" rel="noopener">clipul</a> · ${esc(String(x.caption||"").split("\n")[0].slice(0,60))}</li>`).join("")}</ul>`;
  return h;
}
function vidAttach(){const v=$("#vidPv");if(v&&VID.url&&v.src!==VID.url)v.src=VID.url}
function vidReset(){if(VID.url)URL.revokeObjectURL(VID.url);Object.assign(VID,{file:null,url:"",frame:null,dur:0,w:0,h:0,arm:false,msg:"",pct:0,aiMsg:""})}
function vidLoad(fl){
  if(!/^video\//.test(fl.type||"")&&!/\.(mp4|mov|m4v|webm)$/i.test(fl.name)){toast("Alege un fișier video (MP4 sau MOV).");return}
  if(fl.size>1024*1048576){toast("Clipul are peste 1 GB. Scurtează-l sau exportă-l la o calitate mai mică.");return}
  vidReset();VID.file=fl;VID.url=URL.createObjectURL(fl);VID.caption="";socRender();
  const v=document.createElement("video");v.muted=true;v.playsInline=true;v.preload="auto";v.src=VID.url;
  v.onloadedmetadata=()=>{VID.dur=v.duration||0;VID.w=v.videoWidth;VID.h=v.videoHeight;try{v.currentTime=Math.min(1.2,(v.duration||2)/3)}catch(e){}};
  v.onseeked=()=>{try{const cv=document.createElement("canvas");cv.width=v.videoWidth;cv.height=v.videoHeight;cv.getContext("2d").drawImage(v,0,0);VID.frame=cv}catch(e){VID.frame=null}
    socRender();if(VID.frame)vidAI(false)};
  v.onerror=()=>{VID.frame=null;socRender()};
}
async function vidAI(again){
  const X=window.__cpAI;if(!VID.frame)return;
  if(!X||!X.ready()){VID.aiMsg="Textul automat nu e disponibil acum. Folosește textul gata scris.";socRender();return}
  if(!again&&VID.caption&&VID.caption.trim()!==VID_TPL().trim())return;
  VID.ai=true;VID.aiMsg="";VID.arm=false;socRender();
  try{VID.caption=await aiCaption(VID.frame,vidPrompt(),again);VID.aiMsg=""}
  catch(e){VID.aiMsg=aiErrMsg(e,"clip")}
  finally{VID.ai=false;socRender()}
}
async function ttFolder(){
  const fq=(n,p)=>`name='${n}' and mimeType='application/vnd.google-apps.folder' and trashed=false and '${p||"root"}' in parents`;
  const mk=(n,p)=>gf("https://www.googleapis.com/drive/v3/files?fields=id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:n,mimeType:"application/vnd.google-apps.folder",...(p?{parents:[p]}:{})})});
  let r=(await DQ(fq("TikTok Cocktail Philosophy"))).files[0];if(!r)r=await mk("TikTok Cocktail Philosophy");
  let d=(await DQ(fq("De postat",r.id))).files[0];if(!d)d=await mk("De postat",r.id);return d.id}
/* încărcare „resumable”: merge și pentru clipuri mari, cu bară de progres */
async function ttUpload(file,name,parent){
  const tok=await gToken(),type=file.type||"video/mp4";
  const r=await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size",{method:"POST",
    headers:{Authorization:"Bearer "+tok,"Content-Type":"application/json; charset=UTF-8","X-Upload-Content-Type":type},body:JSON.stringify({name,mimeType:type,parents:[parent]})});
  if(r.status===401){G.tok=null;throw {msg:"Sesiunea Google a expirat. Apasă din nou."}}
  const loc=r.ok&&r.headers.get("Location");if(!loc)throw {msg:`Google nu a pornit încărcarea (${r.status}).`};
  return new Promise((res,rej)=>{const x=new XMLHttpRequest();x.open("PUT",loc);x.setRequestHeader("Content-Type",type);
    x.upload.onprogress=e=>{if(e.lengthComputable){const p=Math.min(99,Math.floor(e.loaded/e.total*100));if(p!==VID.pct){VID.pct=p;const b=PV.querySelector('[data-c="vidpost"]'),bar=PV.querySelector(".vid-bar i");if(b)b.textContent=vidBtnTxt();if(bar)bar.style.width=p+"%"}}};
    x.onload=()=>{if(x.status>=200&&x.status<300){try{res(JSON.parse(x.responseText))}catch(e){rej({msg:"Răspuns neașteptat de la Google Drive."})}}else rej({msg:`Încărcarea în Drive nu a reușit (${x.status}).`})};
    x.onerror=()=>rej({msg:"Încărcarea s-a întrerupt. Verifică internetul și încearcă din nou."});x.send(file)})}
async function vidPost(){
  const hook=(firma&&firma.ttHook||"").trim(),txt=(($("#vidTxt")||{}).value||"").trim();VID.caption=txt;
  if(!/^https:\/\/hook\.[a-z0-9]+\.make\.com\//.test(hook)){toast("Adresa webhook-ului pentru TikTok nu pare corectă.");return}
  if(!txt){toast("Scrie un text pentru clip.");return}
  if(!VID.arm){VID.arm=true;socRender();return}
  VID.busy=true;VID.arm=false;VID.pct=0;VID.msg="";socRender();
  try{
    const ext=(VID.file.name.match(/\.(\w+)$/)||[,"mp4"])[1].toLowerCase(),id=today()+"_"+Date.now().toString(36),name=`${id}.${ext}`;
    const up=await ttUpload(VID.file,name,await ttFolder());
    await gf(`https://www.googleapis.com/drive/v3/files/${up.id}/permissions?fields=id`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role:"reader",type:"anyone"})});
    VID.pct=100;socRender();
    const first=txt.split("\n").find(l=>l.trim())||"Cocktail Philosophy";
    const fd=new FormData();
    [["id",id],["fileId",up.id],["fileName",name],["videoUrl",`https://drive.google.com/uc?export=download&id=${up.id}`],["viewUrl",`https://drive.google.com/file/d/${up.id}/view`],
     ["caption",txt],["title",first.slice(0,90)],["platforms",VID.reel?"tiktok,instagram":"tiktok"],["mode",VID.when==="now"?"now":"queue"],["size",String(VID.file.size)]].forEach(([k,v])=>fd.append(k,v));
    const r=await fetch(hook,{method:"POST",body:fd});if(!r.ok)throw {msg:`Make nu a primit clipul (${r.status}). Verifică dacă scenariul „Postare TikTok” e pornit. Clipul e deja în Drive.`};
    const item={at:new Date().toISOString(),fileId:up.id,name,caption:txt,when:VID.when,reel:VID.reel};
    VID.hist=[item,...(VID.hist||[])].slice(0,40);
    F.fs.doc(`${F.base}/privat/tiktok`).set({items:VID.hist}).catch(e=>console.warn(e));
    const now=VID.when==="now";vidReset();VID.caption="";VID.busy=false;socRender();
    toast(now?"Trimis! Apare pe TikTok în câteva minute.":"Pus la coadă! Apare singur la următorul loc liber.");
  }catch(e){console.warn(e);VID.busy=false;VID.msg=(e&&e.msg)||"Nu am putut trimite clipul. Verifică internetul și încearcă din nou.";socRender()}
}

function socRender(){if(!PV)return;if(!F.isAdmin){PV.innerHTML=`<div class="ev-ok">Postările le face doar administratorul.</div>`;return}
  const y=window.scrollY;PV.innerHTML=viewSocial();if(SOC.mode==="video")vidAttach();else drawSoc();window.scrollTo(0,y)}
if(PV){
  PV.addEventListener("change",e=>{const t=e.target;if(t.id==="socFile"){const fl=t.files&&t.files[0];if(fl)socLoad(fl)}
    if(t.id==="vidFile"){const fl=t.files&&t.files[0];if(fl)vidLoad(fl)}
    if(t.id==="vidReel"){VID.reel=t.checked;VID.arm=false;socRender()}
    if(t.name==="vidWhen"){VID.when=t.value;VID.arm=false;socRender()}
    if(t.name==="socWhen"){const x=$("#socTxt");if(x)SOC.caption=x.value;SOC.when=t.value;SOC.arm=false;if(SOC.when==="plan"&&!SOC.at)SOC.at=socDefAt();socRender()}
    if(t.id==="socAt"){SOC.at=t.value;SOC.arm=false;socRender()}});
  PV.addEventListener("input",e=>{const t=e.target;
    if(t.id==="socPos"){SOC.pos=t.value/100;drawSoc();return}
    if(t.id==="socCtx"){SOC.ctx=t.value;return}
    if(t.id==="vidCtx"){VID.ctx=t.value;return}
    if(t.id==="vidTxt"){VID.caption=t.value;if(VID.arm){VID.arm=false;const b=PV.querySelector('[data-c="vidpost"]');if(b)b.textContent=vidBtnTxt()}return}
    if(t.id==="socTxt"){SOC.caption=t.value;if(SOC.arm){SOC.arm=false;const b=PV.querySelector('[data-c="socpost"]');if(b)b.textContent=socBtnTxt()}}
    if(t.id==="socAt"){SOC.at=t.value;if(SOC.arm){SOC.arm=false;const b=PV.querySelector('[data-c="socpost"]');if(b)b.textContent=socBtnTxt()}}});
  PV.addEventListener("click",e=>{const t=e.target;
    const sm=t.closest("[data-sm]");if(sm){if(SOC.mode==="video"){const x=$("#vidTxt");if(x)VID.caption=x.value}else{const x=$("#socTxt");if(x)SOC.caption=x.value}SOC.mode=sm.dataset.sm;socRender();return}
    const sr=t.closest("[data-sr]");if(sr){SOC.ratio=sr.dataset.sr;SOC.pos=0.5;SOC.arm=false;SOC.caption=($("#socTxt")||{}).value||SOC.caption;socRender();return}
    const b=t.closest("[data-c]");if(!b)return;const a=b.dataset.c;
    if(a==="soctpl"){SOC.caption=SOC_TPL();SOC.arm=false;socRender();return}
    if(a==="socai"){const cx=$("#socCtx");if(cx)SOC.ctx=cx.value.trim();socAI(true);return}
    if(a==="socpost"){if(SOC.when==="plan")socPlan();else socPost(b);return}
    if(a==="socdel"){const id=b.dataset.id;if(SOC.del!==id){SOC.del=id;socRender();return}SOC.del=null;socDel(id);return}
    if(a==="socretry"){F.fs.doc(`socialCoada/${b.dataset.id}`).set({stare:"programat",incercari:0,err:""},{merge:true}).then(()=>toast("Se reîncearcă în cel mult 10 minute.")).catch(()=>toast("Nu am putut salva. Verifică internetul."));return}
    if(a==="socnow"){F.fs.doc(`socialCoada/${b.dataset.id}`).set({cand:Date.now()},{merge:true}).then(()=>toast("Se publică în cel mult 10 minute.")).catch(()=>toast("Nu am putut salva. Verifică internetul."));return}
    if(a==="socidei"){SOC.ideiOpen=!SOC.ideiOpen;socRender();return}
    if(a==="socideiai"){socIdeiAI();return}
    if(a==="socidee"){socFoloseste(b.dataset.k,+b.dataset.i);return}
    if(a==="vidtpl"){VID.caption=VID_TPL();VID.arm=false;socRender();return}
    if(a==="vidai"){const cx=$("#vidCtx");if(cx)VID.ctx=cx.value.trim();vidAI(true);return}
    if(a==="vidclear"){vidReset();socRender();return}
    if(a==="vidpost"){vidPost();return}});
}

/* ---------- Rentabilitate pe eveniment ---------- */
const nr=v=>{const n=Number(String(v??"").replace(/\s/g,"").replace(",","."));return isFinite(n)?n:0};
const lei=v=>`${Math.round(v).toLocaleString("ro-RO")} lei`;
const pct=v=>`${Math.round((v||0)*100)}%`;
const TVA=0.21;
function rentDefaults(c){const r=c.rent||{};return {invitati:r.invitati??(c.invitati||""),curs:r.curs??"5",barmani:r.barmani??"",tarif:r.tarif??"",transport:r.transport??"",alte:r.alte??"",
  bauturaClient:r.bauturaClient??(c.unitate==="TOTAL"),costBautura:r.costBautura??"",consum:r.consum||null}}
function rentCalc(c,r){
  const curs=c.moneda==="EURO"?nr(r.curs)||0:1,brut=(c.unitate==="TOTAL"?nr(c.pret):nr(c.pret)*nr(r.invitati))*curs;
  const venit=c.tva==="cu TVA inclus"?brut/(1+TVA):brut;
  const bautura=r.bauturaClient?0:nr(r.costBautura),personal=nr(r.barmani)*nr(r.tarif),transport=nr(r.transport),alte=nr(r.alte);
  const cost=bautura+personal+transport+alte,profit=venit-cost;
  return {venit,bautura,personal,transport,alte,cost,profit,marja:venit?profit/venit:0};
}
function viewRent(){
  const c=cur,r=rentDefaults(c),k=rentCalc(c,r),ri=(key,label,o={})=>`<label>${label}<input data-r="${key}" value="${esc(r[key]??"")}" inputmode="decimal"${o.ph?` placeholder="${esc(o.ph)}"`:""}></label>`;
  const X=window.__cx||{},DD=X.getD?X.getD():null,evs=(DD&&DD.events?DD.events:[]).filter(e=>e.date&&X.dKey(e.date)===c.dataEv).sort((a,b)=>{const m=e=>{const l=fold(c.locatie||"").toLowerCase(),n=fold(e.name||"").toLowerCase();return l&&n&&(l.includes(n)||n.includes(l))?0:1};return m(a)-m(b)});
  let h=`<div class="st-top"><div><p class="ev-sub">Rentabilitate · ${esc(c.nume||"")}</p><p class="ev-file">${esc(shortDate(c.dataEv))}${c.locatie?" · "+esc(c.locatie):""} · ${esc(c.pret||"")} ${esc(c.moneda||"")} ${c.unitate==="TOTAL"?"total":"/ persoană"} ${tvaTxt(c)?`(${esc(tvaTxt(c))})`:""}</p></div>
    <div class="st-acts"><button class="btn" data-c="back">Înapoi</button></div></div>
    <h2 class="ev-h2">Venit</h2><div class="st-meta">${c.unitate==="TOTAL"?"":ri("invitati","Invitați reali (fără staff și copii)")}${c.moneda==="EURO"?ri("curs","Curs EUR (lei)"):""}</div>
    <h2 class="ev-h2">Costuri</h2>
    <label class="ct-opt"><input type="checkbox" data-rcb="bauturaClient"${r.bauturaClient?" checked":""}><span>Băutura o plătește clientul separat (pachet barmani), nu intră la costuri</span></label>
    ${r.bauturaClient?"":`<div class="st-meta">${ri("costBautura","Cost băutură (lei, fără TVA)")}</div>
    <div class="st-ai">${evs.length?`<p class="ev-file">Ia costul din consumul evenimentului din Excelul încărcat în Evenimente (trimis minus retur, la prețurile furnizorului, cu discountul la alcool):</p><div class="ct-b">${evs.map(e=>`<button class="btn primary" data-rcons="${esc(e.id)}">Ia consumul: ${esc(e.name)}</button>`).join("")}</div>`
      :`<p class="ev-file">Excelul cu acest eveniment nu e încărcat acum în Evenimente. Poți scrie costul băuturii de mână sau îl iei când încarci Excelul săptămânii.</p>`}
    ${r.consum?`<p class="ev-file">Consum luat din „${esc(r.consum.ev)}” · ${r.consum.items.length} articole${r.consum.fara?` · ${r.consum.fara} fără preț în listă (nu intră în cost)`:""}${r.consum.noRet?` · ${r.consum.noRet} fără retur notat (socotite integral)`:""}</p>`:""}${rentMsg?`<p class="ev-alert ct-msg">${esc(rentMsg)}</p>`:""}</div>`}
    <div class="st-meta">${ri("barmani","Nr. barmani")}${ri("tarif","Plată / barman (lei)")}${ri("transport","Transport (lei)")}${ri("alte","Alte costuri: gheață, fructe, pahare sparte (lei)")}</div>
    <h2 class="ev-h2">Rezultat</h2>
    <table class="ct-rt"><tbody>
      <tr><td>Venit${c.tva==="cu TVA inclus"?" (fără TVA)":""}</td><td>${lei(k.venit)}</td></tr>
      ${r.bauturaClient?"":`<tr><td>Băutură</td><td>− ${lei(k.bautura)}</td></tr>`}
      <tr><td>Barmani</td><td>− ${lei(k.personal)}</td></tr><tr><td>Transport</td><td>− ${lei(k.transport)}</td></tr><tr><td>Alte costuri</td><td>− ${lei(k.alte)}</td></tr>
      <tr class="tot"><td>Profit</td><td>${lei(k.profit)} · ${pct(k.marja)}</td></tr></tbody></table>
    <div class="st-save"><button class="btn primary" data-c="saverent">Salvează</button></div>`;
  return h;
}
function grabRent(){const r=rentDefaults(cur);V.querySelectorAll("[data-r]").forEach(i=>r[i.dataset.r]=i.value.trim());V.querySelectorAll("[data-rcb]").forEach(i=>r[i.dataset.rcb]=i.checked);cur.rent={...(cur.rent||{}),...r};return cur.rent}
async function pullConsum(e,btn){
  grabRent();btn.disabled=true;
  try{const X=window.__cx,P=await X.loadPrices(),{rows,noRet}=X.buildRows(e,P),disc=(Number(P.discPct)||0)/100;
    let tot=0,fara=0;const items=[];
    rows.filter(x=>x.q>0).forEach(x=>{if(x.pret==null||x.pret===""){fara++;items.push({l:x.tip+(x.brand?" "+x.brand:""),q:x.q,v:null});return}
      const v=x.q*Number(x.pret)*(x.s==="alcool"?1-disc:1);tot+=v;items.push({l:x.tip+(x.brand?" "+x.brand:""),q:Math.round(x.q*100)/100,v:Math.round(v*100)/100})});
    cur.rent.costBautura=String(Math.round(tot));cur.rent.consum={ev:e.name,items,fara,noRet,at:new Date().toISOString()};
    rentMsg="";render();toast(`Costul băuturii: ${lei(tot)}. Verifică și apasă Salvează.`)}
  catch(err){console.warn(err);rentMsg="Nu am putut calcula consumul. Încearcă din nou.";render()}
}
async function saveRent(){const r=grabRent(),calc=rentCalc(cur,r);r.calc={venit:Math.round(calc.venit),profit:Math.round(calc.profit),marja:Math.round(calc.marja*1000)/1000};
  try{await F.fs.doc(`${F.base}/contracte/${cur.id}`).set({rent:r},{merge:true});toast(`Salvat: profit ${lei(calc.profit)} (${pct(calc.marja)}).`);mode="list";cur=null;render()}
  catch(e){toast("Nu am putut salva. Verifică internetul.")}}

/* ---------- Notițe cu clientul ---------- */
function viewNotes(){
  const c=cur,L=[...(c.notes||[])].map((n,i)=>({...n,i})).sort((a,b)=>String(b.d||b.at).localeCompare(String(a.d||a.at)));
  let h=`<div class="st-top"><div><p class="ev-sub">Notițe · ${esc(c.nume||"")}</p><p class="ev-file">${esc(shortDate(c.dataEv))}${c.locatie?" · "+esc(c.locatie):""}. Le vezi doar tu. Intră și în descrierea din calendar la următorul „Drive + calendar”.</p></div>
    <div class="st-acts"><button class="btn" data-c="back">Înapoi</button></div></div>
    <div class="st-ai" id="ntAudBox"><p><b>🎙️ Înregistrarea de la întâlnire</b></p>
    <p class="ev-file">Încarcă fișierul audio (din Reportofon sau orice aplicație de înregistrare). Îl transcriu și fac rezumatul: ce vor, cifre, logistică, ce am promis, ce rămâne de lămurit. Rezumatul se adaugă la notițe, cu data discuției de mai jos (implicit azi); fișierul audio nu se păstrează, doar textul.</p>
    <div class="st-acts">${AUD.busy?`<span class="ct-chip on">Lucrez…</span>`:`<label class="btn primary">Încarcă înregistrarea<input type="file" id="ntAud" accept="audio/*,.m4a,.mp3,.wav,.ogg,.oga,.opus,.aac,.amr,.3gp,.webm,.flac,video/mp4" hidden></label>`}</div>
    <p class="ev-file" id="ntAudSt" aria-live="polite">${esc(AUD.st||"")}</p></div>
    <div class="st-ai"><div class="st-meta"><label>Data discuției<input type="date" id="ntD" value="${today()}"></label></div>
    <label class="ct-full">Ce s-a discutat<textarea id="ntT" rows="6" placeholder="ex: vor 2 cocktailuri personalizate cu numele lor, fără alcool pentru 15 copii, bar afară până la 23:00, nașii plătesc avansul…"></textarea></label>
    <div class="st-save"><button class="btn primary" data-c="addnote">Adaugă notița</button></div></div>
`;
  if(!L.length)return h+`<div class="ev-ok">Nicio notiță încă.</div>`;
  h+=`<h2 class="ev-h2">Discuțiile de până acum</h2>`;
  L.forEach(n=>{h+=`<div class="ct-card"><div class="ct-h"><b>${esc(shortDate(n.d)||shortDate(String(n.at).slice(0,10)))}${n.src==="audio"?` · 🎙️ din înregistrare${n.min?` (${n.min} min)`:""}`:""}</b><button class="btn st-del" data-ndel="${n.i}">${noteDel===n.i?"Sigur? Șterge":"Șterge"}</button></div><p class="ct-note">${esc(n.t).replace(/\n/g,"<br>")}</p>${n.tr?`<div class="ct-b"><button class="btn" data-trs="${esc(n.tr)}">${AUD.open===n.tr?"Ascunde transcrierea":"Vezi transcrierea"}</button></div>${AUD.open===n.tr?`<p class="ct-note" style="max-height:50vh;overflow:auto;font-size:.92em">${AUD.txt==null?"Se încarcă…":esc(AUD.txt).replace(/\n/g,"<br>")}</p>`:""}`:""}</div>`});
  return h;
}

/* ---------- Înregistrarea unei întâlniri cu clientul → transcriere + rezumat la Notițe ----------
   Fișierul se decodează în browser la 16 kHz mono, se taie în bucăți de 5 minute (WAV) și fiecare se transcrie cu Gemini
   (serviciul AI al aplicației); apoi un singur rezumat. Audio-ul nu se urcă nicăieri altundeva și nu se păstrează.
   Rezumatul → notițele contractului; transcrierea întreagă → privat/intalnire-<contract>-<timp>. */
const AUD={busy:false,st:"",open:null,txt:null};
const audSt=t=>{AUD.st=t;const e=$("#ntAudSt");if(e)e.textContent=t};
function wavB64(f32,rate){
  const n=f32.length,buf=new ArrayBuffer(44+n*2),v=new DataView(buf),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,"RIFF");v.setUint32(4,36+n*2,true);w(8,"WAVE");w(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,"data");v.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){const x=Math.max(-1,Math.min(1,f32[i]));v.setInt16(44+i*2,x<0?x*0x8000:x*0x7fff,true)}
  const u=new Uint8Array(buf);let s="";for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);
}
async function fileB64(file){const u=new Uint8Array(await file.arrayBuffer());let s="";for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
async function audParts(file){
  const RATE=16000,SEG=5*60*RATE;
  try{
    const ab=await file.arrayBuffer(),ctx=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,RATE,RATE);
    const b=await ctx.decodeAudioData(ab);
    let mono=b.getChannelData(0);
    if(b.numberOfChannels>1){const m=new Float32Array(b.length);for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<m.length;i++)m[i]+=d[i]/b.numberOfChannels}mono=m}
    const P=[];for(let i=0;i<mono.length;i+=SEG)P.push({mime:"audio/wav",data:wavB64(mono.subarray(i,Math.min(mono.length,i+SEG)),RATE),from:Math.round(i/RATE/60)});
    return {P,min:Math.max(1,Math.round(b.duration/60))};
  }catch(e){
    console.warn("decode",e);
    if(file.size>14e6)throw new Error("Nu pot citi fișierul ăsta audio în browser. Încearcă un fișier .m4a sau .mp3.");
    const mime=file.type&&/^(audio|video)\//.test(file.type)?file.type.replace(/^video\//,"audio/"):"audio/mp4";
    return {P:[{mime,data:await fileB64(file),from:0}],min:0};
  }
}
const badModelA=e=>/not.?found|404|unsupported|is not available|invalid.*model/i.test(String(e&&e.message));
async function aiText(parts,cfg){
  const X=window.__cpAI,{aiM,ai}=await X.loadAI();let last;
  for(const m of X.models){try{const r=await aiM.getGenerativeModel(ai,{model:m,generationConfig:{temperature:0.2,...(cfg||{})}}).generateContent(parts);return r.response.text()}
    catch(e){last=e;if(!badModelA(e))throw e}}
  throw last;
}
const AUD_TR=`Transcrie fidel, în limba română, această bucată dintr-o întâlnire între Paul (patronul Cocktail Philosophy, bar mobil de cocktailuri la evenimente, Sibiu) și un client (de obicei miri care își plănuiesc nunta).
Pune fiecare replică pe rândul ei, începând cu „Paul:” sau „Client:” (sau „Mireasa:” / „Mirele:” dacă e clar cine vorbește). Scrie cifrele cu cifre (sume, ore, număr de invitați, date).
Nu rezuma, nu comenta, nu adăuga nimic. Părțile care nu se înțeleg le marchezi [neclar]. Dacă bucata e liniște sau zgomot, scrie doar [fără vorbire].`;
const audSum=(c,tr)=>`Mai jos e transcrierea întâlnirii lui Paul (Cocktail Philosophy, bar mobil de cocktailuri) cu clientul pentru evenimentul: ${c.nume||""}${c.dataEv?", "+c.dataEv:""}${c.locatie?", "+c.locatie:""}.
Fă un rezumat practic, în română, pe care Paul și echipa îl pot folosi la pregătirea evenimentului. Doar ce s-a spus efectiv; nu inventa. Text simplu, fără markdown (fără ** sau #), cu exact secțiunile de mai jos, fiecare pe rândul ei cu titlul cu majuscule urmat de două puncte, iar punctele cu „- ”. Sari peste o secțiune dacă nu s-a discutat nimic despre ea.
PE SCURT: (2–3 propoziții: cine sunt, ce eveniment, ce vor în mare)
DETALII EVENIMENT: (data, locația, ora, nr. invitați, durata barului, tipul evenimentului)
CE VOR LA BAR: (cocktailuri, preferințe, ce nu vor, fără alcool, copii, cocktailuri personalizate)
BANI: (pachet, prețuri, avans, buget, ce s-a negociat)
LOGISTICĂ: (spațiu, curent, apă, gheață, pahare, transport, montaj, contact cu locația)
CE AM PROMIS NOI: (ce trimite/face Paul și până când)
CE AU DE FĂCUT EI:
DE LĂMURIT: (întrebări rămase deschise, lucruri contradictorii)
DETALII PERSONALE UTILE: (nume, cum s-au cunoscut, temă, culori, alte furnizori — doar dacă au spus)

TRANSCRIEREA:
${tr}`;
async function audioNote(file){
  const c=cur;if(!c||AUD.busy)return;
  const X=window.__cpAI;if(!X||!X.ready()){toast("Serviciul AI al aplicației nu e configurat.");return}
  const d=($("#ntD")&&$("#ntD").value)||today();
  AUD.busy=true;AUD.st="Citesc fișierul audio…";render();
  let lock=null;try{lock=navigator.wakeLock&&await navigator.wakeLock.request("screen")}catch(e){}
  try{
    const {P,min}=await audParts(file);
    const out=new Array(P.length);let done=0;
    audSt(`Transcriu${P.length>1?` (0 din ${P.length} bucăți de 5 min)`:""}… Nu închide pagina.`);
    let next=0;const worker=async()=>{while(next<P.length){const i=next++;let t="";
      for(let k=0;k<3;k++){try{t=await aiText([AUD_TR,{inlineData:{data:P[i].data,mimeType:P[i].mime}}]);break}catch(e){if(k===2||/prepayment|credits|quota|permission|api key/i.test(String(e&&e.message)))throw e;await new Promise(r=>setTimeout(r,2000*(k+1)))}}
      out[i]=(P.length>1?`[min ${P[i].from}]\n`:"")+String(t||"").trim();done++;
      audSt(`Transcriu${P.length>1?` (${done} din ${P.length} bucăți de 5 min)`:""}… Nu închide pagina.`)}};
    await Promise.all([worker(),worker(),worker()]);
    const tr=out.join("\n\n").trim();
    if(!tr.replace(/\[(fără vorbire|neclar)\]|\[min \d+\]/g,"").trim())throw new Error("Nu s-a auzit nicio discuție în înregistrare.");
    audSt("Fac rezumatul…");
    const sum=String(await aiText([audSum(c,tr)],{temperature:0.3})).replace(/\*\*/g,"").replace(/^#+\s*/gm,"").trim();
    const at=new Date().toISOString(),key=`intalnire-${c.id}-${at.replace(/\D/g,"").slice(0,14)}`;
    await F.fs.doc(`${F.base}/privat/${key}`).set({contract:c.id,client:c.nume||"",d,at,fisier:file.name||"",min,t:tr});
    const arr=[...(cur.notes||[]),{d,t:sum,at,src:"audio",min,tr:key,fisier:file.name||""}];
    AUD.busy=false;AUD.st="";
    await saveNotes(arr,"Am adăugat rezumatul întâlnirii la notițe.");
  }catch(e){
    console.warn(e);AUD.busy=false;
    const m=/fișier|discuție|citi/.test(String(e&&e.message))?e.message:(window.__cpAI&&window.__cpAI.err?window.__cpAI.err(e).replace("Citirea facturii","Transcrierea"):"Transcrierea nu a reușit.");
    AUD.st=m;render();
  }finally{try{lock&&lock.release()}catch(e){}}
}
document.addEventListener("change",e=>{const i=e.target;if(i&&i.id==="ntAud"&&i.files&&i.files[0]){const f=i.files[0];i.value="";audioNote(f)}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-trs]");if(!b)return;const k=b.dataset.trs;
  if(AUD.open===k){AUD.open=null;render();return}
  AUD.open=k;AUD.txt=null;render();
  try{const x=await F.fs.doc(`${F.base}/privat/${k}`).get();AUD.txt=x.exists?(x.data().t||""):"Transcrierea nu mai există."}catch(err){AUD.txt="Nu am putut încărca transcrierea."}
  if(AUD.open===k)render()});
async function saveNotes(arr,msg){try{await F.fs.doc(`${F.base}/contracte/${cur.id}`).set({notes:arr},{merge:true});cur.notes=arr;noteDel=null;render();toast(msg)}catch(e){toast("Nu am putut salva notița. Verifică internetul.")}}
const notesTxt=c=>{const L=[...(c.notes||[])].sort((a,b)=>String(a.d||a.at).localeCompare(String(b.d||b.at)));return L.length?"\n\nDISCUȚII CU CLIENTUL:\n"+L.map(n=>`${shortDate(n.d)||""} — ${n.t}`).join("\n"):""};

/* ---------- Google Drive + Calendar ---------- */
const G={tok:null,exp:0,tc:null,pick:null};
const fold=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Za-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
const tcase=s=>String(s||"").toLocaleLowerCase("ro-RO").replace(/(^|[\s-])(\p{L})/gu,(m,a,b)=>a+b.toLocaleUpperCase("ro-RO"));
const surname=n=>tcase(String(n||"").trim().split(/\s+/)[0]||"Client");
const fileName=c=>`${c.dataEv}_${fold(surname(c.nume))}_${fold(tcase(c.locatie))||"Eveniment"}_Contract.pdf`;
const money=v=>String(v||"").trim();
function evDesc(c){
  const cur=c.moneda==="EURO"?"€":"RON",un=c.unitate==="TOTAL"?"total":"/ persoană";
  const L=[`CLIENT: ${tcase(c.nume)}${c.tel?" · "+c.tel:""}`,`LOCAȚIE: ${tcase(c.locatie)}`];
  if(c.oraEv)L.push(`ORA: ${c.oraEv}`);
  if(String(c.invitati||"").trim())L.push(`INVITAȚI: minim ${c.invitati}`);
  L.push(`PACHET: ${tcase(c.obiect)}${on(c.c2)?` · ${c.ore||10} ore de servire`:""}`);
  L.push(`PREȚ: ${money(c.pret)} ${cur} ${un} ${tvaTxt(c)}`.trim());
  L.push(`AVANS: ${money(c.avans)} ${c.monedaAvans} (${c.avansPlatit?"încasat":"de încasat"} · contract din ${shortDate(c.dataContract)})`);
  L.push(`REST DE PLATĂ: ${shortDate(c.dataRest)||"—"}${c.restPlatit?" · încasat":""} · ${c.plata}`);
  if(on(c.c3)||on(c.c4))L.push([on(c.c3)?`TRANSPORT: ${c.transport}`:"",on(c.c4)?`taxa de vase: ${c.vase}`:""].filter(Boolean).join(" · "));
  if(c.portalResp&&c.portalResp.menu&&c.portalResp.menu.length)L.push(`MENIU ALES DE CLIENT: ${c.portalResp.menu.join(", ")}${c.portalResp.obs?" · "+c.portalResp.obs:""}`);
  {const dl=DT?DT.rinduri(detOf(c)||{}):[];if(dl.length)L.push("DETALII EVENIMENT:\n"+dl.map(x=>"· "+x).join("\n"))}
  const ps=c.portalResp&&c.portalResp.signedAt;
  L.push(c.signedId?`CONTRACT: semnat de ambele părți${c.signedAt?" ("+shortDate(c.signedAt)+")":""}`:ps?`CONTRACT: semnat de client în portal (${shortDate(String(ps).slice(0,10))}); PDF-ul semnat încă nesalvat în Drive`:"CONTRACT: trimis clientului, încă nesemnat de el");
  return L.join("\n")+notesTxt(c)+`\n\n${c.signedId?"Contractul semnat e":"Contract"} atașat mai jos · completat din aplicația Cocktail Philosophy.`;
}
const MARK="completat din aplicația Cocktail Philosophy";
function loadGIS(){return loadScript("https://accounts.google.com/gsi/client","google").then(()=>window.google.accounts.oauth2)}
/* Fereastra Google trebuie deschisă direct din apăsarea butonului, altfel Chrome o blochează.
   De aceea pregătim conectarea din timp și, la apăsare, cerem tokenul fără nicio așteptare înainte. */
function gCid(){return ((firma&&firma.gClient)||FIRMA_DEF.gClient||"").trim()}
const G_ERR={popup_failed_to_open:"Fereastra Google nu s-a putut deschide.",popup_closed:"Fereastra Google s-a închis înainte de final.",unknown:"Google nu a terminat conectarea."};
/* clientul Google se creează o singură dată, din timp; la apăsare doar cerem tokenul (recomandarea Google) */
function gInit(oa){if(G.tc)return G.tc;const cid=gCid();if(!cid)return null;
  G.tc=oa.initTokenClient({client_id:cid,scope:"https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/calendar.events",hint:"cocktailphilosophy@gmail.com",
    callback:r=>{const w=G.w;G.w=null;if(!w)return;if(r&&r.access_token){G.tok=r.access_token;G.exp=Date.now()+(+r.expires_in||3600)*1000;G.err=null;w.res(G.tok);setTimeout(()=>{HEAL.last=0;calHeal()},4000)}else{G.err=(r&&r.error)||"refuz";w.rej({msg:`Google a refuzat conectarea (${G.err}). Apasă „Conectează Google” și alege contul cocktailphilosophy@gmail.com.`})}},
    error_callback:e=>{const w=G.w;G.w=null;const t=(e&&e.type)||"unknown";console.warn("GIS",e);G.err=t;G.errAt=Date.now();try{render()}catch(x){}if(w)w.rej({msg:`${G_ERR[t]||G_ERR.unknown} (cod: ${t}). Apasă butonul verde „Conectează Google” de sus.`})}});
  return G.tc}
function gPrep(){const cid=gCid();if(!cid)return Promise.resolve(null);if(G.oa){gInit(G.oa);return Promise.resolve(G.oa)}return loadGIS().then(oa=>{G.oa=oa;gInit(oa);return oa}).catch(()=>null)}
function gAsk(){const tc=gInit(G.oa);if(!tc)return Promise.reject({msg:"Lipsește Google Client ID."});
  return new Promise((res,rej)=>{G.w={res,rej};try{tc.requestAccessToken({prompt:G.tok?"":"consent"})}catch(e){G.w=null;rej({msg:"Conectarea Google nu a pornit. Reîncarcă pagina și încearcă din nou."})}})}
function gToken(){
  if(G.tok&&Date.now()<G.exp-60000)return Promise.resolve(G.tok);
  const cid=gCid();
  if(!cid)return Promise.reject({msg:"Lipsește Google Client ID. Completează-l la „Datele firmei” → Google Drive și Calendar."});
  if(G.pend)return G.pend;
  if(G.errAt&&Date.now()-G.errAt<3000)return Promise.reject({msg:"Google nu e conectat. Apasă butonul verde „Conectează Google” de sus."});
  if(G.oa){G.pend=gAsk().finally(()=>{G.pend=null});return G.pend}   // sincron, în aceeași apăsare
  return loadGIS().then(oa=>{G.oa=oa;return gAsk()}).catch(e=>{throw e&&e.msg?e:{msg:"Nu s-a încărcat conectarea Google. Verifică internetul."}});
}
function gConnHTML(){return G.err&&!(G.tok&&Date.now()<G.exp-60000)?`<div class="ev-alert"><b>Google nu e conectat</b> <small class="ev-file">(cod: ${esc(G.err)})</small><div class="qr-la" style="margin-top:8px"><button class="btn primary" data-gconn="1">Conectează Google</button></div><p class="ev-file">Se deschide o fereastră Google: alege cocktailphilosophy@gmail.com și apasă Continuă. După aceea apasă din nou butonul de Drive.</p></div>`:""}
async function gf(url,o={}){
  const t=await gToken();const r=await fetch(url,{...o,headers:{Authorization:"Bearer "+t,...(o.headers||{})}});
  if(r.status===401){G.tok=null;throw {msg:"Sesiunea Google a expirat. Apasă din nou."}}
  if(!r.ok){let m="";try{m=(await r.json()).error.message}catch(e){}throw {msg:`Google a refuzat operația (${r.status}). ${m}`}}
  return r.status===204?null:r.json();
}
/* ---------- Google Tasks: pașii evenimentelor ca taskuri în Google Calendar (le cere sapt.js) ----------
   Permisiune și token separate de Drive + calendar: dacă taskurile nu merg, restul rămâne neatins.
   Google ține la un task doar ziua, nu și ora. */
const GTK={tok:null,exp:0,tc:null,w:null,pend:null};
const gtLink=()=>`https://console.cloud.google.com/apis/library/tasks.googleapis.com?project=${encodeURIComponent(gCid().split("-")[0])}`;
function gtTok(cere){
  if(GTK.tok&&Date.now()<GTK.exp-60000)return Promise.resolve(GTK.tok);
  if(GTK.pend)return GTK.pend;
  if(!cere||!gCid())return Promise.reject({msg:cere?"Lipsește Google Client ID (Datele firmei).":"Google nu e conectat."});
  const go=oa=>new Promise((res,rej)=>{GTK.w={res,rej};
    if(!GTK.tc)GTK.tc=oa.initTokenClient({client_id:gCid(),scope:"https://www.googleapis.com/auth/tasks",
      callback:r=>{const w=GTK.w;GTK.w=null;if(!w)return;if(r&&r.access_token){GTK.tok=r.access_token;GTK.exp=Date.now()+(+r.expires_in||3600)*1000;w.res(GTK.tok)}else w.rej({msg:`Google a refuzat conectarea (${r&&r.error||"refuz"}).`})},
      error_callback:e=>{const w=GTK.w;GTK.w=null;if(w)w.rej({msg:G_ERR[e&&e.type]||G_ERR.unknown})}});
    GTK.tc.requestAccessToken({prompt:"",login_hint:((firma&&firma.gTask)||"cocktailphilosophy@gmail.com").trim()})});
  GTK.pend=(G.oa?go(G.oa):loadGIS().then(oa=>{G.oa=oa;return go(oa)},()=>{throw {msg:"Nu s-a încărcat conectarea Google. Verifică internetul."}})).finally(()=>{GTK.pend=null});
  return GTK.pend}
async function gtf(p,method,body,cere){
  const t=await gtTok(cere),r=await fetch("https://tasks.googleapis.com/tasks/v1/lists/@default/tasks"+p,{method,headers:{Authorization:"Bearer "+t,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(r.ok)return r.status===204?null:r.json();
  if(method!=="POST"&&(r.status===404||r.status===410))return null;   // taskul a fost șters din Google
  let m="";try{m=(await r.json()).error.message||""}catch(e){}
  if(r.status===401){GTK.tok=null;throw {msg:"Sesiunea Google a expirat. Încearcă din nou."}}
  if(r.status===403&&/has not been used|disabled/i.test(m))throw {msg:"Google Tasks nu e pornit pentru aplicație.",link:gtLink()};
  throw {msg:`Google a refuzat (${r.status}). ${m}`}}
window.__gtask={gata:cere=>gtTok(cere),pune:b=>gtf("","POST",b,true),
  bifa:(id,on)=>gtf("/"+encodeURIComponent(id),"PATCH",on?{status:"completed"}:{status:"needsAction",completed:null}),
  sterge:id=>gtf("/"+encodeURIComponent(id),"DELETE")};
const DQ=q=>gf("https://www.googleapis.com/drive/v3/files?fields=files(id,name)&pageSize=10&q="+encodeURIComponent(q));
async function folderFor(year){
  const fq=(n,p)=>`name='${n}' and mimeType='application/vnd.google-apps.folder' and trashed=false`+(p?` and '${p}' in parents`:" and 'root' in parents");
  const mk=(n,p)=>gf("https://www.googleapis.com/drive/v3/files?fields=id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:n,mimeType:"application/vnd.google-apps.folder",...(p?{parents:[p]}:{})})});
  let root=(await DQ(fq("Evenimente"))).files[0];if(!root)root=await mk("Evenimente");
  const yn=`Evenimente ${year}`;let y=(await DQ(fq(yn,root.id))).files[0];if(!y)y=await mk(yn,root.id);return y.id;
}
function pdfBlob(c){return loadPdfMake().then(pm=>new Promise(res=>pm.createPdf(contractDoc(c,c.firmaPdf||firma||FIRMA_DEF)).getBlob(res)))}
async function uploadPdf(c,blob){
  const name=fileName(c),meta={name,mimeType:"application/pdf"};
  if(c.driveId){
    try{return await gf(`https://www.googleapis.com/upload/drive/v3/files/${c.driveId}?uploadType=multipart&fields=id,name,webViewLink`,{method:"PATCH",body:mp({name},blob)})}
    catch(e){if(!/404/.test(e.msg||""))throw e}
  }
  meta.parents=[await folderFor(c.dataEv.slice(0,4))];
  return gf("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink",{method:"POST",body:mp(meta,blob)});
}
function mp(meta,blob){const fd=new FormData();fd.append("metadata",new Blob([JSON.stringify(meta)],{type:"application/json"}));fd.append("file",blob);return fd}
const calId=()=>encodeURIComponent((firma&&firma.gCal)||"cocktailphilosophy@gmail.com");
const CAL=p=>`https://www.googleapis.com/calendar/v3/calendars/${calId()}/events${p||""}`;
function dayISO(d,add){const x=new Date(d+"T00:00:00");x.setDate(x.getDate()+(add||0));return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`}
function evTimes(c){
  if(!c.oraEv)return {start:{date:c.dataEv},end:{date:dayISO(c.dataEv,1)}};
  const [h,m]=c.oraEv.split(":").map(Number),e=`${String((h+1)%24).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
  return {start:{dateTime:`${c.dataEv}T${c.oraEv}:00`,timeZone:"Europe/Bucharest"},end:{dateTime:`${c.dataEv}T${e}:00`,timeZone:"Europe/Bucharest"}};
}
async function dayEvents(d){
  const tz=new Date(d+"T00:00:00").getTimezoneOffset(),off=(tz>0?"-":"+")+String(Math.abs(tz/60)|0).padStart(2,"0")+":00";
  const r=await gf(CAL(`?singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(d+"T00:00:00"+off)}&timeMax=${encodeURIComponent(dayISO(d,1)+"T00:00:00"+off)}`));
  return (r.items||[]).filter(e=>e.status!=="cancelled");
}
async function writeEvent(c,file,targetId){
  const sg=c.signedId?{fileUrl:`https://drive.google.com/file/d/${c.signedId}/view?usp=drivesdk`,fileId:c.signedId,title:c.signedName||"Contract semnat",mimeType:c.signedMime||"application/pdf"}:null;
  const att=sg||{fileUrl:`https://drive.google.com/file/d/${file.id}/view?usp=drivesdk`,fileId:file.id,title:file.name,mimeType:"application/pdf"};
  const desc=evDesc(c);
  if(targetId){
    const ex=await gf(CAL("/"+encodeURIComponent(targetId)));
    const old=String(ex.description||"").trim(),keep=old&&!old.includes(MARK)?"\n\n— Note anterioare —\n"+old:"";
    const atts=(ex.attachments||[]).filter(a=>a.fileId!==file.id&&a.fileId!==att.fileId&&!(c.driveId&&a.fileId===c.driveId));atts.push(att);
    const body={description:desc+keep,location:ex.location||tcase(c.locatie),attachments:atts};
    if(c.oraEv)Object.assign(body,evTimes(c));
    return gf(CAL("/"+encodeURIComponent(targetId)+"?supportsAttachments=true&sendUpdates=none"),{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  }
  const sum=[tcase(c.locatie),String(c.invitati||"").trim(),surname(c.nume)].filter(Boolean).join(" ");
  return gf(CAL("?supportsAttachments=true&sendUpdates=none"),{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({summary:sum,location:tcase(c.locatie),description:desc,attachments:[att],...evTimes(c)})});
}
function gPick(){
  if(!G.pick)return "";
  const P=G.pick;
  return `<div class="ev-alert" id="gPick"><b>În ${esc(shortDate(P.c.dataEv))} ai deja ${P.items.length===1?"un eveniment":P.items.length+" evenimente"} în calendar.</b>
    <p class="ev-file">Alege unde pun contractul. Dacă îl completez, păstrez și notele pe care le aveai în descriere.</p>
    <div class="ct-b">${P.items.map(e=>`<button class="btn primary" data-gp="${esc(e.id)}">Completează „${esc(e.summary||"Fără titlu")}”${e.start&&e.start.dateTime?" · "+esc(e.start.dateTime.slice(11,16)):""}</button>`).join("")}
    <button class="btn" data-gp="__new">Eveniment nou</button><button class="btn" data-gp="__cancel">Renunță</button></div></div>`;
}
async function gsync(c,btn,target){
  const lbl=btn&&btn.textContent;if(btn){btn.disabled=true;btn.textContent="Se salvează în Google…"}
  try{
    if(!c.dataEv)throw {msg:"Completează data evenimentului."};
    let tgt=target;
    if(tgt===undefined){
      if(c.calId){try{const ex=await gf(CAL("/"+encodeURIComponent(c.calId)));if(ex&&ex.status!=="cancelled")tgt=c.calId}catch(e){}}
      if(tgt===undefined){const items=await dayEvents(c.dataEv);
        if(items.length){G.pick={c,items};render();const el=$("#gPick");if(el)el.scrollIntoView({block:"center"});return}
        tgt=null}
    }
    const blob=await pdfBlob(c),file=await uploadPdf(c,blob),ev=await writeEvent(c,file,tgt||null);
    await F.fs.doc(`${F.base}/contracte/${c.id}`).set({driveId:file.id,calId:ev.id,calHash:hsh(evDesc({...c,driveId:file.id,calId:ev.id}))},{merge:true});
    if(f&&f.id===c.id){f.driveId=file.id;f.calId=ev.id}
    G.pick=null;toast(`Gata: contractul e în Drive (${file.name}) și ${tgt?"evenimentul a fost completat":"evenimentul a fost creat"} în calendar.`);
    if(mode==="form"){mode="list";f=null}render();
  }catch(e){console.warn(e);toast(e&&e.msg||"Nu am putut salva în Google. Încearcă din nou.")}
  finally{if(btn&&document.contains(btn)){btn.disabled=false;btn.textContent=lbl}}
}


/* ---------- Calendarul ține pasul cu aplicația ----------
   Descrierea din calendar se scria doar la „Drive + calendar” și la încărcarea contractului semnat; dacă semnătura (din portal),
   avansul sau restul se schimbau altfel, calendarul rămânea vechi („nesemnat”). Acum, cât timp Google e conectat (fără să
   deschid fereastra de conectare), rescriu descrierea unde diferă de ce a fost scris ultima oară (calHash); contractul semnat
   în portal îl salvez și în Drive. Doar contractele trimise deja cu „Drive + calendar” (au driveId și calId). */
const hsh=t=>{let h=0;t=String(t||"");for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return String(h)};
async function calPatch(c){
  const ex=await gf(CAL("/"+encodeURIComponent(c.calId)));if(!ex||ex.status==="cancelled")return false;
  const old=String(ex.description||"");if(!old.includes(MARK))return false;
  /* păstrez tot ce e scris după rândul aplicației (notițe adăugate de mână la sfârșit, „Note anterioare”) */
  const desc=evDesc(c)+old.slice(old.indexOf(MARK)+MARK.length).replace(/^[^\n]*/,"");
  let atts=(ex.attachments||[]).slice();
  if(c.signedId&&!atts.some(a=>a.fileId===c.signedId)){atts=atts.filter(a=>a.fileId!==c.driveId);atts.push({fileUrl:`https://drive.google.com/file/d/${c.signedId}/view?usp=drivesdk`,fileId:c.signedId,title:c.signedName||"Contract semnat",mimeType:c.signedMime||"application/pdf"})}
  await gf(CAL("/"+encodeURIComponent(c.calId)+"?supportsAttachments=true&sendUpdates=none"),{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({description:desc,attachments:atts})});
  await F.fs.doc(`${F.base}/contracte/${c.id}`).set({calHash:hsh(evDesc(c))},{merge:true});return true;
}
/* semnat de client, dar încă fără eveniment în calendar (cerut de Paul, 30 dec. 2026: la semnare intră singur în calendar).
   Google lasă aplicația să scrie doar după conectare, deci: dacă e conectat, îl pun singur; dacă nu, cardul de sus are butonul. */
const deCalendar=c=>!c.doarMeniu&&!c.calId&&!!(c.signedId||c.portalResp&&c.portalResp.signedAt)&&(c.dataEv||"")>=today();
async function calAuto(c){
  /* în ziua aceea e deja ceva scris de mână: poate fi chiar el, deci alege Paul (butonul întreabă unde îl pun) */
  const zi=await dayEvents(c.dataEv);if(zi.some(e=>!String(e.description||"").includes(MARK))){HEAL.fail[c.id]=1;return}
  const d=dinPdf(c),file=await uploadPdf(c,await pdfBlob({...d,portalResp:c.portalResp})),ev=await writeEvent(c,file,null);
  await F.fs.doc(`${F.base}/contracte/${c.id}`).set({driveId:file.id,calId:ev.id,calHash:hsh(evDesc({...c,driveId:file.id,calId:ev.id}))},{merge:true});
  HEAL.last=0;toast(`${tcase(surname(c.nume))} a semnat: evenimentul a fost pus în calendar.`)}
function calCard(){const L=list.filter(deCalendar);if(!L.length)return "";
  return `<div class="ct-card ct-cal"><div class="ct-h"><b>Semnate, de pus în calendar</b><span>${L.length}</span></div>
    <p class="ev-file">Intră singure când aplicația e conectată la Google. Acum apasă tu: se deschide fereastra Google, apoi contractul ajunge în Drive și evenimentul în calendar.</p>`+
    L.map(c=>`<div class="qr-lead"><div><b>${esc(tcase(c.nume))}</b> · ${esc(tcase(c.locatie||""))}<small>${esc(shortDate(c.dataEv))}</small></div><div class="qr-la"><button class="btn primary" data-gs="${c.id}">Pune în calendar</button></div></div>`).join("")+`</div>`}
const HEAL={busy:false,last:0,fail:{}};
async function calHeal(){
  if(HEAL.busy||!(G.tok&&Date.now()<G.exp-60000)||!list||!list.length||Date.now()-HEAL.last<5*60e3)return;
  HEAL.busy=true;HEAL.last=Date.now();let n=0;
  const from=new Date(Date.now()-14*864e5).toISOString().slice(0,10);
  try{
    for(const c of list){
      if(n>=8)break;
      if(deCalendar(c)&&!HEAL.fail[c.id]){n++;try{await calAuto(c)}catch(e){console.warn("calAuto",c.id,e);HEAL.fail[c.id]=1}continue}
      if(!c.calId||!c.driveId||c.doarMeniu||(c.dataEv||"")<from||HEAL.fail[c.id])continue;
      try{
        if(c.portalTok&&c.portalResp&&c.portalResp.signedAt&&!c.signedId&&!c.portalSaved){n++;await portalSaveSigned(c,null);continue}
        if(c.calHash!==hsh(evDesc(c))){n++;if(!await calPatch(c))HEAL.fail[c.id]=1}
      }catch(e){console.warn("calHeal",c.id,e);HEAL.fail[c.id]=1}
    }
  }finally{HEAL.busy=false}
}
setInterval(()=>{if(window.CPFS&&window.CPFS.isAdmin)calHeal()},60e3);
async function uploadSigned(c,fileIn){
  const lab=fileIn.closest("label");if(lab){lab.classList.add("busy");lab.firstChild.textContent="Se încarcă în Drive…"}
  try{
    if(!c.dataEv)throw {msg:"Contractul nu are data evenimentului. Completeaz-o la Editează."};
    if(fileIn.files[0].size>25e6)throw {msg:"Fișierul e prea mare (peste 25 MB)."};
    const fl=fileIn.files[0],ext=(fl.name.match(/\.[a-z0-9]{2,5}$/i)||[fl.type==="application/pdf"?".pdf":".jpg"])[0].toLowerCase(),
      name=fileName(c).replace(/_Contract\.pdf$/,"_Contract_SEMNAT"+ext),mime=fl.type||"application/pdf";
    let file=null;
    if(c.signedId){try{file=await gf(`https://www.googleapis.com/upload/drive/v3/files/${c.signedId}?uploadType=multipart&fields=id,name`,{method:"PATCH",body:mp({name,mimeType:mime},fl)})}catch(e){if(!/404/.test(e.msg||""))throw e}}
    if(!file)file=await gf("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name",{method:"POST",body:mp({name,mimeType:mime,parents:[await folderFor(c.dataEv.slice(0,4))]},fl)});
    const upd={signedId:file.id,signedName:file.name,signedMime:mime,signedAt:today()};
    await F.fs.doc(`${F.base}/contracte/${c.id}`).set(upd,{merge:true});
    const cc={...c,...upd};let calMsg="";
    if(c.calId){try{const ex=await gf(CAL("/"+encodeURIComponent(c.calId)));
        if(ex&&ex.status!=="cancelled"){
          const old=String(ex.description||""),desc=old.includes(MARK)?evDesc(cc)+(old.includes("— Note anterioare —")?"\n\n— Note anterioare —"+old.split("— Note anterioare —").slice(1).join("— Note anterioare —"):""):old;
          const atts=(ex.attachments||[]).filter(a=>a.fileId!==file.id&&a.fileId!==c.driveId);
          atts.push({fileUrl:`https://drive.google.com/file/d/${file.id}/view?usp=drivesdk`,fileId:file.id,title:file.name,mimeType:mime});
          await gf(CAL("/"+encodeURIComponent(c.calId)+"?supportsAttachments=true&sendUpdates=none"),{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({description:desc,attachments:atts})});
          await F.fs.doc(`${F.base}/contracte/${c.id}`).set({calHash:hsh(evDesc(cc))},{merge:true}).catch(()=>{});
          calMsg=" și l-am pus în calendar în locul celui nesemnat"}}catch(e){console.warn(e);calMsg=", dar nu am putut actualiza calendarul"}}
    else calMsg=". Apasă „Drive + calendar” ca să apară și în calendar";
    toast(`Gata: contractul semnat e în Drive (${file.name})${calMsg}.`);
  }catch(e){console.warn(e);toast(e&&e.msg||"Nu am putut încărca contractul semnat. Încearcă din nou.")}
  finally{fileIn.value="";render()}
}
V.addEventListener("change",e=>{
  const i=e.target.closest("[data-sgn]");if(!i||!i.files||!i.files[0])return;const c=list.find(x=>x.id===i.dataset.sgn);if(c)uploadSigned(c,i)});
V.addEventListener("input",e=>{if(e.target.classList.contains("ct-q")){q=e.target.value;render();return}
  if(f&&e.target.dataset&&e.target.dataset.f==="pret")f.pretAuto=false;
});
V.addEventListener("change",e=>{const i=e.target;
  if(mode==="det"&&DT){const bx=$("#dtBox");if(bx&&bx.contains(i)){DT.potriveste(bx);return}}
  if(mode==="form"&&f&&i&&i.dataset&&["pachetTip","barmani","invitati","moneda","unitate"].includes(i.dataset.f)){grab();
    if(i.dataset.f==="pachetTip"){if(f.pachetTip===PACH_NEG){f.pretAuto=false;if(!f.unitate)f.unitate="/ PERSOANĂ"}else{f.pretAuto=true;f.c5=f.pachetTip===PACH_BAR;f.c6=f.pachetTip===PACH_BAR}}
    pretAuto(f);render();return}
  if(i&&i.dataset&&i.dataset.f==="dataEv"){const o=document.getElementById("ctOver");if(o&&window.__qr)o.innerHTML=window.__qr.sameDayHTML(i.value,f&&f.id,true)}});
V.addEventListener("click",async e=>{
  const t=e.target,b=t.closest("[data-c]");
  const rv=t.closest("[data-rcv]");if(rv){const c=list.find(x=>x.id===rv.dataset.rcv);RCV.f=c?{id:c.id,suma:String(c.avans||""),moneda:payCur(c),data:today(),met:/numerar/.test(c.plata||"")?"numerar":"transfer"}:null;RCV.undo=null;render();return}
  const rk=t.closest("[data-rcvok]");if(rk){const c=list.find(x=>x.id===rk.dataset.rcvok);if(c)rcvSave(c);return}
  const ru=t.closest("[data-rcvundo]");if(ru){const id=ru.dataset.rcvundo;if(!id||!ru.dataset.ok){RCV.undo=id||null;render();return}
    RCV.undo=null;const c=list.find(x=>x.id===id);F.fs.doc(`${F.base}/contracte/${id}`).set({avansPlatit:false,avansCard:false,avansSuma:"",avansMet:"",avansPlatitLa:""},{merge:true}).then(()=>{if(c){Object.assign(c,{avansPlatit:false});if(c.portalTok&&c.dataEv)portalPublish(c,true)}}).catch(()=>toast("Nu s-a salvat. Încearcă din nou."));return}
  const tog=t.closest("[data-tog]");if(tog){const c=list.find(x=>x.id===tog.dataset.id);if(c)F.fs.doc(`${F.base}/contracte/${c.id}`).set({[tog.dataset.tog]:!c[tog.dataset.tog]},{merge:true}).catch(()=>toast("Nu s-a salvat. Încearcă din nou."));return}
  if(t.closest("[data-bk]")){bkRun();return}
  if(t.closest("[data-bkdl]")){bkDownload();return}
  const iv=t.closest("[data-inv]");if(iv){const c=list.find(x=>x.id===iv.dataset.id),k=iv.dataset.inv,ak=iv.dataset.id+k;if(!c)return;
    if(!INV.arm[ak]){INV.arm[ak]=true;render();setTimeout(()=>{if(INV.arm[ak]){delete INV.arm[ak];if(mode==="list")render()}},4000);return}
    delete INV.arm[ak];invNew(c,k);return}
  const tx=t.closest("[data-thx]");if(tx){F.fs.doc(`${F.base}/contracte/${tx.dataset.thx}`).set({thanksAt:new Date().toISOString()},{merge:true}).catch(()=>{});return}
  const tk=t.closest("[data-thxskip]");if(tk){F.fs.doc(`${F.base}/contracte/${tk.dataset.thxskip}`).set({thanksSkip:true},{merge:true}).catch(()=>{});return}
  const fi=t.closest("[data-fisa]");if(fi){const c=list.find(x=>x.id===fi.dataset.fisa);if(c&&window.__evNew){window.__evNew({...window.__cer.pre(c),nume:tcase(c.locatie||""),data:c.dataEv||"",from:tcase(surname(c.nume))})}return}
  const pon=t.closest("[data-porn]");if(pon){const c=list.find(x=>x.id===pon.dataset.porn);if(c)portalPublish(c);return}
  const pou=t.closest("[data-porup]");if(pou){const c=list.find(x=>x.id===pou.dataset.porup);if(c){portalPublish(c).then(()=>portalRefresh(c,false))}return}
  const pow=t.closest("[data-porwa]");if(pow){const c=list.find(x=>x.id===pow.dataset.porwa);if(c&&c.portalTok){const tel=telWa(c.tel);window.open((tel?`https://wa.me/${tel}`:"https://wa.me/")+"?text="+encodeURIComponent(porMsg(c)),"_blank")}return}
  const poc=t.closest("[data-porcp]");if(poc){const c=list.find(x=>x.id===poc.dataset.porcp);if(c&&c.portalTok)navigator.clipboard.writeText(porLink(c)).then(()=>toast("Linkul portalului a fost copiat."),()=>toast(porLink(c)));return}
  const pos=t.closest("[data-porsg]");if(pos){const c=list.find(x=>x.id===pos.dataset.porsg);if(c)portalSaveSigned(c,pos);return}
  const pn=t.closest("[data-paynew]");if(pn){const c=list.find(x=>x.id===pn.dataset.paynew);if(c)payNew(c);return}
  const pw=t.closest("[data-paywa]");if(pw){const c=list.find(x=>x.id===pw.dataset.paywa);if(c&&c.payOrder){const tel=telWa(c.tel),u=(tel?`https://wa.me/${tel}`:"https://wa.me/")+"?text="+encodeURIComponent(payMsg(c));window.open(u,"_blank")}return}
  const pc=t.closest("[data-paycp]");if(pc){const c=list.find(x=>x.id===pc.dataset.paycp);if(c&&c.payOrder)navigator.clipboard.writeText(c.payOrder.url).then(()=>toast("Linkul a fost copiat."),()=>toast(c.payOrder.url));return}
  const pk=t.closest("[data-paychk]");if(pk){const c=list.find(x=>x.id===pk.dataset.paychk);if(c)payCheck(c,false);return}
  const rb=t.closest("[data-rent]");if(rb){const c=list.find(x=>x.id===rb.dataset.rent);if(c){cur={...c};rentMsg="";mode="rent";render();window.scrollTo(0,V.offsetTop-10)}return}
  const dtb=t.closest("[data-det]");if(dtb){const c=list.find(x=>x.id===dtb.dataset.det);if(c&&DT){cur={...c};mode="det";render();window.scrollTo(0,V.offsetTop-10)}return}
  const dtw=t.closest("[data-detwa]");if(dtw){const c=list.find(x=>x.id===dtw.dataset.detwa);if(c&&c.portalTok){const tel=telWa(c.tel);window.open((tel?`https://wa.me/${tel}`:"https://wa.me/")+"?text="+encodeURIComponent(detMsg(c)),"_blank")}return}
  const nb=t.closest("[data-notes]");if(nb){const c=list.find(x=>x.id===nb.dataset.notes);if(c){cur={...c};noteDel=null;mode="notes";render();const bx=nb.dataset.aud&&$("#ntAudBox");if(bx)bx.scrollIntoView({block:"start"});else window.scrollTo(0,V.offsetTop-10)}return}
  const rc=t.closest("[data-rcons]");if(rc&&cur){const DD=window.__cx&&window.__cx.getD(),e=DD&&DD.events.find(x=>x.id===rc.dataset.rcons);if(e)pullConsum(e,rc);return}
  const rcb=t.closest("[data-rcb]");if(rcb&&cur){grabRent();render();return}
  const nd=t.closest("[data-ndel]");if(nd&&cur){const i=+nd.dataset.ndel;if(noteDel!==i){noteDel=i;render();return}const arr=(cur.notes||[]).filter((_,j)=>j!==i);saveNotes(arr,"Notița a fost ștearsă.");return}
  const gs=t.closest("[data-gs]");if(gs){const c=list.find(x=>x.id===gs.dataset.gs);if(c){G.pick=null;gsync(c,gs)}return}
  const gp=t.closest("[data-gp]");if(gp&&G.pick){const v=gp.dataset.gp,c=G.pick.c;if(v==="__cancel"){G.pick=null;render();return}gsync(c,gp,v==="__new"?null:v);return}
  const pd=t.closest("[data-pdf]");if(pd){const c=list.find(x=>x.id===pd.dataset.pdf);if(c)downloadPDF(c,pd);return}
  const mo=t.closest("[data-more]");if(mo){const id=mo.dataset.more;MORE.has(id)?MORE.delete(id):MORE.add(id);render();return}
  const ed=t.closest("[data-ed]");if(ed){const c=list.find(x=>x.id===ed.dataset.ed);if(c&&c.doarMeniu){f={...c};mode="meniu";render();window.scrollTo(0,V.offsetTop-10);return}if(c){f={...BLANK(),...c,ocr:{}};errs=[];ocrMsg="";mode="form";render();ciStart();window.scrollTo(0,V.offsetTop-10)}return}
  const du=t.closest("[data-dup]");if(du){const c=list.find(x=>x.id===du.dataset.dup);if(c){f={...BLANK(),...c,id:null,ocr:{},portalTok:"",portalResp:null,portalSaved:false,portalC:null,payOrder:null,driveId:"",calId:"",signedId:"",signedName:"",signedMime:"",signedAt:"",clientSig:null,recMultAt:"",recSkip:false,dataContract:today(),dataEv:"",dataRest:"",avansPlatit:false,restPlatit:false};errs=[];ocrMsg="Copie după contractul existent: completează data evenimentului și verifică restul.";mode="form";render();window.scrollTo(0,V.offsetTop-10)}return}
  const de=t.closest("[data-del]");if(de){const id=de.dataset.del;if(confirmDel!==id){confirmDel=id;render();setTimeout(()=>{if(confirmDel===id){confirmDel=null;if(mode==="list")render()}},4000);return}
    confirmDel=null;F.fs.doc(`${F.base}/contracte/${id}`).delete().then(()=>toast("Contractul a fost șters.")).catch(()=>toast("Nu am putut șterge."));return}
  if(!b)return;const a=b.dataset.c;
  if(a==="new"){f=BLANK();errs=[];ocrMsg="";mode="form";render();ciStart();window.scrollTo(0,V.offsetTop-10);return}
  if(a==="meniu"){f={nume:"",tel:"",dataEv:"",oraEv:"",locatie:"",invitati:""};mode="meniu";render();window.scrollTo(0,V.offsetTop-10);return}
  if(a==="savemeniu"){await saveMeniu();return}
  if(a==="ci-da"){const x=ciToate()[b.dataset.k];if(!x){render();return}const v=x.f.id&&list.find(c=>c.id===x.f.id);
    if(x.f.id&&!v&&list.length){toast("Contractul acesta a fost șters între timp. Ciorna rămâne aici până o ștergi.");return}
    f={...BLANK(),...(v||{}),...x.f,ocr:{}};if(v)CT_KEEP.forEach(k=>{if(k in v)f[k]=v[k];else delete f[k]});
    ocrMsg="";errs=[];mode="form";ciCheie=b.dataset.k;ciBaza="";render();window.scrollTo(0,V.offsetTop-10);
    toast(v&&String(v.at||"")>x.at?"Atenție: contractul a fost salvat și de pe alt dispozitiv după ciorna asta. Verifică înainte să salvezi.":"Continuă de unde ai rămas.");return}
  if(a==="ci-nu"){if(!b.dataset.ok){b.dataset.ok="1";b.textContent="Sigur? Apasă încă o dată";setTimeout(()=>{if(document.contains(b)){delete b.dataset.ok;b.textContent="Șterge ciorna"}},4000);return}ciScoate(b.dataset.k);render();return}
  if(a==="back"){if(mode==="form"){if(ciPune())toast("Ce ai scris e păstrat. Îl găsești sus, în lista de contracte.")}mode="list";f=null;cur=null;errs=[];SOC.arm=false;render();return}

  if(a==="saverent"){saveRent();return}
  if(a==="savedet"){b.disabled=true;await saveDet();return}
  if(a==="addnote"){const tx=($("#ntT").value||"").trim(),d=$("#ntD").value||today();if(!tx){toast("Scrie ce s-a discutat.");return}
    saveNotes([...(cur.notes||[]),{d,t:tx,at:new Date().toISOString()}],"Notița a fost salvată.");return}
  if(a==="qclr"){q="";render();const i=$(".ct-q");if(i)i.focus();return}
  if(a==="firma"){mode="firma";render();return}
  if(a==="savefirma"){const x={};V.querySelectorAll("[data-fi]").forEach(i=>x[i.dataset.fi]=i.value.trim());
    try{await F.fs.doc(`${F.base}/privat/firma`).set(x);firma={...FIRMA_DEF,...x};render();toast("Datele firmei au fost salvate.")}catch(e2){toast("Nu am putut salva datele firmei.")}return}
  if(a==="sigup"){const i=$("#ctSig");i.onchange=async()=>{const fl=i.files&&i.files[0];if(!fl)return;
      try{const img=await prepSig(fl);if(img.length>900000){toast("Imaginea e prea mare. Fă o poză mai apropiată, doar cu semnătura și ștampila.");return}
        await F.fs.doc(`${F.base}/privat/semnatura`).set({img,at:new Date().toISOString()});sig=img;render();toast("Semnătura a fost salvată.")}
      catch(e2){toast(e2&&e2.message==="empty"?"Nu am găsit semnătura în poză. Încearcă pe fundal alb.":"Nu am putut salva semnătura.")}};i.click();return}
  if(a==="sigdel"){try{await F.fs.doc(`${F.base}/privat/semnatura`).delete();sig=null;render();toast("Semnătura a fost ștearsă.")}catch(e2){toast("Nu am putut șterge semnătura.")}return}
  if(a==="foto"){const i=$("#ctFoto");i.onchange=()=>{if(i.files&&i.files[0])readID(i.files[0])};i.click();return}
  if(a==="save"||a==="pdf"||a==="gsync"){grab();errs=check(f);G.pick=null;
    if(a==="gsync"&&!errs.length&&!f.dataEv)errs=[{k:"dataEv",m:"Lipsește: Data evenimentului"}];
    /* câmpurile lipsă nu mai opresc nimic (Paul, dec. 2026): în PDF apar cu puncte; Drive + calendar cer doar data evenimentului */
    if(a==="gsync"&&!f.dataEv){render();const el=$("#ctErr");if(el)el.scrollIntoView({block:"center"});toast("Pentru calendar am nevoie de data evenimentului.");return}
    if(a==="gsync"){b.disabled=true;const ok=await save();b.disabled=false;if(!ok)return;const cs={...clean(f),id:f.id};if(cs.portalTok&&cs.dataEv)portalPublish(cs,true);await gsync({...cs,driveId:f.driveId||"",calId:f.calId||""},b);return}
    if(a==="save"&&!f.nume.trim()){errs=[{k:"nume",m:"Scrie măcar numele clientului."}];render();return}
    b.disabled=true;const ok=await save();b.disabled=false;if(!ok)return;
    const cs={...clean(f),id:f.id},porUp=!!(cs.portalTok&&cs.dataEv);if(porUp)portalPublish(cs,true);
    if(a==="pdf")await downloadPDF(clean(f),b);else if(!porUp||errs.length)toast(errs.length?"Contractul a fost salvat. Câmpurile necompletate apar cu puncte în PDF.":"Contractul a fost salvat.");
    if(!errs.length){mode="list";f=null;render()}else render();return}
});

let started=false;
function start(){if(started)return;started=true;if(!F.isAdmin){V.innerHTML=`<div class="ev-ok">Contractele le vede doar administratorul.</div>`;return}V.innerHTML=`<p class="ev-file">Se încarcă…</p>`;const had=!!sub;subscribe();if(had)render()}
function startPost(){if(F.isAdmin&&!sub)subscribe();if(F.isAdmin)socSubscribe();socRender()}
document.querySelectorAll("nav.tabs button").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.view==="contracte")start();if(b.dataset.view==="postare")startPost()}));
if(store.get("tab","evenimente")==="contracte")start();
if(store.get("tab","evenimente")==="postare")startPost();
/* ---------- după eveniment: mulțumire + recenzie ---------- */
const addDays=(iso,n)=>{const d=new Date(iso+"T12:00:00");d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const firstName=n=>{const w=String(n||"").trim().split(/\s+/);return tcase(w.length>1?w[1]:w[0]||"")};
const reviewLink=()=>((firma&&firma.reviewUrl)||"").trim()||"https://www.facebook.com/cocktailphilosophy/reviews";
function thanksDue(){const t=today();return list.filter(c=>c.dataEv&&!c.thanksAt&&!c.thanksSkip&&addDays(c.dataEv,1)<=t&&addDays(c.dataEv,21)>=t).sort((a,b)=>String(a.dataEv).localeCompare(b.dataEv))}
function thanksTxt(c){const fn=firstName(c.nume);
  return `Bună${fn?", "+fn:""}! Mulțumim mult că ne-ați ales pentru evenimentul de la ${tcase(c.locatie||"")} 🍸 Sperăm că invitații s-au distrat la bar cât ne-am distrat și noi.\n\nDacă v-a plăcut, ne-ar ajuta enorm o recenzie scurtă, durează un minut: ${reviewLink()}\n\nȘi dacă aveți poze de la bar, ni le puteți trimite aici, ne bucurăm de fiecare. 😊\nPaul, Cocktail Philosophy`}
function thanksHTML(){const L=thanksDue();if(!L.length)return "";
  return `<div class="ct-card"><div class="ct-h"><b>Mulțumiri de trimis după eveniment</b><span>${L.length} ${L.length===1?"client":"clienți"}</span></div>
    <p class="ev-file">Mesajul se deschide gata scris în WhatsApp, cu linkul de recenzie${firma&&firma.reviewUrl?"":" (acum cel de Facebook; pune linkul Google la Acasă → Date și backup → Pagina de la bar)"}. Tu doar apeși Trimite.</p>`+
    L.map(c=>`<div class="qr-lead"><div><b>${esc(tcase(c.nume))}</b> · ${esc(tcase(c.locatie||""))}<small>eveniment pe ${esc(shortDate(c.dataEv))}${c.tel?" · "+esc(c.tel):" · fără telefon în contract"}</small></div>
      <div class="qr-la">${c.tel?`<a class="btn primary" data-thx="${c.id}" href="https://wa.me/${telWa(c.tel)}?text=${encodeURIComponent(thanksTxt(c))}" target="_blank" rel="noopener">WhatsApp</a>`:""}<button class="btn" data-thxskip="${c.id}">Nu trimit</button></div></div>`).join("")+`</div>`}
window.__ctNew=pre=>{const b=document.querySelector('nav.tabs button[data-view="contracte"]');if(b)b.click();f={...BLANK(),...pre};errs=[];ocrMsg="";mode="form";render();ciStart();window.scrollTo(0,V.offsetTop-10)};

/* navigarea: ecranul „Date și backup” (Mai mult) și deschiderea unui contract anume din Pașii evenimentului */
window.__ctMode=()=>mode;
window.__ctData=on=>{if(on&&mode==="form"&&!confirm("Ai un contract început și nesalvat. Îl închid fără să-l salvez?"))return;const b=document.querySelector('nav.tabs button[data-view="contracte"]');if((mode==="firma")!==!!on&&(on||mode==="firma")){mode=on?"firma":"list";f=null;cur=null}if(b)b.click();render()};
let ctAstept=null;   // contractul cerut înainte să se încarce lista
window.__ctShow=id=>{const c=list.find(x=>x.id===id);ctAstept=c?null:id;if(c){mode="list";f=null;cur=null;q=String(c.nume||c.locatie||"");MORE.add(id)}window.__ctData(false);window.scrollTo(0,0)};
window.__ctRefresh=()=>{if(started&&mode==="list"&&!V.hidden)render()};
window.__ctList=()=>list;window.__ctFirma=()=>firma;window.__pdf={load:loadPdfMake};
/* evenimentele din calendar între două zile (pentru „Preia din calendar” la Evenimente) */
window.__gcal={async range(from,to){
  const off=d=>{const tz=new Date(d+"T00:00:00").getTimezoneOffset();return (tz>0?"-":"+")+String(Math.abs(tz/60)|0).padStart(2,"0")+":00"};
  const r=await gf(CAL(`?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=${encodeURIComponent(from+"T00:00:00"+off(from))}&timeMax=${encodeURIComponent(dayISO(to,1)+"T00:00:00"+off(to))}`));
  return (r.items||[]).filter(e=>e.status!=="cancelled")},
  ready:()=>!!(G.tok&&Date.now()<G.exp-60000)};
window.__ct={parseMRZ,parseVisual,cnpOk,contractDoc,FIRMA_DEF};
/* ---------- backup săptămânal al bazei de date în Google Drive ---------- */
const BK={busy:false,msg:"",last:undefined,loaded:false};
const bkDs=f=>"d-"+String(f).replace(/[^A-Za-z0-9_\-.~:@+]/g,"-").slice(0,150);
async function bkCollect(){
  const out={app:"Cocktail Philosophy",at:new Date().toISOString(),base:F.base,docs:{}};
  const col=async p=>{try{const q=await F.fs.collection(p).get();q.docs.forEach(d=>out.docs[p+"/"+d.id]=d.data())}catch(e){out.docs[p+"/__eroare"]=String(e&&e.code||e)}};
  for(const c of ["config","privat","contracte","stoc","oameni","alias","disp","coduri","acces"])await col(`${F.base}/${c}`);
  const files=new Set();try{const ev=JSON.parse(out.docs[`${F.base}/config/evenimente`].json);if(ev&&ev.fileName)files.add(ev.fileName)}catch(e){}
  try{(out.docs[`${F.base}/config/arhiva`]&&out.docs[`${F.base}/config/arhiva`].list||[]).forEach(x=>files.add(x.fileName))}catch(e){}
  for(const fn of files)for(const t of ["checks","retur"])await col(`${F.base}/${t}/${bkDs(fn)}/events`);
  for(const c of ["barLead","barScan","portal","barFeedback","socialCoada","socialPostate"])await col(c);
  try{const d=await F.fs.doc("bar/info").get();if(d.exists)out.docs["bar/info"]=d.data()}catch(e){}
  out.count=Object.keys(out.docs).length;return out}
async function bkRun(btn){
  if(BK.busy)return;BK.busy=true;BK.msg="Se adună datele…";render();
  try{const data=await bkCollect();BK.msg="Se urcă în Drive…";render();
    const fq=n=>`name='${n}' and mimeType='application/vnd.google-apps.folder' and trashed=false and 'root' in parents`;
    let fo=(await DQ(fq("Backup aplicație Cocktail Philosophy"))).files[0];
    if(!fo)fo=await gf("https://www.googleapis.com/drive/v3/files?fields=id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:"Backup aplicație Cocktail Philosophy",mimeType:"application/vnd.google-apps.folder"})});
    const name=`backup-${today()}.json`,blob=new Blob([JSON.stringify(data)],{type:"application/json"});
    const up=await gf("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size",{method:"POST",body:mp({name,mimeType:"application/json",parents:[fo.id]},blob)});
    BK.last={at:new Date().toISOString(),name,id:up.id,count:data.count,size:blob.size};
    await F.fs.doc(`${F.base}/privat/backup`).set(BK.last);
    BK.msg=`Backup făcut: ${data.count} înregistrări, ${Math.round(blob.size/1024)} KB, în Drive → „Backup aplicație Cocktail Philosophy”.`;
  }catch(e){BK.msg="Backup-ul nu a reușit. "+(e&&e.msg||"Încearcă din nou.")}
  BK.busy=false;render();toast(BK.msg);document.dispatchEvent(new Event("cp-bk"))}
function bkLoad(){if(BK.loaded)return;BK.loaded=true;F.fs.doc(`${F.base}/privat/backup`).get().then(d=>{BK.last=d.exists?d.data():null;if(mode==="list"||mode==="firma")render();document.dispatchEvent(new Event("cp-bk"))}).catch(()=>{})}
/* pentru restanțe: câte zile au trecut de la ultimul backup; „Fă backup acum” de acolo */
window.__bk={stare(){bkLoad();return BK.loaded&&BK.last!==undefined?{busy:BK.busy,at:BK.last&&BK.last.at||null,zile:BK.last&&BK.last.at?Math.floor((Date.now()-new Date(BK.last.at))/864e5):null}:null},run:()=>bkRun()};
function bkHTML(){
  bkLoad();
  const days=BK.last&&BK.last.at?Math.floor((Date.now()-new Date(BK.last.at))/864e5):null,due=days==null||days>=7;
  if(due&&BK.last!==undefined&&!BK.busy&&!BK.auto&&G.tok&&Date.now()<G.exp-60000){BK.auto=true;setTimeout(bkRun,50)}
  if(!due&&!BK.msg)return "";
  return `<div class="ct-card${due?" ct-bk-due":""}"><div class="ct-h"><b>Backup în Google Drive</b><span>${days==null?"niciun backup încă":days===0?"ultimul: azi":`ultimul: acum ${days} ${days===1?"zi":"zile"}`}</span></div>
    <p class="ev-file">${BK.msg?esc(BK.msg):"O copie a tuturor datelor (contracte, evenimente, retur, stoc, prețuri, cereri) se salvează ca fișier în Drive-ul tău. Apare aici o dată pe săptămână."}</p>
    ${due||BK.busy?`<div class="ct-b"><button class="btn primary" data-bk="1"${BK.busy?" disabled":""}>${BK.busy?"Se face backup…":"Fă backup acum"}</button><button class="btn" data-bkdl="1"${BK.busy?" disabled":""}>Descarcă backup pe acest dispozitiv</button></div>`:""}</div>`}
/* backup fără Google: fișierul se descarcă direct (pentru când Drive nu merge) */
async function bkDownload(){if(BK.busy)return;BK.busy=true;BK.msg="Se adună datele…";render();
  try{const data=await bkCollect(),blob=new Blob([JSON.stringify(data)],{type:"application/json"}),a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download=`backup-cocktail-philosophy-${today()}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
    BK.last={at:new Date().toISOString(),name:a.download,count:data.count,size:blob.size,local:true};await F.fs.doc(`${F.base}/privat/backup`).set(BK.last).catch(()=>{});
    BK.msg=`Backup descărcat: ${data.count} înregistrări, ${Math.round(blob.size/1024)} KB. Păstrează fișierul într-un loc sigur (de ex. urcă-l în Drive).`}
  catch(e){BK.msg="Backup-ul nu a reușit. Încearcă din nou."}
  BK.busy=false;render()}
/* butoanele care lucrează cu Google: cerem conectarea chiar în momentul apăsării, ca fereastra să nu fie blocată */
document.addEventListener("click",e=>{const t=e.target;if(!t||!t.closest)return;
  if(t.closest("[data-gconn]")){e.stopPropagation();G.tok=null;G.errAt=0;gToken().then(()=>{toast("Google conectat. Acum apasă din nou butonul de Drive.");render()}).catch(x=>toast(x&&x.msg||"Nu s-a conectat."));return}
  if(!t.closest('[data-gs],[data-gp],[data-bk],[data-porsg],[data-calgo],[data-ttg],[data-act="bk"]'))return;
  const gp=t.closest("[data-gp]");if(gp&&gp.dataset.gp==="__cancel")return;
  if(G.tok&&Date.now()<G.exp-60000)return;gToken().catch(()=>{})},true);
setTimeout(()=>{gPrep()},2500);document.addEventListener("cp-firma",()=>gPrep());
/* upload: în folderul Evenimente → anul, vizibil doar pentru tine; uploadPublic: cu link pentru oricine */
window.__gd={async upload(file,an){
  const fo=await folderFor(String(an)),up=await gf("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name",{method:"POST",body:mp({name:file.name,mimeType:file.type||"application/pdf",parents:[fo]},file)});
  return {id:up.id,name:up.name,link:`https://drive.google.com/file/d/${up.id}/view`};
},
async uploadPublic(file,folderName){
  const fq=n=>`name='${n.replace(/'/g,"\\'")}' and mimeType='application/vnd.google-apps.folder' and trashed=false and 'root' in parents`;
  let fo=(await DQ(fq(folderName))).files[0];
  if(!fo)fo=await gf("https://www.googleapis.com/drive/v3/files?fields=id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:folderName,mimeType:"application/vnd.google-apps.folder"})});
  const up=await gf("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name",{method:"POST",body:mp({name:file.name,mimeType:file.type||"application/pdf",parents:[fo.id]},file)});
  await gf(`https://www.googleapis.com/drive/v3/files/${up.id}/permissions?fields=id`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role:"reader",type:"anyone"})});
  return {id:up.id,name:up.name,link:`https://drive.google.com/file/d/${up.id}/view`};
}};
})();
