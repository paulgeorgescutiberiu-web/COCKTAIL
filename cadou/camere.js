/* „După program”: Anul tău · Seara simulată · Laboratorul */
(function(){
const K=window.__cadou;if(!K)return;const {esc,pl,nr,X,C,F,LIN,spune}=K,LUNI=C.MON,TAU=Math.PI*2;
const data=(d,an)=>{const x=X.zi(d);return `${x.getDate()} ${LUNI[x.getMonth()]}${an?" "+x.getFullYear():""}`};

/* ---------- Anul tău ---------- */
let FISE=null;
async function fise(){if(FISE)return FISE;const cp=window.__cp,out=[],vaz=new Set();let lipsa=0;
  const pune=v=>{if(!v||!v.aoa||vaz.has(v.fileName))return;vaz.add(v.fileName);const D=cp.parseAOA(v.aoa,v.fileName);D.events.forEach(e=>{const d=e.date||D.title.date;if(d)out.push({n:e.name,d:X.iso(d),ora:e.time||"",inv:e.persons,ct:e.ct||""})})};
  try{pune(cp.evd())}catch(e){}
  let L=[];try{L=await window.__arh.list()}catch(e){lipsa++}
  (await Promise.all(L.map(x=>window.__arh.get(x.k).catch(()=>{lipsa++;return null})))).forEach(v=>{try{pune(v)}catch(e){}});
  out.lipsa=lipsa;if(!lipsa)FISE=out;return out}
const PERS=/^\s*(🏋|🏃|🧘|✅|💰|🔔|orchestra\b)/iu;
/* ce ai bifat aici; dacă nu ai bifat încă, ce a adus Sezonul din calendar și pare eveniment */
let SEZ=null;
K.dinCalendar=an=>{const a=(K.st.stele||{})["a"+an];return a?a.ev||[]:((SEZ||{}).ev||[]).filter(e=>!((SEZ.ign||{})[e.id])&&X.pareEveniment(e))};
K.areCalendar=an=>!!(K.st.stele||{})["a"+an]||!!(SEZ&&SEZ.at&&an>+SEZ.at.slice(0,4));
const sez=async()=>{if(!SEZ)try{const d=await K.F.fs.doc(`${F.base}/privat/sezon`).get();SEZ=d.exists?d.data()||{}:{}}catch(e){SEZ={}}};
K.anul=async an=>X.anul({C,an,contracte:K.contracte(),fise:(await sez(),await fise()),calendar:K.dinCalendar(an)});
K.camere.stele=el=>{let an=K.anCerut||new Date().getFullYear(),L=[];K.anCerut=0;let P=[],sel=-1,viu=true,opr=null,cauta="",gasite=null,tot=1,lipsa=0;
  el.innerHTML=`<p class="cd-int">Fiecare stea e un eveniment. Anul merge în cerc, cu ianuarie sus; cu cât au fost mai mulți invitați, cu atât steaua e mai mare. Atinge una ca să vezi ce seară a fost.</p>
    <div class="cd-seg" data-ani></div><div class="cd-cer"><canvas role="img"></canvas><p class="cd-stea" aria-live="polite"></p></div><div data-jos></div>`;
  const cv=el.querySelector("canvas"),jos=el.querySelector("[data-jos]"),st=el.querySelector(".cd-stea");let W=0;
  const loc=(e,i,R)=>{const d=X.zi(e.d),z=(d-new Date(d.getFullYear(),0,1))/864e5/366,r=X.zar(i*131+7)();return {x:Math.sin(z*TAU)*R*(.5+.42*r),y:-Math.cos(z*TAU)*R*(.5+.42*r),r:2.2+Math.min(7,Math.sqrt(e.inv||30)/3)}};
  function cer(g,cx,cy,R,p,cuLuni){g.save();g.translate(cx,cy);
    g.strokeStyle="rgba(227,178,92,.16)";g.lineWidth=1;[.46,.96].forEach(k=>{g.beginPath();g.arc(0,0,R*k,0,TAU);g.stroke()});
    for(let m=0;m<12;m++){const a=m/12*TAU;g.beginPath();g.moveTo(Math.sin(a)*R*.46,-Math.cos(a)*R*.46);g.lineTo(Math.sin(a)*R*.96,-Math.cos(a)*R*.96);g.stroke();
      if(cuLuni){const b=(m+.5)/12*TAU;g.fillStyle="rgba(255,254,241,.62)";g.font=`600 ${Math.max(11,R*.062)}px Barlow,sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillText(LUNI[m].slice(0,3),Math.sin(b)*R*1.07,-Math.cos(b)*R*1.07)}}
    const Q=L.map((e,i)=>loc(e,i,R)),n=Q.length*p;g.strokeStyle="rgba(227,178,92,.5)";g.lineWidth=Math.max(1,R*.004);g.beginPath();Q.forEach((q,i)=>{if(i<n)i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.stroke();
    const azi=K.azi(),s=R/170;Q.forEach((q,i)=>{if(i>=n)return;const r=q.r*Math.max(.9,s);g.beginPath();g.arc(q.x,q.y,r,0,TAU);if(L[i].d<=azi){g.fillStyle="#F6DDA2";g.fill()}else{g.fillStyle="#17261F";g.fill();g.strokeStyle="#F6DDA2";g.lineWidth=1.5*Math.max(1,s*.7);g.stroke()}
      if(i===sel&&cuLuni!=="poza"){g.beginPath();g.arc(q.x,q.y,r+6,0,TAU);g.strokeStyle="#FFFEF1";g.lineWidth=2;g.stroke()}});
    g.fillStyle="#FFFEF1";g.textAlign="center";g.textBaseline="alphabetic";g.font=`400 ${R*.27}px Anton,sans-serif`;g.fillText(String(Math.floor(n+1e-6)),0,R*.07);g.font=`600 ${Math.max(12,R*.075)}px Barlow,sans-serif`;g.fillStyle="rgba(255,254,241,.75)";g.fillText(`evenimente în ${an}`,0,R*.19);g.restore();return Q}
  function des(){W=Math.min(620,cv.parentNode.clientWidth-8);if(W<80)return;const g=K.panza(cv,W,W);g.clearRect(0,0,W,W);P=cer(g,W/2,W/2,W/2/1.16,tot,true)}
  function anima(){if(opr)opr();if(LIN.matches||!L.length){tot=1;des();return}tot=0;opr=K.bucla(cv,dt=>{tot=Math.min(1,tot+dt/2.6);des();return tot<1})}
  function text(){const N=X.cifreleAnului(L,K.azi()),cal=K.dinCalendar(an),din=s=>L.filter(e=>e.s===s).length;
    cv.setAttribute("aria-label",`${N.n} evenimente în ${an}`);st.textContent=L.length?"":`Nu am găsit niciun eveniment în ${an}.`;let h="",q="";
    if(N.n){const f=[];f.push(`<li><b>${esc(LUNI[N.varf][0].toUpperCase()+LUNI[N.varf].slice(1))}</b> e luna cea mai plină: ${pl(N.luni[N.varf],"eveniment","evenimente")}.</li>`);
      if(N.ziPlina[1]>1)f.push(`<li><b>${esc(data(N.ziPlina[0]))}</b>: ${N.ziPlina[1]} evenimente în aceeași zi.</li>`);
      if(N.cuInv)f.push(`<li><b>${pl(N.inv,"invitat","invitați")}</b> ${N.cuInv<N.n?`la cele ${N.cuInv} din ${N.n} evenimente unde numărul e trecut`:"în total"}.</li>`);
      if(N.mare)f.push(`<li><b>${esc(N.mare.n)}</b> e seara cea mai mare: ${pl(N.mare.inv,"invitat","invitați")}, pe ${esc(data(N.mare.d))}.</li>`);
      if(cal.length&&N.pauza&&N.pauza.z>6)f.push(`<li><b>${pl(N.pauza.z,"zi","zile")}</b> e cea mai lungă pauză, din ${esc(data(N.pauza.de))} până pe ${esc(data(N.pauza.pana))}.</li>`);
      q=`<ul class="cd-fapte">${f.join("")}</ul><p><button type="button" class="btn primary" data-poza>Fă o imagine de păstrat</button></p><p class="ev-file">Imaginea are doar constelația și totalurile, fără nume de clienți.</p>`}
    h+=`<div class="cd-box"><h3>De unde știu</h3><p>${din("contract")} din contracte, ${din("fișă")} din fișele fără contract, ${din("calendar")} din Google Calendar.${lipsa?" Unele fișe vechi nu s-au putut citi, deci pot lipsi evenimente.":""} Aplicația e pornită din octombrie 2026, deci anul poate fi mai plin decât se vede aici.</p>`;
    if(gasite)h+=gasite.length?`<p>Bifează ce a fost eveniment. Am bifat eu ce pare.</p><div class="cd-bife">${gasite.map((e,i)=>`<label><input type="checkbox" data-gs="${i}"${e.ok?" checked":""}> <span>${esc(data(e.d))}, ${esc(e.n)}</span></label>`).join("")}</div><p><button type="button" class="btn primary" data-pune>Pune-le pe cer</button> <button type="button" class="btn" data-renunta>Renunță</button></p>`:`<p>Nu am găsit în calendar nimic în plus.</p>`;
    else h+=`<p><button type="button" class="btn" data-cal${cauta?" disabled":""}>${cauta?esc(cauta):cal.length?"Caută din nou în Google Calendar":`Completează ${an} din Google Calendar`}</button></p><p class="ev-file">Doar citesc calendarul; nu schimb nimic în el.</p>`;
    h+="</div>";jos.innerHTML=cal.length?q+h:h+q}   // cât timp anul nu e completat din calendar, asta stă prima
  async function incarca(m){sel=-1;st.textContent="Se adună stelele…";const a=an,ani=[...new Set([an,new Date().getFullYear(),...K.contracte().map(c=>+c.dataEv.slice(0,4))])].filter(y=>y>2012&&y<2100).sort();
    el.querySelector("[data-ani]").innerHTML=ani.map(y=>`<button type="button" data-an="${y}" aria-pressed="${y===an}">${y}</button>`).join("");
    const f=await fise();lipsa=f.lipsa;const l=await K.anul(a);if(!viu||a!==an)return;L=l;text();m===false?(tot=1,des()):anima()}
  async function calendar(){const a=an,out=[];try{const cit=async(x,y)=>{const R=await window.__gcal.range(X.iso(x),X.iso(y));if(R.length<240||X.iso(x)>=X.iso(y))return R;const m=C.addDays(x,Math.floor((y-x)/1728e5));return [...await cit(x,m),...await cit(C.addDays(m,1),y)]};
      for(let m=0;m<12;m++){if(!viu||a!==an)return;cauta=`Citesc ${LUNI[m]}…`;text();(await cit(new Date(a,m,1),new Date(a,m+1,0))).forEach(e=>{const s=e.start||{},d=String(s.dateTime||s.date||"");if(!d||!e.summary||PERS.test(e.summary)||out.some(x=>x.id===e.id))return;out.push({id:e.id,n:X.eon(e.summary.replace(/^[✔✓️\s]+/u,"").slice(0,90)),d:d.slice(0,10),ora:s.dateTime?d.slice(11,16):"",att:(e.attachments||[]).map(f=>({id:String(f.fileId||f.fileUrl||""),t:""})).filter(f=>f.id)})})}
      const ale=new Set((((K.st.stele||{})["a"+a]||{}).ev||[]).map(e=>e.id)),baza=X.anul({C,an:a,contracte:K.contracte(),fise:await fise(),calendar:[]}).map((e,i)=>({id:"b"+i,dataEv:e.d,locatie:e.n}));
      cauta="";if(!viu||a!==an)return;gasite=C.faraContract(out.filter(e=>e.d.slice(0,4)===String(a)),baza,{}).map(e=>({...e,ok:ale.has(e.id)||X.pareEveniment(e)}))}
    catch(e){cauta="";spune(e&&e.msg||"Nu am putut citi calendarul. Verifică internetul și conectarea la Google.")}if(viu&&a===an)text()}
  async function poza(){try{await document.fonts.ready}catch(e){}const c=document.createElement("canvas");c.width=1080;c.height=1350;const g=c.getContext("2d"),N=X.cifreleAnului(L,K.azi());g.fillStyle="#17261F";g.fillRect(0,0,1080,1350);cer(g,540,560,430,1,"poza");
    g.textAlign="center";g.fillStyle="#E3B25C";g.font="400 64px Anton,sans-serif";g.fillText("Cocktail Philosophy",540,1160);g.fillStyle="#FFFEF1";g.font="600 34px Barlow,sans-serif";g.fillText(`${an}: ${pl(N.n,"eveniment","evenimente")}${N.cuInv===N.n?`, ${pl(N.inv,"invitat","invitați")}`:""}`,540,1222);
    const b=await new Promise(r=>c.toBlob(r,"image/png")),f=new File([b],`Cocktail Philosophy ${an}.png`,{type:"image/png"});
    if(matchMedia("(pointer:coarse)").matches&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e&&e.name==="AbortError")return}}
    const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);spune("Imaginea e descărcată.")}
  const click=async e=>{const q=s=>e.target.closest(s);let b;if(b=q("[data-an]")){an=+b.dataset.an;gasite=null;cauta="";incarca();return}
    if(q("[data-cal]")){calendar();return}if(q("[data-renunta]")){gasite=null;text();return}if(q("[data-poza]")){poza();return}
    if(q("[data-pune]")){const ev=gasite.filter((g,i)=>{const c=el.querySelector(`[data-gs="${i}"]`);return c&&c.checked}).map(({id,n,d,ora,inv})=>({id,n,d,ora,inv}));if(await K.scrie({stele:{["a"+an]:{ev,at:new Date().toISOString()}}})){gasite=null;incarca()}return}
    if(q("canvas")){const r=cv.getBoundingClientRect(),x=e.clientX-r.left-W/2,y=e.clientY-r.top-W/2;let m=24,k=-1;P.forEach((p,i)=>{const d=Math.hypot(p.x-x,p.y-y);if(d<m){m=d;k=i}});sel=k;des();const s=L[k];st.textContent=s?`${s.n}, ${data(s.d)}${s.ora?", ora "+s.ora:""}${s.inv?", "+pl(s.inv,"invitat","invitați"):""}`:""}};
  el.addEventListener("click",click);const rs=()=>des();addEventListener("resize",rs);incarca();
  return()=>{viu=false;if(opr)opr();removeEventListener("resize",rs)}};

/* ---------- Seara simulată ---------- */
K.camere.seara=el=>{const o={invitati:150,barmani:2,ore:10,pahare:4,sec:45,ritm:"nunta",...(K.st.seara||{})};let opr=null,merge=false,t=0,S=null,g=null,W=0;
  const viit=K.contracte().filter(c=>c.dataEv>=K.azi()&&X.cifre(c.invitati)).sort((a,b)=>a.dataEv.localeCompare(b.dataEv)).slice(0,40);
  const gl=(k,n,a,b,p,u)=>`<label class="cd-gl"><span>${n}</span><output data-o="${k}"></output><input type="range" data-s="${k}" min="${a}" max="${b}" step="${p}" value="${o[k]}" data-u="${u}"></label>`;
  el.innerHTML=`<p class="cd-int">Pui o seară la bar și o derulezi în jumătate de minut. Vezi unde se face coadă înainte să se facă pe bune.</p>
    ${viit.length?`<label class="cd-camp">Pornește de la un eveniment<select data-ev><option value="">Seară inventată</option>${viit.map(c=>`<option value="${esc(c.id)}">${esc(data(c.dataEv,1))}, ${esc(C.titlu(c.locatie||c.nume||""))} (${X.cifre(c.invitati)})</option>`).join("")}</select></label>`:""}
    <div class="cd-gls">${gl("invitati","Invitați",20,500,5,"")}${gl("barmani","Barmani",1,4,1,"")}${gl("ore","Ore de servire",2,12,1," ore")}${gl("pahare","Pahare de invitat",1,8,.5,"")}${gl("sec","Secunde pentru un cocktail",20,120,5," s")}
      <label class="cd-camp">Ritmul serii<select data-s="ritm"><option value="nunta">Nuntă: val la început și după cină</option><option value="firma">Petrecere de firmă</option><option value="egal">La fel toată seara</option></select></label></div>
    <div class="cd-scena"><canvas role="img" aria-label="Barul văzut de sus: coada de oaspeți și barmanii"></canvas></div>
    <p class="cd-rand"><button type="button" class="btn primary" data-joaca>Derulează seara</button><span data-ceas aria-hidden="true"></span></p><div data-rez></div>
    <p class="ev-file">E un model, nu o măsurătoare: numărul de pahare și secundele sunt presupuneri. Cronometrează 20 de cocktailuri la următorul eveniment, pune cifra ta și rezultatul devine al tău.</p>`;
  const cv=el.querySelector("canvas"),rez=el.querySelector("[data-rez]"),bt=el.querySelector("[data-joaca]"),ceas=el.querySelector("[data-ceas]");el.querySelector('[data-s="ritm"]').value=o.ritm;
  const min=s=>s<45?"sub un minut":s<90?"un minut":pl(Math.round(s/60),"minut","minute");
  function socot(){el.querySelectorAll("[data-o]").forEach(x=>{const k=x.dataset.o;x.textContent=nr(o[k],1)+el.querySelector(`[data-s="${k}"]`).dataset.u});S=X.seara(o);const R=X.compara(o),a=R.R[o.barmani-1],mx=Math.max(240,...R.R.map(x=>Math.min(x.p90,1800)));
    const v=a.p90<=240?`Cu ${pl(o.barmani,"barman","barmani")} seara curge.`:R.bun?`Cu ${pl(o.barmani,"barman","barmani")} se face coadă. ${R.bun===1?"Ajunge unul":"Ajung "+R.bun}.`:"Nici patru barmani nu țin ritmul. Scurtează meniul sau pregătește mai mult dinainte.";
    rez.innerHTML=`<p class="cd-verdict">${v}</p><p>${nr(S.N)} pahare în total. Nouă din zece oaspeți așteaptă ${a.p90<45?"":"cel mult "}${min(a.p90)}; în vârf se ajunge la ${min(a.max)}.</p>
      <div class="cd-cmp">${R.R.map(x=>`<div${x.b===o.barmani?' class="on"':""}><span>${pl(x.b,"barman","barmani")}</span><i><u class="${x.p90<=240?"bun":"rau"}" style="width:${Math.max(1.5,Math.min(100,x.p90/mx*100))}%"></u></i><b>${x.p90>=1800?"peste 30 min":x.p90<45?"sub 1 min":Math.round(x.p90/60)+" min"}</b></div>`).join("")}</div><p class="ev-file">Cât așteaptă 9 din 10 oaspeți. Verde înseamnă cel mult 4 minute.</p>`;t=0;des()}
  function des(){const w=cv.parentNode.clientWidth;if(w<80)return;if(w!==W||!g){W=w;g=K.panza(cv,W,220)}g.fillStyle="#17261F";g.fillRect(0,0,W,220);
    const n=o.barmani,sp=W/(n+1);g.fillStyle="#6E3420";g.fillRect(0,62,W,20);g.fillStyle="#C2862D";g.fillRect(0,80,W,3);
    for(let b=0;b<n;b++){const c=S.C.find(c=>c.b===b&&c.st<=t&&c.end>t),x=sp*(b+1),y=c&&merge&&!LIN.matches?38+Math.sin(performance.now()/45+b)*3:38;g.fillStyle="#FFFEF1";g.beginPath();g.arc(x,34,13,0,TAU);g.fill();g.fillStyle="#1A1A18";g.fillRect(x-13,44,26,14);g.fillStyle=c?"#E3B25C":"#48604F";g.fillRect(x+15,y-10,8,18);if(c){g.fillStyle="rgba(227,178,92,.9)";g.fillRect(x-16,68,32*(t-c.st)/(c.end-c.st),6)}}
    const q=S.C.filter(c=>c.t<=t&&c.st>t),pe=Math.floor((W-24)/15),COL=["#9CC7C0","#E8B7C4","#F2A41F","#B9D25A","#D9B95A"];q.slice(0,pe*7).forEach((c,i)=>{const lung=t-c.t;g.fillStyle=lung>480?"#E8604C":COL[Math.floor(c.t)%5];g.beginPath();g.arc(19+i%pe*15,102+Math.floor(i/pe)*15,5.5,0,TAU);g.fill()});
    g.fillStyle="#FFFEF1";g.font="600 14px Barlow,sans-serif";g.textAlign="right";g.fillText(`${pl(q.length,"om la rând","oameni la rând")}`,W-12,210);
    const m=18*60+Math.floor(t/60);ceas.textContent=`${String(Math.floor(m/60)%24).padStart(2,"0")}:${String(m%60).padStart(2,"0")}`}
  function gataD(){merge=false;bt.textContent="Derulează seara";if(opr){opr();opr=null}}
  let tm=0;const sch=e=>{const k=e.target.dataset.s;if(k){o[k]=k==="ritm"?e.target.value:+e.target.value;gataD();socot();clearTimeout(tm);tm=setTimeout(()=>K.scrie({seara:{...o}}),1500);return}
    if(e.type==="change"&&e.target.matches("[data-ev]")){const c=viit.find(c=>c.id===e.target.value);if(!c)return;o.invitati=Math.max(20,Math.min(500,X.cifre(c.invitati)));el.querySelector('[data-s="invitati"]').value=o.invitati;const b=X.cifre(c.barmani)||C.barmaniPt(o.invitati);if(b){o.barmani=Math.min(4,b);el.querySelector('[data-s="barmani"]').value=o.barmani}gataD();socot()}};
  el.addEventListener("input",sch);el.addEventListener("change",sch);
  bt.addEventListener("click",()=>{if(merge){gataD();return}if(t>=S.gata)t=0;merge=true;bt.textContent="Oprește";const fin=Math.max(S.T,S.gata);opr=K.bucla(cv,dt=>{t+=dt*S.T/30;des();if(t>=fin){t=fin;des();gataD();return false}})});
  const rs=()=>{W=0;des()};addEventListener("resize",rs);socot();return()=>{if(opr)opr();clearTimeout(tm);removeEventListener("resize",rs)}};

/* ---------- Laboratorul ---------- */
K.camere.laborator=el=>{let L=[["rom",40],["lamaie",20],["harmony",15],["ananas",60]],n="",d="",amestec=false,preturi=null,sam=Date.now()%1e6;
  const GR={baza:"Alcool",acru:"Acru",dulce:"Dulce",suc:"Suc",top:"De completat"},MAX={baza:80,acru:50,dulce:50,suc:150,top:200};
  el.innerHTML=`<p class="cd-int">Potrivești mililitrii, iar paharul îți spune dacă dulcele și acrul se țin. Am pornit cu ananas, fiindcă a ajuns deja în emblemă, dar încă nu și în meniu.</p>
    <div class="cd-lab"><div class="cd-pah"><svg viewBox="0 0 160 230" role="img" aria-label="Paharul"><defs><clipPath id="cdPah"><path d="M24 14h112l-9 192q-1 12-13 12H46q-12 0-13-12z"/></clipPath></defs><g clip-path="url(#cdPah)" data-lich></g><path d="M24 14h112l-9 192q-1 12-13 12H46q-12 0-13-12z" fill="none" stroke="#FFFEF1" stroke-width="4" stroke-linejoin="round"/></svg><button type="button" class="btn" data-agita>Agită</button></div><div data-verdict aria-live="polite"></div></div>
    <div data-ing></div><p class="cd-rand"><select data-adauga aria-label="Adaugă un ingredient"></select></p>
    <p class="cd-rand"><button type="button" class="btn" data-inv="ananas">Inventează cu ananas</button><button type="button" class="btn" data-inv="">Inventează orice</button><button type="button" class="btn" data-inv="0">Inventează fără alcool</button></p>
    <div class="cd-box"><h3>Caietul</h3><label class="cd-camp">Numele cocktailului<input data-nume maxlength="40" placeholder="Diogene"></label><label class="cd-camp">Ce ai simțit la degustare<textarea data-nota maxlength="400" rows="2" placeholder="Prea mult ananas la final, încearcă 50 ml"></textarea></label><p><button type="button" class="btn primary" data-salv>Scrie în caiet</button></p><div data-caiet></div><p class="ev-file">Caietul e separat de rețetar: nimic de aici nu ajunge în meniul clienților.</p></div>`;
  const $=s=>el.querySelector(s);
  function lichid(){const g=$("[data-lich]"),T=L.reduce((a,x)=>a+x[1],0),H=Math.min(196,T*.72);let y=218;g.innerHTML=!T?"":amestec?`<rect x="20" y="${218-H}" width="120" height="${H}" fill="${X.culoare(L)}"/><g fill="#fff" opacity=".38">${[[44,.72],[84,.55],[60,.3],[98,.82]].map(([x,k])=>`<rect x="${x-9}" y="${218-H*k-12}" width="25" height="25" rx="5" transform="rotate(${x%30-12} ${x} ${218-H*k})"/>`).join("")}</g>`
    :L.filter(x=>x[1]>0).map(([k,ml])=>{const h=ml/T*H;y-=h;return `<rect x="20" y="${y}" width="120" height="${h+.6}" fill="${X.ing(k).col}"/>`}).join("");$("[data-agita]").textContent=amestec?"Vezi straturile":"Agită"}
  function verdict(){const p=X.pahar(L),c=preturi?X.cost(L,preturi):null,poz=p.raport==null?50:Math.max(3,Math.min(97,50+Math.log(p.raport/7.75)/Math.log(3)*42)),areAcru=p.a/(p.V||1)*100>=.2;
    $("[data-verdict]").innerHTML=`<p class="cd-verdict">${n?esc(n)+": ":""}${esc(p.gust)}</p>${d?`<p>${esc(d)}</p>`:""}<p>${esc(p.sfat)}</p>${p.v&&areAcru?`<div class="cd-cump" role="img" aria-label="Balanța dintre acru și dulce: ${esc(p.gust)}"><i style="left:${poz}%"></i></div><div class="cd-capete"><span>acru</span><span>dulce</span></div>`:""}
      <dl class="cd-dl"><div><dt>În pahar, cu gheața topită</dt><dd>${nr(p.V)} ml</dd></div><div><dt>Tărie</dt><dd>${nr(p.abv,1)}%</dd></div>${c&&p.v?`<div><dt>Cost</dt><dd>${nr(c.lei,2)} lei</dd></div>`:""}</dl>
      <p class="ev-file">Estimări din valori uzuale${p.casa?"; zahărul din premixurile casei e presupus, nu măsurat":""}.${c&&c.fara.length&&p.v?` Costul nu include: ${esc(c.fara.join(", "))} (fără preț în lista ta).`:""} Gustul decide.</p>`}
  function randuri(){$("[data-ing]").innerHTML=L.map(([k,ml],i)=>{const x=X.ing(k);return `<div class="cd-ing"><i style="background:${x.col}"></i><label class="cd-gl"><span>${esc(x.n)}</span><output>${ml} ml</output><input type="range" min="0" max="${MAX[x.g]}" step="5" value="${ml}" data-ml="${i}"></label><button type="button" class="x" data-scoate="${i}" aria-label="Scoate ${esc(x.n)}">×</button></div>`}).join("");
    const G={};Object.keys(X.ING).filter(k=>!L.some(x=>x[0]===k)).forEach(k=>{const x=X.ing(k);(G[x.g]=G[x.g]||[]).push(`<option value="${k}">${esc(x.n)}</option>`)});$("[data-adauga]").innerHTML=`<option value="">Adaugă un ingredient…</option>`+Object.entries(G).map(([g,o])=>`<optgroup label="${GR[g]}">${o.join("")}</optgroup>`).join("")}
  function caiet(){const Q=Object.entries(K.st.caiet||{}).sort((a,b)=>String(b[1].at).localeCompare(String(a[1].at)));$("[data-caiet]").innerHTML=Q.map(([id,r])=>`<div class="cd-fisa"><div><b>${esc(r.n)}</b><small>${esc((r.L||[]).map(x=>{const i=X.ing(x.k);return i?`${x.ml} ml ${i.n.toLowerCase()}`:""}).filter(Boolean).join(", "))}</small>${r.nota?`<p>${esc(r.nota)}</p>`:""}</div><span><button type="button" class="btn" data-ia="${esc(id)}">Deschide</button><button type="button" class="btn" data-stc="${esc(id)}">Șterge</button></span></div>`).join("")}
  const tot=()=>{randuri();lichid();verdict()};
  el.addEventListener("input",e=>{const i=e.target.dataset.ml;if(i!=null){L[i][1]=+e.target.value;e.target.parentNode.querySelector("output").textContent=e.target.value+" ml";n=d="";lichid();verdict()}});
  el.addEventListener("change",e=>{if(e.target.matches("[data-adauga]")&&e.target.value){const k=e.target.value;L.push([k,{baza:40,acru:20,dulce:15,suc:40,top:60}[X.ing(k).g]]);n=d="";tot()}});
  el.addEventListener("click",async e=>{const q=s=>e.target.closest(s);let b;
    if(b=q("[data-scoate]")){L.splice(+b.dataset.scoate,1);n=d="";tot();return}
    if(q("[data-agita]")){amestec=!amestec;lichid();const s=el.querySelector(".cd-pah svg");if(amestec&&!LIN.matches&&s.animate)s.animate([0,-7,8,-8,7,-5,0].map(r=>({transform:`rotate(${r}deg) translateY(${-Math.abs(r)}px)`})),{duration:620});return}
    if(b=q("[data-inv]")){const v=b.dataset.inv,r=X.inventeaza(++sam,v==="0"?{zero:true}:v?{cu:v}:{});L=r.L.map(x=>x.slice());n=r.n;d=r.d;amestec=true;$("[data-nume]").value=n;tot();return}
    if(q("[data-salv]")){const nm=$("[data-nume]").value.trim();if(!nm){spune("Dă-i întâi un nume.");$("[data-nume]").focus();return}if(!L.some(x=>x[1]>0)){spune("Paharul e gol.");return}
      if(await K.scrie({caiet:{["r"+Date.now().toString(36)]:{n:nm,nota:$("[data-nota]").value.trim(),L:L.filter(x=>x[1]>0).map(([k,ml])=>({k,ml})),at:new Date().toISOString()}}})){$("[data-nota]").value="";spune("E scris în caiet.");caiet()}return}
    if(b=q("[data-ia]")){const r=(K.st.caiet||{})[b.dataset.ia];L=(r.L||[]).filter(x=>X.ing(x.k)).map(x=>[x.k,x.ml]);n=r.n;d="";$("[data-nume]").value=n;$("[data-nota]").value=r.nota||"";tot();el.scrollIntoView({block:"start"});return}
    if(b=q("[data-stc]")){if(b.dataset.sigur){if(await K.scrie({caiet:{[b.dataset.stc]:K.STERGE}}))caiet()}else{b.dataset.sigur=1;b.textContent="Sigur?"}}});
  tot();caiet();if(window.__cx)window.__cx.loadPrices().then(p=>{preturi=p&&p.rows||null;if(el.isConnected)verdict()}).catch(()=>{});return null};
})();
