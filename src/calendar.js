/* ---------- Calendarul (doar administratorul) ----------
   O singură listă pe date: evenimentele din fișa săptămânii + contractele care nu sunt încă în fișă.
   Rândul din fișă deschide dosarul evenimentului; cel fără fișă deschide contractul (fișa se face de acolo).
   Ordinea pe pagină: restanțele · evenimentele apropiate (#evView) · De făcut și chatul · Mai târziu și Trecute (#evTarziu, jos de tot).
   Restanțele, De făcut și chatul sunt în navigatie.js și sapt.js. */
const calNume=s=>String(s||"").toLocaleLowerCase("ro-RO").replace(/(^|[\s-])(\p{L})/gu,(m,a,b)=>a+b.toLocaleUpperCase("ro-RO"));
const calLuni=new Map();   // lunile deschise/închise de mână
function calRind(x){
  const d=x.date,zi=d?`${["dum","lun","mar","mie","joi","vin","sâm"][d.getDay()]} ${d.getDate()}`:"fără dată",luna=d&&x.luna?` ${MONTHS[d.getMonth()].slice(0,3)}`:"";
  const st=`<div class="ev-time${d?"":" none"}">${zi}${luna}${x.ora?`<small>${esc(x.ora)}</small>`:""}</div><div class="ev-bar"></div>`;
  if(x.e){const e=x.e,miss=evLipsa(e),pas=window.__pasi?window.__pasi.progres(e):null;
    return `<button class="ev-trow cal-r" data-r="${e.id}" style="--c:var(${e.c})">${st}<div><div class="ev-name">${esc(e.name)}</div>
      <div class="ev-meta">${[e.depozit&&"la depozit "+e.depozit,e.persons?e.persons+" persoane":"",e.team.join(", "),e.transport].filter(Boolean).map(esc).join(", ")}</div>
      ${pas?`<span class="cal-et${pas.gata?" ok":""}">${pas.gata?"Dosar închis":esc(`${pas.nr}. ${pas.etapa}`)}</span> `:""}${miss.length?`<span class="ev-flag">${miss.join(", ")}</span> `:""}${window.__cer&&window.__cer.are(e)?`<span class="ev-flag">cereri de la client</span> `:""}
      ${pas?`<div class="ev-meta">${pas.ok} din ${pas.n} pași făcuți</div>`:""}</div></button>`}
  const c=x.c,trecut=x.trecut,f=c.doarMeniu?[]:trecut?[!c.restPlatit&&"diferența neîncasată"]:[!window.CPCore.semnat(c)&&"contract nesemnat",!c.avansPlatit&&"avans neîncasat"];
  const L=f.filter(Boolean);
  return `<button class="ev-trow cal-r cal-c" data-calct="${esc(c.id)}">${st}<div><div class="ev-name">${esc(calNume(c.locatie||c.nume||"Fără nume"))}</div>
    <div class="ev-meta">${[c.locatie&&c.nume?calNume(c.nume):"",c.invitati?c.invitati+" invitați":""].filter(Boolean).map(esc).join(", ")}</div>
    ${x.saptCur?`<span class="ev-flag">nu e în fișă</span> `:""}${L.length?`<span class="ev-flag">${esc(L.join(", "))}</span>`:trecut?"":`<span class="cal-et ok">${c.doarMeniu?"doar meniu":"contract și avans gata"}</span>`}</div></button>`;
}
function viewCalendar(){
  const ws=weekStart(),pl=n=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7)+n);return dKey(d)},s1=pl(7),s2=pl(14);
  const pend=window.__qr&&window.__qr.pendHTML?window.__qr.pendHTML():"",CT=window.__qr&&window.__qr.data?window.__qr.data().CT:[];
  const evs=D?D.events:[],vechi=SHOW_OLD?[]:evs.filter(evOld),legate=new Set();
  evs.forEach(e=>{const c=window.__qr&&window.__qr.match?window.__qr.match(e,D):null;if(c)legate.add(c.id)});
  const zi=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||"");return m?new Date(+m[1],m[2]-1,+m[3]):null};
  const R=[...evs.filter(e=>!vechi.includes(e)).map(e=>({k:evDay(e)||"0000",ora:e.time||"",date:e.date||(D.title&&D.title.date)||null,e})),
    ...CT.filter(c=>c.dataEv&&c.dataEv>=ws&&!legate.has(c.id)).map(c=>({k:c.dataEv,ora:c.oraEv||"",date:zi(c.dataEv),c,saptCur:c.dataEv<s1}))]
    .sort((a,b)=>(a.k+(a.ora||"99")).localeCompare(b.k+(b.ora||"99")));
  let h=pend;
  if(D&&fisaVeche()&&!SHOW_OLD)h+=`<p class="ev-file">În fișă nu ai evenimente noi: cea încărcată e de săptămâna trecută. <button class="ev-link" type="button" data-gol="old">Vezi fișa trecută</button></p>`;
  else if(vechi.length)h+=`<div class="ev-alert ev-curat"><b>${vechi.length} ${vechi.length===1?"eveniment de săptămâna trecută e încă în fișă":"evenimente de săptămâna trecută sunt încă în fișă"}</b> (ascunse aici, dar intră în totaluri). <button class="btn primary" type="button" data-gol="curat">Începe săptămâna curat</button> <button class="ev-link" type="button" data-gol="old">arată-le</button></div>`;
  if(SHOW_OLD&&evs.some(evOld))h+=`<p class="ev-file">Vezi și evenimentele trecute din fișă · <button class="ev-link" type="button" data-gol="ascunde">ascunde-le</button></p>`;
  const bloc=(t,L)=>L.length?`<h2 class="ev-h2">${t}</h2><div class="ev-timeline">${L.map(calRind).join("")}</div>`:"";
  h+=bloc("Săptămâni trecute",R.filter(x=>x.k<ws&&x.k!=="0000"));
  h+=bloc("Fără dată",R.filter(x=>x.k==="0000"));
  const acum=R.filter(x=>x.k>=ws&&x.k<s1);
  h+=bloc("Săptămâna aceasta",acum);
  if(!acum.length&&!(D&&fisaVeche()&&!SHOW_OLD))h+=`<h2 class="ev-h2">Săptămâna aceasta</h2><p class="ev-file">Niciun eveniment.</p>`;
  h+=bloc("Săptămâna viitoare",R.filter(x=>x.k>=s1&&x.k<s2));
  if(CHECKS.length)h+=`<h2 class="ev-h2">De verificat</h2><div class="ev-checks"><ul>${CHECKS.map(c=>`<li>${c}</li>`).join("")}</ul></div>`;
  /* mai departe: jos de tot, sub De făcut și chat; pe luni, pliate, ca lista să rămână scurtă în sezon */
  let j="";
  const luni=[];R.filter(x=>x.k>=s2).forEach(x=>{const k=x.k.slice(0,7);let l=luni.find(y=>y.k===k);if(!l)luni.push(l={k,L:[]});l.L.push({...x,luna:true})});
  if(luni.length)j+=`<h2 class="ev-h2">Mai târziu</h2>`;
  luni.forEach(l=>{const d=l.L[0].date;j+=`<details class="cal-l" data-luna="${l.k}"${calLuni.get(l.k)?" open":""}><summary><b>${capL(MONTHS[d.getMonth()])} ${d.getFullYear()}</b><span>${l.L.length} ${l.L.length===1?"eveniment":"evenimente"}</span></summary><div class="ev-timeline">${l.L.map(calRind).join("")}</div></details>`});
  const tr=CT.filter(c=>c.dataEv&&c.dataEv<ws&&!legate.has(c.id)).sort((a,b)=>b.dataEv.localeCompare(a.dataEv)).slice(0,20);
  if(tr.length)j+=`<details class="cal-l" data-luna="trecute"${calLuni.get("trecute")?" open":""}><summary><b>Trecute</b><span>ultimele ${tr.length}</span></summary><div class="ev-timeline">${tr.map(c=>calRind({k:c.dataEv,date:zi(c.dataEv),c,luna:true,trecut:true})).join("")}</div></details>`;
  $("#evTarziu").innerHTML=j;
  return h;
}
$("#evTarziu").addEventListener("toggle",e=>{const d=e.target;if(d.matches&&d.matches("details[data-luna]"))calLuni.set(d.dataset.luna,d.open)},true);
["#evView","#evTarziu"].forEach(s=>$(s).addEventListener("click",e=>{const b=e.target.closest("[data-calct]");if(b&&window.__ctShow)window.__ctShow(b.dataset.calct)}));
$("#evTarziu").addEventListener("click",e=>{const b=e.target.closest("[data-r]");if(b)go(b.dataset.r)});
