/* Demo: rulează înaintea aplicației. Nimic din ce faci aici nu ajunge la datele reale:
   1. memoria browserului e înlocuită cu una goală, doar pentru pagina asta (demo-ul stă pe aceeași adresă cu aplicația adevărată
      și altfel i-ar schimba setările pe telefonul unde sunt deschise amândouă);
   2. baza de date e simulată (baza.js), cu date inventate (date.js); la reîncărcare totul revine la început;
   3. internetul e închis din regula de securitate a paginii, în afară de bibliotecile publice; ieșirile (WhatsApp, telefon, Drive, portal) arată un mesaj. */
(function(){
  function mem(init){const m=new Map(Object.entries(init||{}));return {getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem:(k,v)=>{m.set(String(k),String(v))},removeItem:k=>{m.delete(String(k))},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size}}}
  Object.defineProperty(window,"localStorage",{value:mem({"cp-team":"DEMODEMODEMODEMODEMO","cp-name":"Alex"}),configurable:true});
  Object.defineProperty(window,"sessionStorage",{value:mem(),configurable:true});
  if(localStorage.getItem("cp-team")!=="DEMODEMODEMODEMODEMO")throw new Error("demo: memoria browserului nu a putut fi izolată");
  if(location.hash)history.replaceState(null,"",location.pathname+location.search);
  let t=null;
  function zi(m){let o=document.getElementById("demoMsg");if(!o){o=document.createElement("div");o.id="demoMsg";o.setAttribute("role","status");document.body.appendChild(o)}
    o.textContent=m||"Indisponibil în demo: aici nu se trimite nimic în afara paginii.";o.className="on";clearTimeout(t);t=setTimeout(()=>{o.className=""},3800)}
  window.__demoMsg=zi;
  const bun=u=>{try{const x=new URL(u,location.href);return x.protocol==="blob:"||x.protocol==="data:"||x.origin===location.origin&&!/\/(portal|index|taskuri|bar)\.html$/.test(x.pathname)||x.host==="cocktailphilosophy.ro"&&!x.pathname.startsWith("/bar")}catch(e){return false}};
  const open0=window.open;window.open=function(u,...a){if(u&&bun(u))return open0.call(window,u,...a);if(u)zi();return null};
  document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[href]");if(a&&!bun(a.href)){e.preventDefault();zi();return}
    // butoanele care cer contul Google sau Make
    if(e.target.closest&&e.target.closest('[data-gs],[data-gp],[data-gconn],[data-calgo],[data-ttg],[data-porsg],[data-bk],[data-paynew],[data-gt]')){e.preventDefault();e.stopImmediatePropagation();zi("Indisponibil în demo: butonul lucrează cu conturile firmei (Google sau Make).")}},true);
  let ap=0;document.addEventListener("click",()=>{ap=Date.now()},true);   // doar ce pornește dintr-o apăsare merită mesaj
  document.addEventListener("securitypolicyviolation",()=>{if(Date.now()-ap<3000)zi()});
})();
