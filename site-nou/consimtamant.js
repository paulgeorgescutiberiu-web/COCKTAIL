/* Acordul pentru cookies (GDPR) + Meta Pixel.
   - Google Analytics pornește cu „consent mode” pe refuzat (setat în snippetul din WordPress, înainte de tag);
     după „Accept” se trimite gtag('consent','update', … granted).
   - Meta Pixel se încarcă DOAR după „Accept” și doar dacă e setat ID-ul (window.CP_PIXEL, din snippetul WordPress).
     Evenimente spre Meta: PageView, Lead (formular trimis), Contact (WhatsApp / telefon).
   - Alegerea se ține în browser (localStorage „cp_cookies”: „da” / „nu”). Linkul „Setări cookies” din subsol redeschide bannerul. */
(function(){
  if(window.__cpConsimtamant)return;window.__cpConsimtamant=true;
  var KEY='cp_cookies';
  function citeste(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function scrie(v){try{localStorage.setItem(KEY,v)}catch(e){}}
  function gt(){if(typeof window.gtag==='function')window.gtag.apply(null,arguments);else{window.dataLayer=window.dataLayer||[];window.dataLayer.push(arguments)}}

  var pixelPornit=false;
  function pornestePixel(){
    var id=String(window.CP_PIXEL||'').replace(/\D/g,'');
    if(pixelPornit||!id)return;pixelPornit=true;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init',id);window.fbq('track','PageView');
    /* aceleași momente importante ca în Analytics, trimise și spre Meta */
    var orig=window.gtag;
    window.gtag=function(cmd,name){
      try{
        if(cmd==='event'){
          if(name==='generate_lead')window.fbq('track','Lead');
          else if(name==='click_whatsapp'||name==='click_telefon')window.fbq('track','Contact');
        }
      }catch(e){}
      if(typeof orig==='function')return orig.apply(this,arguments);
      window.dataLayer=window.dataLayer||[];window.dataLayer.push(arguments);
    };
  }

  function accepta(){
    scrie('da');ascunde();
    gt('consent','update',{analytics_storage:'granted',ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'});
    pornestePixel();
  }
  function refuza(){
    scrie('nu');ascunde();
    gt('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  }

  var box=null;
  function ascunde(){if(box)box.hidden=true;document.documentElement.classList.remove('cp-ck-on')}
  function arata(){
    if(!box){
      var st=document.createElement('style');
      st.textContent='.cp-ck{position:fixed;left:16px;right:16px;bottom:16px;z-index:60;max-width:760px;margin:0 auto;background:var(--ink,#1A1A18);color:var(--cream,#FBF8E8);border:2px solid var(--gold,#B8893B);padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px 16px;font-family:var(--cond,sans-serif);font-size:15px;line-height:1.35;box-shadow:0 10px 30px rgba(0,0,0,.25)}'
        +'.cp-ck p{margin:0}.cp-ck a{color:var(--gold-light,#D9B56A)}.cp-ck .b{display:flex;gap:8px;flex:none}'
        +'.cp-ck button{font:inherit;font-weight:700;text-transform:uppercase;letter-spacing:.04em;padding:8px 14px;white-space:nowrap;border:2px solid var(--gold,#B8893B);cursor:pointer}'
        +'.cp-ck .da{background:var(--gold,#B8893B);color:var(--ink,#1A1A18)}.cp-ck .nu{background:transparent;color:var(--cream,#FBF8E8)}'
        +'@media(max-width:767px){.cp-ck{left:8px;right:8px;bottom:80px;padding:8px 10px;font-size:13px;gap:8px 10px}.cp-ck button{font-size:13px;padding:10px;letter-spacing:0;min-height:40px}}'
        +'.cp-ck[hidden]{display:none!important}'; /* fără asta, display:flex ținea bannerul pe ecran și după Accept */
      document.head.appendChild(st);
      box=document.createElement('div');box.className='cp-ck';box.setAttribute('role','dialog');box.setAttribute('aria-label','Cookies');
      box.innerHTML='<p>Cookies pentru statistici și reclame, doar cu acordul tău. '
        +'<a href="https://cocktailphilosophy.ro/cookie-policy/">Detalii</a></p>'
        +'<div class="b"><button type="button" class="da">Accept</button><button type="button" class="nu">Refuz</button></div>';
      box.querySelector('.da').addEventListener('click',accepta);
      box.querySelector('.nu').addEventListener('click',refuza);
      document.body.appendChild(box);
    }
    box.hidden=false;document.documentElement.classList.add('cp-ck-on');
  }

  function start(){
    var v=citeste();
    if(v==='da')accepta();else if(v!=='nu')arata();
    document.addEventListener('click',function(e){
      var a=e.target.closest&&e.target.closest('[data-cookies]');
      if(a){e.preventDefault();arata()}
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
