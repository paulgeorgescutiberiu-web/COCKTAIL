/* ---------- Navigarea pe fluxul de lucru (dec. 2026) ----------
   În loc de 10 taburi, grupuri care urmează drumul unui client:
     Azi · Clienți (contracte, cereri, oferte) · Săptămâna (pași, stoc, echipă) · Evenimentul (fișa zilei) · Bani (încasări, raport) · Mai mult (rețetar, postări)
   Barmanii: Evenimentul · Rețetar · Disponibilitate · Mai mult (stoc, oferte).
   Taburile vechi rămân în pagină, ascunse: grupurile doar le apasă, așa că tot ce era legat de ele merge la fel. */
(function(){
const F=window.CPFS||{};
if(/[?&]sapt\b/.test(location.search))return;            // Săptămâna deschisă separat: fără navigare
const admin=!!F.isAdmin;
const G=admin?[
  {k:"azi",t:"Azi",v:[["azi","Azi"]]},
  {k:"clienti",t:"Clienți",v:[["contracte","Contracte și cereri"],["oferte","Oferte"]]},
  {k:"sapt",t:"Săptămâna",v:[["sapt","Pașii"],["stoc","Stoc și comandă"],["echipa","Echipa"]]},
  {k:"ev",t:"Evenimentul",v:[["evenimente","Fișa evenimentelor"]]},
  {k:"bani",t:"Bani",v:[["bani","Încasări"],["raport","Raport și barmani"]]},
  {k:"mai",t:"Mai mult",v:[["retete","Rețetar"],["postare","Postări"]]},
]:[
  {k:"ev",t:"Evenimentul",v:[["evenimente","Fișa evenimentelor"]]},
  {k:"retete",t:"Rețetar",v:[["retete","Rețetar"]]},
  {k:"echipa",t:"Disponibilitate",v:[["echipa","Disponibilitate"]]},
  {k:"mai",t:"Mai mult",v:[["stoc","Stoc"],["oferte","Oferte"]]},
];
const tabs=document.querySelector("nav.tabs");if(!tabs)return;
const btn=v=>tabs.querySelector(`button[data-view="${v}"]`);
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const grpOf=v=>G.find(g=>g.v.some(x=>x[0]===v));
document.documentElement.classList.add("grp");
const nav=document.createElement("nav");nav.className="grpnav";nav.setAttribute("aria-label","Secțiuni");
nav.innerHTML=G.map(g=>`<button type="button" data-g="${g.k}">${g.t}</button>`).join("");
const sub=document.createElement("div");sub.className="subtabs";sub.hidden=true;
tabs.after(nav);nav.after(sub);
function paint(v){
  const g=grpOf(v);nav.querySelectorAll("[data-g]").forEach(b=>b.setAttribute("aria-current",g&&b.dataset.g===g.k?"page":"false"));
  if(!g||g.v.length<2){sub.hidden=true;sub.innerHTML="";return}
  sub.hidden=false;sub.innerHTML=g.v.filter(x=>btn(x[0])).map(([k,t])=>`<button type="button" data-sv="${k}"${k===v?' aria-current="page"':""}>${t}</button>`).join("");
  if(g)ls.set("cp-grp-"+g.k,v);
}
tabs.querySelectorAll("button[data-view]").forEach(b=>b.addEventListener("click",()=>{paint(b.dataset.view);if(b.dataset.view==="azi")setTimeout(aziHeading,0)}));
nav.addEventListener("click",e=>{const b=e.target.closest("[data-g]");if(!b)return;const g=G.find(x=>x.k===b.dataset.g);
  const last=ls.get("cp-grp-"+g.k),v=g.v.some(x=>x[0]===last)?last:g.v[0][0];const o=btn(v);if(o)o.click()});
sub.addEventListener("click",e=>{const b=e.target.closest("[data-sv]");if(!b)return;const o=btn(b.dataset.sv);if(o)o.click()});
window.__go=v=>{const o=btn(v);if(o){o.click();window.scrollTo({top:0})}};

/* ---------- Azi: tot ce e de făcut acum, într-o singură listă ---------- */
const V=document.getElementById("v-azi");
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function aziHeading(){const h=document.querySelector("h1");if(h)h.innerHTML=`Azi<span class="yr">${esc(new Date().toLocaleDateString("ro-RO",{weekday:"long",day:"numeric",month:"long"}))}</span>`}
const item=(t,sub,go,lab,cls)=>`<div class="az-i${cls?" "+cls:""}"><div><b>${esc(t)}</b>${sub?`<small>${esc(sub)}</small>`:""}</div>${go?`<button class="btn" data-go="${go}">${esc(lab||"Deschide")}</button>`:""}</div>`;
function renderAzi(){
  if(!V||V.hidden)return;
  const C=window.CPCore;let R=null;try{R=window.__rez&&window.__rez.calc()}catch(e){}
  let T=null;try{T=window.__saptTodo&&window.__saptTodo()}catch(e){}
  let h="",n=0;
  const sec=(t,body)=>{if(body){h+=`<h2 class="ev-h2">${t}</h2><div class="az-l">${body}</div>`}};
  if(R){
    sec("Urgent",R.prioritati.map(p=>{n++;const go=/Diferența|Avansul/.test(p)?"bani":/așteaptă răspuns/.test(p)?"contracte":/echipă/.test(p)?"evenimente":/stoc|comandă/.test(p)?"stoc":"contracte";return item(p,"",go,"Rezolvă","az-u")}).join(""));
    const cer=R.cereri.deFacut.filter(c=>c.nivel!=="urgent");
    sec("Cereri de ofertă",cer.map(c=>{n++;return item(c.nume,c.eticheta,"contracte","Răspunde")}).join(""));
    const ban=[...R.rest.filter(r=>!r.intarziat).map(r=>item("Diferența · "+r.nume,r.scadenta?"scadentă "+C.dataScurta(r.scadenta):"","bani","Vezi")),
      ...R.avans.filter(a=>!a.curand).map(a=>item("Avans"+(a.suma?" "+a.suma:"")+" · "+a.nume,"eveniment "+C.dataScurta(a.data)+(a.semnat?"":" · contract nesemnat"),"contracte","Vezi"))];
    n+=ban.length;sec("Bani de încasat",ban.join(""));
    const nec=R.neconfirmati.filter(x=>!x.nu);const nu=R.neconfirmati.filter(x=>x.nu);
    sec("Echipa",[...nu.map(x=>{n++;return item(`${x.nume} nu poate la ${x.ev}`,C.ziSiData(x.data),"echipa","Echipa","az-u")}),
      ...(nec.length?[(n++,item(`${nec.length} ${nec.length===1?"confirmare lipsă":"confirmări lipsă"} de la barmani`,nec.slice(0,6).map(x=>x.nume+" · "+x.ev).join(", "),"echipa","Echipa"))]:[])].join(""));
  }
  if(T){
    const ev=T.evs.map(e=>{n++;return item(e.name+" · "+(e.dupa?"după eveniment":"pregătire"),(e.date?e.date.split("-").reverse().slice(0,2).join(".")+" · ":"")+e.lipsa.slice(0,4).join(", ")+(e.lipsa.length>4?` și încă ${e.lipsa.length-4}`:""),"sapt","Pașii")}).join("");
    sec("Evenimentele săptămânii",ev+(T.week.length?(n++,item("Pentru toată săptămâna",T.week.join(", "),"sapt","Pașii")):""));
  }
  if(!R&&!T)h=`<p class="ev-file">Se încarcă…</p>`;
  else if(!n)h=`<div class="ev-ok"><b>Nimic urgent.</b> Totul e la zi pentru săptămâna asta.</div>`+h;
  V.innerHTML=`<p class="ev-file az-top">Ce e de făcut acum, în ordinea urgenței. Butonul te duce direct unde se rezolvă.</p>`+h+
    `<p class="ev-file az-f">Tot aici: <button class="btn" data-go="contracte">Contracte</button> <button class="btn" data-go="sapt">Săptămâna</button> <button class="btn" data-go="evenimente">Fișa evenimentelor</button></p>`;
}
if(V){V.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)window.__go(b.dataset.go)});
  const o=btn("azi");if(o)o.addEventListener("click",()=>{renderAzi();setTimeout(renderAzi,1500)});
  setInterval(renderAzi,30e3);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")renderAzi()})}

/* la pornire: administratorul începe cu „Azi”; ceilalți rămân unde erau */
const cur=(document.querySelector('nav.tabs button[aria-selected="true"]')||{}).dataset||{};
if(admin&&btn("azi")){btn("azi").click();setTimeout(renderAzi,2500)}
else{const g=grpOf(cur.view);if(g)paint(cur.view);else{const o=btn(G[0].v[0][0]);if(o)o.click()}}
window.__aziRender=renderAzi;
})();
