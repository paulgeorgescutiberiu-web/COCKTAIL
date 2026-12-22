/* „După program” (cadoul de Crăciun 2026): calculele, fără ecran. Le folosesc paginile din cadou/ și testele. */
(function(rad){
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const zi=s=>{const [y,m,d]=String(s).split("-").map(Number);return new Date(y,m-1,d)};
const cifre=s=>{const m=String(s==null?"":s).match(/\d+/);return m?+m[0]:0};
/* întâmplare repetabilă: aceeași seară iese la fel de fiecare dată */
function zar(s){let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- Anul în stele: evenimentele unui an, din contracte + fișe + ce ai ales din Google Calendar, fără dubluri ---------- */
function anul(o){const {C,an}=o,din=d=>String(d||"").slice(0,4)===String(an),out=[];
  const toate=(o.contracte||[]).filter(c=>c&&c.dataEv),ct=toate.filter(c=>din(c.dataEv)),idCt=new Set(toate.map(c=>c.id));
  const F=[],vaz=new Set();(o.fise||[]).forEach(f0=>{const f={...f0,n:eon(f0.n)};const k=f.d+"|"+String(f.n).toUpperCase();if(!din(f.d)||vaz.has(k))return;vaz.add(k);F.push(f)});
  ct.forEach(c=>{const f=F.find(f=>f.ct===c.id);out.push({d:c.dataEv,ora:c.oraEv||(f&&f.ora)||"",n:C.titlu(c.locatie||c.nume||"Fără nume"),inv:cifre(c.invitati)||cifre(f&&f.inv),s:"contract"})});
  /* fișa fără cod de contract: întâi după nume (o versiune mai veche a fișei unui contract), apoi, dacă în ziua aceea e un contract fără fișă, poate e chiar el: nu o număr */
  const rest=F.filter(f=>!(f.ct&&idCt.has(f.ct))).map((f,i)=>({...f,id:"f"+i,inv0:cifre(f.inv)}));
  const libF=strange(C.faraContract(C.faraContract(rest,ct,{}),ct.filter(c=>!F.some(f=>f.ct===c.id)),{}).filter(f=>!f.poate));
  libF.forEach(f=>out.push({d:f.d,ora:f.ora||"",n:f.n,inv:f.inv0||f.inv||0,s:"fișă",nb:f.nb}));
  const pseudo=ct.concat(libF.map(f=>({id:"p"+f.id,dataEv:f.d,locatie:f.n})));
  C.faraContract((o.calendar||[]).filter(e=>din(e.d)).map(e=>({...e,n:eon(e.n)})),pseudo,{}).forEach(e=>out.push({d:e.d,ora:e.ora||"",n:e.n,inv:e.inv||0,s:"calendar"}));
  return out.sort((a,b)=>(a.d+(a.ora||"99")).localeCompare(b.d+(b.ora||"99")))}
/* un eveniment împărțit pe mai multe baruri are câte o fișă pe bar: îl număr o dată.
   „X · BAR 1, BAR 2” (împărțit din aplicație): invitații sunt deja împărțiți, îi adun. Fișe din aceeași zi, cu același număr de invitați și un nume propriu comun: același eveniment, scris de mână. */
const eon=s=>String(s||"").replace(/\bE[.\s]*ON\b/gi,"Eon"),COMUN=/^(nunt|botez|cununi|petrecer|major|anivers|corporate|even|dreapta|stanga|scena|brad|centru|intrare|teras|sala|salon|hotel|restaurant|pensiun|sibiu|bar$|baruri$|party$|gala$|barman|cocktail)/;
const proprii=s=>curat(s).split(" ").filter(x=>x.length>2&&!/^\d+$/.test(x)&&!COMUN.test(x));
function strange(L){const G=[];L.forEach(f=>{const b=String(f.n).match(/^(.*?)\s*·?\s*BAR\s*\d+\s*$/i),baza=b&&b[1].toUpperCase(),w=proprii(f.n);
    const g=G.find(g=>g.d===f.d&&(baza?g.baza===baza:!g.baza&&f.inv0>0&&g.inv0===f.inv0&&g.w.some(x=>w.includes(x))));
    if(!g){G.push({...f,baza,w,nb:1,n:baza?b[1]:f.n});return}g.nb++;if(baza)g.inv0+=f.inv0;else g.w=g.w.filter(x=>w.includes(x))});
  return G.map(g=>g.nb<2?g:{...g,n:`${g.baza?g.n:g.w.map(x=>x[0].toUpperCase()+x.slice(1)).join(" ")} (${g.nb} baruri)`})}
const EVENIMENT=/nunt|botez|cununi|major|anivers|corporate|petrecer|party|banchet|gal[aă]\b|bar mobil|cocktail|barman/i;
const pareEveniment=e=>EVENIMENT.test(e.n)||(e.att||[]).length>0||e.inv>=20;
function cifreleAnului(L,azi){const luni=Array(12).fill(0),zile={},sapt={};let inv=0,cuInv=0;
  L.forEach(e=>{const d=zi(e.d);luni[d.getMonth()]++;zile[e.d]=(zile[e.d]||0)+1;const l=new Date(d);l.setDate(d.getDate()-(d.getDay()+6)%7);const k=iso(l);sapt[k]=(sapt[k]||0)+1;if(e.inv){inv+=e.inv;cuInv++}});
  const mx=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]||null,mare=L.filter(e=>e.inv).sort((a,b)=>b.inv-a.inv)[0]||null;
  let pauza=null;for(let i=1;i<L.length;i++){const z=Math.round((zi(L[i].d)-zi(L[i-1].d))/864e5);if(!pauza||z>pauza.z)pauza={z,de:L[i-1].d,pana:L[i].d}}
  return {n:L.length,trecute:L.filter(e=>e.d<azi).length,inv,cuInv,luni,varf:luni.indexOf(Math.max(...luni)),ziPlina:mx(zile),saptPlina:mx(sapt),mare,pauza,sambete:L.filter(e=>zi(e.d).getDay()===6).length}}

/* ---------- Seara simulată: oaspeții vin la bar, barmanii lucrează ---------- */
/* cât de aglomerat e barul de-a lungul serii (0 = început, 1 = final) */
const RITM={nunta:[[0,.10,2.1],[.10,.35,.6],[.35,.55,1.1],[.55,.8,1.35],[.8,1,.55]],firma:[[0,.15,1.7],[.15,.4,1],[.4,.7,1.3],[.7,1,.45]],egal:[[0,1,1]]};
function seara(o){const r=zar(o.samanta||7),T=o.ore*3600,P=RITM[o.ritm]||RITM.nunta,sum=P.reduce((a,p)=>a+(p[1]-p[0])*p[2],0),N=Math.round(o.invitati*o.pahare),L=[];
  for(let i=0;i<N;i++){let x=r()*sum,t=0;for(const p of P){const w=(p[1]-p[0])*p[2];if(x<=w){t=p[0]+x/p[2];break}x-=w}L.push(Math.min(t,.999)*T)}
  L.sort((a,b)=>a-b);const lib=Array(o.barmani).fill(0),C=[];let ocup=0,gata=0;
  L.forEach(t=>{let b=0;for(let i=1;i<lib.length;i++)if(lib[i]<lib[b])b=i;const st=Math.max(t,lib[b]),dur=o.sec*(.6+.8*r());lib[b]=st+dur;ocup+=dur;gata=Math.max(gata,lib[b]);C.push({t,st,end:st+dur,b})});
  const w=C.map(c=>c.st-c.t).sort((a,b)=>a-b),q=p=>w.length?w[Math.min(w.length-1,Math.floor(p*w.length))]:0;
  return {C,N,T,gata,medie:w.reduce((a,b)=>a+b,0)/(w.length||1),p90:q(.9),max:w[w.length-1]||0,ocupat:ocup/(o.barmani*Math.max(T,gata)||1)}}
/* mai multe seri la rând pentru 1–4 barmani; destui = 9 din 10 oaspeți așteaptă cel mult `prag` secunde */
function compara(o,seri=15,prag=240){const R=[1,2,3,4].map(b=>{let m=0,p=0,x=0,oc=0;for(let s=1;s<=seri;s++){const S=seara({...o,barmani:b,samanta:s*97});m+=S.medie;p+=S.p90;x+=S.max;oc+=S.ocupat}return {b,medie:m/seri,p90:p/seri,max:x/seri,ocupat:oc/seri}});
  const bun=R.find(x=>x.p90<=prag);return {R,bun:bun?bun.b:0}}

/* ---------- Laboratorul ---------- */
/* la 100 ml: tărie (%), zahăr (g), aciditate (g). Sucurile și spirtoasele: valori uzuale; premixurile casei: presupunere, nu le-am măsurat. k = articolul din lista de prețuri */
const ING={
  vodka:["Vodka","baza",40,0,0,"#e9eef0","VODKA 1L"],gin:["Gin","baza",40,0,0,"#e4eeea","GIN"],rom:["Rom","baza",40,0,0,"#eadfc0","ROM 1L"],whiskey:["Whiskey","baza",40,0,0,"#c98a3a","JAMESON"],
  amaretto:["Amaretto","baza",28,24,0,"#b5652a","AMARETTO"],aperol:["Aperol","baza",11,25,.1,"#f0592a","APEROL"],
  lamaie:["Suc de lămâie","acru",0,2,6,"#f2e27a","FRESH LAMAIE"],lime:["Suc de lime","acru",0,1.5,6,"#cfe08a",""],
  erasmus:["Premix Erasmus","dulce",0,50,.4,"#d9b95a","ERASMUS",1],harmony:["Premix Harmony","dulce",0,50,.4,"#e8b7c4","HARMONY",1],platon:["Premix Platon","dulce",0,50,.4,"#e79a7c","PLATON",1],hugo:["Premix Hugo","dulce",0,50,.4,"#dfe6b0","HUGO",1],
  passiflora:["Premix Passiflora","dulce",0,45,1.2,"#f2a41f","PORNSTAR",1],wsour:["Premix Whiskey Sour","dulce",0,55,.2,"#c58b55","WHISKEY SOUR",1],zahar:["Sirop de zahăr 1:1","dulce",0,61,0,"#f4f0e2",""],
  ananas:["Suc de ananas","suc",0,12,.7,"#f3d04e",""],portocale:["Suc de portocale","suc",0,9,.8,"#f59a2b","ORANGE"],cranberry:["Suc de cranberry","suc",0,11,.8,"#b3213a","CRANBERRY"],mar:["Suc de măr verde","suc",0,10.5,.5,"#b9d25a","MAR VERDE"],aloe:["Suc de aloe vera","suc",0,9,.2,"#dbe8d0","ALOE 1,5L"],grapefruit:["Suc de grapefruit","suc",0,8,1.4,"#f08a72",""],
  minerala:["Apă minerală","top",0,0,0,"#eef4f3","APA MINERALA"],tonica:["Apă tonică","top",0,8.5,.4,"#e8efe6","KINLEY 1,5"],cola:["Cola","top",0,10.6,.1,"#4a2414","COLA 1 L"],prosecco:["Prosecco","top",11,1.2,.6,"#f1e3a4","PROSECCO"]};
const ing=k=>{const x=ING[k];return x&&{k,n:x[0],g:x[1],abv:x[2],z:x[3],a:x[4],col:x[5],pret:x[6],casa:!!x[7]}};
function pahar(L){let v=0,alc=0,z=0,a=0,sh=0,casa=false;L.forEach(([k,ml])=>{const i=ing(k);if(!i||!(ml>0))return;v+=ml;alc+=ml*i.abv/100;z+=ml*i.z/100;a+=ml*i.a/100;if(i.g!=="top")sh+=ml;if(i.casa)casa=true});
  const apa=sh*.25,V=v+apa,raport=a>0?z/a:null,abv=V?alc/V*100:0,ac=V?a/V*100:0;let gust,sfat="";
  if(!v){gust="gol";sfat="Pune ceva în pahar."}
  else if(ac<.2){gust=z/V*100>4?"dulce":"fără aciditate";sfat=z/V*100>4?"Nimic nu taie dulceața: încearcă 15–20 ml de lămâie sau lime.":"E sec și fără aciditate, ca un highball. Dacă vrei mai mult gust, adaugă citrice sau un premix."}
  else if(raport<5){gust="acru";const e=(7.5*a-z)/.5;sfat=`Prea acru. Cam ${Math.max(5,Math.round(e/5)*5)} ml în plus de premix l-ar aduce la echilibru.`}
  else if(raport>12){gust="dulce";const e=(z/8.5-a)/.06;sfat=`Prea dulce. Cam ${Math.max(5,Math.round(e/5)*5)} ml în plus de lămâie l-ar aduce la echilibru.`}
  else{gust="echilibrat";sfat="Dulcele și acrul se țin unul pe altul."}
  if(abv>22)sfat+=" E tare: la un bar deschis s-ar simți repede.";
  if(V>380)sfat+=" Depășește un pahar obișnuit.";
  return {v,V,apa,alc,abv,z,a,raport,gust,sfat,casa,portii:alc*.789/10}}
/* costul, din lista de prețuri din aplicație (rândurile ei: k, pret, unit); ce nu are preț se spune pe nume */
const mlDin=u=>{const m=String(u||"").match(/(\d+(?:[.,]\d+)?)\s*ml/i);return m?parseFloat(m[1].replace(",",".")):0};
function cost(L,rows){let s=0;const fara=[];L.forEach(([k,ml])=>{if(!(ml>0))return;const i=ing(k),r=i&&i.pret&&(rows||[]).find(r=>r.k===i.pret&&mlDin(r.unit)&&Number(r.pret)>0);if(r)s+=ml*Number(r.pret)/mlDin(r.unit);else if(i)fara.push(i.n.toLowerCase())});return {lei:s,fara}}
const culoare=L=>{let t=0,c=[0,0,0];L.forEach(([k,ml])=>{const i=ing(k);if(!i||!(ml>0))return;const g=parseInt(i.col.slice(1),16),w=ml*(i.g==="top"&&k!=="cola"?.35:1);t+=w;c[0]+=(g>>16)*w;c[1]+=(g>>8&255)*w;c[2]+=(g&255)*w});return t?`rgb(${c.map(x=>Math.round(x/t)).join(",")})`:"#dfe6df"};
const NUME={
  sour:[["Diogene","Fără nimic în plus. Restul e decor."],["Seneca","Scurt, sever, cu o blândețe la final."],["Epictet","Ține de tine doar cum îl bei."],["Zenon","Pare că nu se termină niciodată."]],
  lung:[["Heraclit","Nu bei de două ori același pahar."],["Hypatia","Limpede la vedere, complicat la gândit."],["Montaigne","Se lungește frumos, ca o conversație bună."],["Tales","Totul pornește de la apă."]],
  zero:[["Pitagora","Proporția face toată treaba."],["Marc Aureliu","Dimineața de după, fără regrete."],["Spinoza","Tot ce trebuie e deja înăuntru."]]};
/* o rețetă la întâmplare, dar care iese echilibrată; cu = ingredientul pe care trebuie să-l aibă */
function inventeaza(sam,o){o=o||{};const r=zar(sam),al=A=>A[Math.floor(r()*A.length)],intre=(a,b)=>Math.round((a+r()*(b-a))/5)*5;
  for(let i=0;i<400;i++){const fel=o.zero?"zero":al(["sour","lung"]),L=[];
    if(fel!=="zero")L.push([al(["vodka","gin","rom","whiskey"]),40]);
    L.push([al(["lamaie","lime"]),intre(15,25)],[al(["erasmus","harmony","platon","hugo","passiflora","wsour"]),intre(10,25)]);
    L.push([o.cu||al(["ananas","portocale","cranberry","mar","aloe","grapefruit"]),intre(fel==="sour"?20:40,fel==="sour"?40:70)]);
    if(fel!=="sour")L.push([fel==="zero"?al(["minerala","tonica"]):al(["minerala","tonica","prosecco"]),intre(50,90)]);
    const p=pahar(L);if(p.gust==="echilibrat"&&p.raport>6&&p.raport<10.5){const [n,d]=al(NUME[fel]);return {n,d,L}}}
  return {n:"Socrate a plecat acasă",d:"",L:[["lamaie",20],["harmony",20],[o.cu||"cranberry",60],["minerala",60]]}}

/* ---------- Ultima comandă: rețetele adevărate din rețetar ---------- */
const curat=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\(.*?\)/g," ").replace(/\b(suc|fresh|sirop|premix|de|proaspat|stors|especial|bitter)\b/g," ").replace(/[^a-z0-9]+/g," ").trim();
/* „Rom” și „Rom Especial”, „Suc de lămâie” și „Fresh de lămâie” s-ar confunda pe tavă; premixul Whiskey Sour și whiskey-ul, nu */
const seConfunda=(a,b)=>{const p=s=>/premix/i.test(s);if(p(a)!==p(b))return false;return curat(a)===curat(b)};
const reteteJoc=(R,fel)=>(R||[]).filter(r=>r&&r.sec!==""&&r.sec!=null&&(r.ing||[]).length>=2&&r.ing.length<=6&&(fel==="zero"?r.zero:fel==="sig"?r.sec==="sig":true));
function tava(r,R,rnd,n){const bune=[...new Set(r.ing.map(i=>i.n))],alte=[];[...new Set(R.flatMap(x=>(x.ing||[]).map(i=>i.n)))].map(x=>[rnd(),x]).sort((a,b)=>a[0]-b[0]).forEach(([,x])=>{if(bune.length+alte.length<n&&![...bune,...alte].some(b=>seConfunda(b,x)))alte.push(x)});
  return [...bune,...alte].map(x=>[rnd(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])}
const corect=(r,ales)=>{const b=new Set(r.ing.map(i=>i.n));return b.size===ales.length&&ales.every(x=>b.has(x))};

/* ---------- Jurnalul deciziilor: cât de sigur erai față de cât de des a ieșit ---------- */
function calibrare(D){const J=(D||[]).filter(d=>d.iesit===true||d.iesit===false);if(!J.length)return null;const s=J.reduce((a,d)=>a+(+d.sigur||0),0)/J.length,h=J.filter(d=>d.iesit).length/J.length*100;return {n:J.length,sigur:Math.round(s),iesit:Math.round(h),dif:Math.round(s-h)}}

/* ---------- Anul care vine ---------- */
function sambete(an,L,azi){const out=Array.from({length:12},()=>[]),n={};L.forEach(e=>{n[e.d]=(n[e.d]||0)+1});for(let d=new Date(an,0,1);d.getFullYear()===an;d.setDate(d.getDate()+1))if(d.getDay()===6){const k=iso(d);out[d.getMonth()].push({d:k,n:n[k]||0,trecut:k<azi})}return out}
function plan(o){const venit=(+o.venit||0),prof=(+o.profit||0)+venit*(+o.scump||0)/100,lips=Math.max(0,(+o.tinta||0)-(+o.avute||0)*prof),ev=prof>0?Math.ceil(lips/prof-1e-9):null;return {profEv:prof,evNoi:ev,total:ev==null?null:ev+(+o.avute||0),cereri:ev==null||!(o.conv>0)?null:Math.ceil(ev*10/o.conv-1e-9)}}
/* mediile din evenimentele cu rentabilitatea calculată (Contracte → Rentabilitate) */
function medii(CT){const R=(CT||[]).filter(c=>c.rent&&c.rent.calc&&Number(c.rent.calc.venit)>0);if(!R.length)return null;const m=k=>Math.round(R.reduce((a,c)=>a+Number(c.rent.calc[k]||0),0)/R.length);return {n:R.length,venit:m("venit"),profit:m("profit")}}

const X={eon,iso,zi,cifre,zar,anul,pareEveniment,cifreleAnului,seara,compara,ING,ing,pahar,cost,culoare,inventeaza,seConfunda,reteteJoc,tava,corect,calibrare,sambete,plan,medii};
if(typeof module!=="undefined"&&module.exports)module.exports=X;else rad.CadouCalc=X;
})(typeof window!=="undefined"?window:globalThis);
