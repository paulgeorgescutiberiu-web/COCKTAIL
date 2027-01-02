/* ---------- Motorul căutării (fără ecran): îl folosesc Acasă (acasa.js) și testele ----------
   Primește lista de lucruri de găsit: {t:nume, tip:"Contract", s:rândul mic, k:alte cuvinte, n:notițe, z:data AAAA-LL-ZZ, tel, id (doar butoanele), key, g:grupa}
   și ce a scris Paul; dă lista ordonată. Știe: început de cuvânt, fără diacritice, terminații („contractul lui Ioana”), o literă greșită,
   date și perioade („13 feb”, „13.02”, „weekend”, „luna viitoare”), telefoane, ce alege Paul de obicei. */
(function(){
const fara=s=>String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const nrm=s=>fara(s).replace(/[^a-z0-9%&]+/g," ").trim();
const cuv=s=>{const t=nrm(s);return t?t.split(" "):[]};
/* cuvinte de legătură: se sar când mai e și altceva de căutat */
const LEG=new Set("unde e este sunt la de din pentru cu si cum vreau vrea sa imi mi arata gaseste deschide caut cauta lui cel cea ce o un pe in am a al ale cat cand te rog".split(" "));
const TERM=["urilor","ului","elor","ilor","rile","ile","ele","lui","lor","uri","iei","ei","ul","ii","le","ea","ia","a","e","i","u"];
const radacina=w=>{for(const t of TERM)if(w.endsWith(t)&&w.length-t.length>=4)return w.slice(0,-t.length);return w};
const LUNI=["ianuarie","februarie","martie","aprilie","mai","iunie","iulie","august","septembrie","octombrie","noiembrie","decembrie"];
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const luna=w=>w.length>=3&&w!=="marti"?LUNI.findIndex(l=>l.startsWith(w)):-1;

/* „13 feb”, „13.02.2027”, „februarie”, „mâine”, „weekendul viitor”, „luna trecută” → {ok(zi), rest} sau null */
function perioada(text,azi){
  const s=" "+fara(text).replace(/\s+/g," ").trim()+" ",[Y,M,D]=azi.split("-").map(Number),zi=(y,m,d)=>iso(new Date(y,m,d)),pl=n=>zi(Y,M-1,D+n);
  const gata=(m,ok)=>({ok,rest:(s.slice(0,m.index)+" "+s.slice(m.index+m[0].length)).trim()}),intre=(m,a,b)=>gata(m,z=>z>=a&&z<=b);
  const pe=(m,z,l,an)=>{const mz=`-${String(l).padStart(2,"0")}-${String(z).padStart(2,"0")}`;return z>=1&&z<=31&&l>=1&&l<=12?gata(m,an?x=>x===an+mz:x=>x.slice(4)===mz):null};
  const an=a=>a?(a.length===2?"20"+a:a):"";let m,r;
  if(m=s.match(/ (\d{4})-(\d{1,2})-(\d{1,2})(?= )/))return pe(m,+m[3],+m[2],m[1]);
  if((m=s.match(/ (\d{1,2})[./-](\d{1,2})(?:[./-](\d{4}|\d{2}))?\.?(?= )/))&&(r=pe(m,+m[1],+m[2],an(m[3]))))return r;
  if(m=s.match(/ (\d{1,2}) ([a-z]{3,})\.?(?: (\d{4}))?(?= )/)){const l=luna(m[2]);if(l>=0&&(r=pe(m,+m[1],l+1,m[3])))return r}
  if(m=s.match(/ (azi|astazi|maine|poimaine|ieri|alaltaieri)(?= )/)){const n={azi:0,astazi:0,maine:1,poimaine:2,ieri:-1,alaltaieri:-2}[m[1]];return intre(m,pl(n),pl(n))}
  const w=(new Date(Y,M-1,D).getDay()+6)%7,cand=x=>/^vi/.test(x||"")?1:/^tre/.test(x||"")?-1:0;
  if(m=s.match(/ week-?end(?:ul)?(?: (asta|acesta|viitor|trecut))?(?= )/)){const n=7*cand(m[1])-w;return intre(m,pl(n+4),pl(n+6))}
  if(m=s.match(/ saptamana (asta|aceasta|viitoare|trecuta)(?= )/)){const n=7*cand(m[1])-w;return intre(m,pl(n),pl(n+6))}
  if(m=s.match(/ luna (asta|aceasta|viitoare|trecuta)(?= )/)){const n=cand(m[1]);return intre(m,zi(Y,M-1+n,1),zi(Y,M+n,0))}
  if(m=s.match(/ anul (asta|acesta|viitor|trecut)(?= )/)){const y=Y+cand(m[1]);return gata(m,z=>z.startsWith(y+"-"))}
  for(const x of s.matchAll(/ ([a-z]{3,})(?: (\d{4}))?(?= )/g)){const l=x[1]==="mai"||x[1].length>3?luna(x[1]):-1;if(l>=0){const mm=String(l+1).padStart(2,"0");return gata(x,z=>z.slice(5,7)===mm&&(!x[2]||z.startsWith(x[2])))}}
  return null}

/* cât de departe e ce a scris de începutul cuvântului: litere greșite, lipsă, în plus sau inversate */
function aproape(w,c){const max=w.length>=8?2:1;if(w.length<4||c.length<w.length-max||/\d/.test(w)||(w[0]!==c[0]&&w[0]!==c[1]&&w[1]!==c[0]))return false;
  c=c.slice(0,w.length+max);let a=null,b=Array.from({length:c.length+1},(_,i)=>i);
  for(let i=1;i<=w.length;i++){const n=[i];let mic=i;for(let j=1;j<=c.length;j++){let v=Math.min(b[j]+1,n[j-1]+1,b[j-1]+(w[i-1]===c[j-1]?0:1));if(a&&j>1&&w[i-1]===c[j-2]&&w[i-2]===c[j-1])v=Math.min(v,a[j-2]+1);n[j]=v;if(v<mic)mic=v}
    if(mic>max)return false;a=b;b=n}
  return Math.min(...b)<=max}

/* pregătirea listei, o dată, nu la fiecare literă */
const index=L=>L.map(x=>({x,T:cuv(x.t),t:nrm(x.t),K:cuv(x.k).concat(cuv(x.s)),N:cuv(x.n),P:cuv(x.tip),Z:x.z?x.z.split("-"):[],tel:x.tel?String(x.tel).replace(/\D/g,"").replace(/^(00)?40|^0/,""):""}));
const are=(L,w)=>{for(const c of L)if(c.startsWith(w))return true;return false};
/* un cuvânt față de un lucru: 0 = nu se potrivește; în nume valorează cel mai mult */
function unCuvant(w,r,o,gres){
  if(o.T.length&&o.T[0].startsWith(w))return o.T[0]===w?18:16;if(are(o.T,w))return o.T.includes(w)?12:10;
  if(w.length>3&&o.t.includes(w))return 5;if(are(o.K,w))return 4;
  if(r!==w&&are(o.T,r))return 9;
  if(are(o.P,w)||(r!==w&&are(o.P,r)))return 3;if(are(o.N,w)||(r!==w&&(are(o.K,r)||are(o.N,r))))return 2.5;if(o.Z.includes(w))return 3;
  if(gres){if(o.T.some(c=>aproape(w,c)))return 3;if(o.x.id&&o.K.some(c=>aproape(w,c)))return 1;if(o.P.some(c=>aproape(w,c)))return 1}
  return 0}
function nota(W,o,gres){let p=0;for(const [w,r] of W){const v=unCuvant(w,r,o,gres);if(!v)return -1;p+=v}return p}

/* opt: {azi, ales:[{q,k,n}]}. Dă {R:[lucrurile, în ordine], W:cuvintele, gresit, data} */
function cauta(I,text,opt){
  const azi=opt.azi,q=nrm(text),toate=q?q.split(" "):[];if(!toate.length)return {R:[],W:[],gresit:false,data:false};
  const per=c=>c.map(w=>[w,w.length>4?radacina(w):w]),fl=c=>{const f=c.filter((w,i)=>i===c.length-1||!LEG.has(w));return f.length?f:c},flt=c=>{const f=c.filter(w=>!LEG.has(w));return f.length?f:c};
  const cif=/^[\d\s+().-]+$/.test(String(text).trim())?String(text).replace(/\D/g,"").replace(/^(00)?40|^0/,""):"",A=new Map();
  (opt.ales||[]).forEach(a=>{if(q.length>1&&(a.q.startsWith(q)||q.startsWith(a.q)))A.set(a.k,Math.max(A.get(a.k)||0,8*Math.min(a.n,3)))});
  const P=perioada(text,azi),Wp=P?per(flt(cuv(P.rest)).filter(w=>!LEG.has(w))):null,peste=zi=>{const d=new Date(azi+"T12:00:00");d.setDate(d.getDate()+zi);return iso(d)},sapt=peste(7);
  const trece=(W,gres)=>{const R=[];for(const o of I){const x=o.x;let p=W?nota(W,o,gres):-1;
      if(cif.length>=4&&o.tel&&o.tel.includes(cif))p=Math.max(p,50);
      if(P&&x.z&&P.ok(x.z)){const v=nota(Wp,o,gres);if(v>=0)p=Math.max(p,v+14)}
      if(p<0)continue;
      if(W&&W.length>1&&o.t.startsWith(q))p+=4;
      if(x.id)p+=x.id.startsWith("a-")?0:3;if(x.z&&x.z>=azi)p+=x.z<=sapt?3:2;p+=(x.pl||0)+(A.get(x.key)||0);R.push({o,p})}return R};
  let W=per(fl(toate)),gresit=false,R=trece(W);
  if(!R.length){const W2=per(flt(toate));if(W2.length!==W.length){W=W2;R=trece(W)}}
  if(!R.length){R=trece(W,true);gresit=!!R.length}
  /* la 1-3 litere, „Rețetă” sau „Contract” din rândul mic nu aduce toate rețetele și contractele, dacă există nume potrivite */
  if(W.length===1&&W[0][0].length<=3&&R.some(r=>are(r.o.T,W[0][0])))R=R.filter(r=>r.o.x.id||are(r.o.T,W[0][0])||are(r.o.K,W[0][0])||A.has(r.o.x.key)||(P&&r.o.x.z&&P.ok(r.o.x.z)));
  R.sort((a,b)=>{if(a.p!==b.p)return b.p-a.p;const x=a.o.x.z||"",y=b.o.x.z||"",c=x<y?-1:x>y?1:0;return x&&y&&x<azi&&y<azi?-c:c});   // viitoare: întâi cel mai apropiat; trecute: întâi cel mai recent
  return {R:R.map(r=>r.o.x),W:[...new Set(W.flat())],gresit,data:!!P}}

/* „am dat 300 lei pe gheață la Metro”, „încasat 500 euro avans Ioana” → formularul gata completat; {tip,suma,moneda,nota} sau null */
function suma(text){const s=String(text),m=s.match(/(\d+(?:[.,]\d{1,2})?)\s*(lei|ron|euro|eur|€)(?![a-zăâîșț])/i);if(!m)return null;
  const C=cuv(s.replace(m[0]," ")),out=C.find(w=>/^(cheltu|dat$|platit|plat[ai]|cumparat|bon)/.test(w)),inn=C.find(w=>/^(incas|primit)/.test(w));if(!out&&!inn)return null;
  let L=s.replace(m[0]," ").split(/\s+/).filter(Boolean).filter(w=>nrm(w)!==(out||inn));while(L.length&&(!nrm(L[0])||LEG.has(nrm(L[0]))))L.shift();while(L.length&&LEG.has(nrm(L[L.length-1])))L.pop();
  const nota=L.join(" ");return {tip:out?"out":"in",suma:m[1],moneda:/^(e|€)/i.test(m[2])?"EUR":"RON",nota:nota.charAt(0).toUpperCase()+nota.slice(1)}}

/* bucata din notițe în care s-a găsit cuvântul */
function bucata(n,W){const L=String(n||"").split(/\s+/),i=L.findIndex(c=>W.some(w=>w.length>2&&cuv(c).some(y=>y.startsWith(w))));return i<0?"":`${i>4?"… ":""}${L.slice(Math.max(0,i-4),i+6).join(" ")}${i+6<L.length?" …":""}`}
const API={LEG,nrm,cuv,radacina,perioada,aproape,index,cauta,suma,bucata};
if(typeof module!=="undefined"&&module.exports)module.exports=API;else window.CPCauta=API;
})();
