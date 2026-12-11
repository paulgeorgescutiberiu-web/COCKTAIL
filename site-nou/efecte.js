/* Efecte vizuale pentru site-ul Cocktail Philosophy:
   1. apariție la scroll  2. cifre care urcă  3. paharul din calculator
   4. banda cu clienți    5. poze la hover    6. bule în hero
   10. pozele din hero se schimbă singure
   Pe telefoanele setate să „reducă mișcarea” nu pornește nimic. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement;
  root.classList.add('fx');
  var IO = 'IntersectionObserver' in window;
  function cand(el, f) {
    if (!IO) { f(); return; }
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { o.disconnect(); f(); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    o.observe(el);
  }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* 1. apariție la scroll: titluri, texte și căsuțe intră de jos, pe rând */
  var SEL = 'main .sec h2, main .sec .lead, .card, .gallery img, .quote, .va-card, .arg, .step, .caz-mici>div, .st-card, .sticla, .calc, .offer, .clienti .kicker';
  $$(SEL).forEach(function (el) {
    if (el.closest('.hero, .n-hero')) return;
    var sibs = Array.prototype.indexOf.call(el.parentNode.children, el);
    el.style.setProperty('--fx-d', (sibs % 6) * 90 + 'ms');
    el.classList.add('fx-apare');
    cand(el, function () {
      el.classList.add('fx-vazut');
      /* după ce a intrat, revine la normal, ca hover-ul să nu moștenească întârzierea */
      setTimeout(function () { el.classList.remove('fx-apare', 'fx-vazut'); el.style.removeProperty('--fx-d'); }, 1400);
    });
  });

  /* 2. cifre care urcă: 14+ → 0…14+, 1.300+ → 0…1.300+ */
  $$('.cifre b, .caz-cifre b').forEach(function (b) {
    var m = b.textContent.trim().match(/^([\d.]+)(.*)$/);
    if (!m) return;
    var tinta = parseInt(m[1].replace(/\./g, ''), 10), rest = m[2];
    b.textContent = '0' + rest;
    cand(b, function () {
      var t0 = performance.now(), dur = 1600;
      (function pas(t) {
        var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
        b.textContent = Math.round(tinta * e).toLocaleString('ro-RO') + rest;
        if (p < 1) requestAnimationFrame(pas);
      })(t0);
    });
  });

  /* 3. calculatorul: un pahar care se umple după numărul de invitați, totalul curge spre noua valoare */
  var out = document.querySelector('.calc-out'), nIn = document.querySelector('[id$="cpN"]'), tot = document.querySelector('[id$="cpTot"]');
  if (out && nIn && tot) {
    var NS = 'http://www.w3.org/2000/svg';
    var w = document.createElement('div');
    w.className = 'fx-pahar';
    w.setAttribute('aria-hidden', 'true');
    w.innerHTML = '<svg viewBox="0 0 80 110"><defs><clipPath id="fxGl"><path d="M8 8h64L46 54h-12z"/></clipPath></defs>' +
      '<g clip-path="url(#fxGl)"><rect class="fx-lichid" x="0" y="8" width="80" height="46"/></g>' +
      '<path class="fx-contur" d="M8 8h64L46 54h-12zM40 54v42M24 100h32"/><circle class="fx-maslina" cx="58" cy="6" r="6"/></svg>';
    out.insertBefore(w, out.firstChild);
    out.classList.add('fx-cu-pahar');
    var lichid = w.querySelector('.fx-lichid');
    function nivel() {
      var v = Math.max(20, Math.min(500, +nIn.value || 0));
      lichid.style.transform = 'scaleY(' + (0.18 + 0.82 * (v - 20) / 480).toFixed(3) + ')';
    }
    lichid.style.transform = 'scaleY(0)';
    cand(out, function () { setTimeout(function () { nivel(); w.classList.add('plin'); }, 150); });
    var box = out.closest('.calc-box') || document;
    ['input', 'click', 'change'].forEach(function (ev) { box.addEventListener(ev, function () { requestAnimationFrame(nivel); }); });
    /* totalul nu sare, curge */
    var afisat = parseInt(tot.textContent.replace(/\D/g, ''), 10) || 0, anim = 0;
    var mo = new MutationObserver(function () {
      var tinta = parseInt(tot.textContent.replace(/\D/g, ''), 10) || 0, de = afisat, t0 = performance.now(), id = ++anim;
      if (tinta === de) return;
      function scrie(v) { tot.textContent = v.toLocaleString('ro-RO') + ' €'; mo.takeRecords(); }
      scrie(de);
      (function pas(t) {
        if (id !== anim) return;
        var p = Math.min((t - t0) / 450, 1), e = 1 - Math.pow(1 - p, 3);
        afisat = Math.round(de + (tinta - de) * e);
        scrie(afisat);
        if (p < 1) requestAnimationFrame(pas);
      })(t0);
    });
    mo.observe(tot, { childList: true, characterData: true, subtree: true });
  }

  /* 4. banda cu clienți: logo-urile curg continuu, se opresc când treci cu mouse-ul */
  $$('.clienti-logo').forEach(function (ul) {
    var cutie = document.createElement('div'), sina = document.createElement('div');
    cutie.className = 'fx-banda'; sina.className = 'fx-sina';
    ul.parentNode.insertBefore(cutie, ul);
    cutie.appendChild(sina); sina.appendChild(ul);
    function umple() {
      $$('.fx-copie', sina).forEach(function (c) { c.remove(); });
      var set = ul.getBoundingClientRect().width;
      if (!set) return;
      var k = Math.max(1, Math.ceil(cutie.clientWidth / set)), total = k * 2 - 1;
      for (var i = 0; i < total; i++) {
        var c = ul.cloneNode(true);
        c.classList.add('fx-copie'); c.setAttribute('aria-hidden', 'true');
        $$('img', c).forEach(function (im) { im.alt = ''; });
        $$('.fb-btn', c).forEach(function (b) { b.remove(); });
        sina.appendChild(c);
      }
      sina.style.setProperty('--fx-dist', -(set * k) + 'px');
      sina.style.setProperty('--fx-dur', Math.round(set * k / 45) + 's');
      cutie.classList.add('merge');
    }
    cand(cutie, umple);
    var tm; window.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(umple, 200); });
  });

  /* 5. poze la hover: zoom ușor în cardurile de servicii (galeria se ridică din CSS) */
  $$('.card > img').forEach(function (im) {
    var s = document.createElement('span');
    s.className = 'fx-zoom';
    im.parentNode.insertBefore(s, im);
    s.appendChild(im);
  });

  /* 6. bule de prosecco în hero-ul paginii principale */
  var hero = document.querySelector('.hero');
  if (hero) {
    var bule = document.createElement('div');
    bule.className = 'fx-bule'; bule.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 18; i++) {
      var b = document.createElement('span'), z = 5 + Math.random() * 14;
      b.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;width:' + z.toFixed(0) + 'px;height:' + z.toFixed(0) + 'px;animation-duration:' +
        (7 + Math.random() * 8).toFixed(1) + 's;animation-delay:' + (-Math.random() * 14).toFixed(1) + 's';
      bule.appendChild(b);
    }
    hero.insertBefore(bule, hero.firstChild);
  }
  /* 7. meniul de sus transparent peste poza mare din hero, crem după ce derulezi */
  var heroPlin = document.querySelector('.hero-plin'), top = document.querySelector('.top');
  if (heroPlin && top) {
    document.body.classList.add('cu-hero');
    var logo = top.querySelector('.logo img'), srcZi = logo && logo.getAttribute('src'), srcNoapte = srcZi && srcZi.replace('logo.svg', 'logo-negativ.svg');
    function stareTop() {
      var peste = window.scrollY < heroPlin.offsetHeight - top.offsetHeight - 10;
      if (peste === top.classList.contains('transparent')) return;
      top.classList.toggle('transparent', peste);
      if (logo && srcNoapte !== srcZi) logo.setAttribute('src', peste ? srcNoapte : srcZi);
    }
    stareTop();
    window.addEventListener('scroll', stareTop, { passive: true });
    window.addEventListener('resize', stareTop);
  }

  /* 8. titlul din hero intră rând cu rând, de jos */
  var h1 = document.querySelector('.hero-plin h1');
  if (h1) {
    h1.innerHTML = h1.innerHTML.split(/<br\s*\/?>/i).map(function (r, i) {
      return '<span class="fx-rand"><span style="animation-delay:' + (150 + i * 220) + 'ms">' + r.trim() + '</span></span>';
    }).join('');
    h1.classList.add('fx-randuri');
  }

  /* 9. galeria se deschide pe tot ecranul: săgeți, Esc, glisare pe telefon */
  $$('.gallery').forEach(function (gal) {
    var poze = $$('img', gal);
    if (!poze.length) return;
    var cut = document.createElement('div'), poza = document.createElement('img'), txt = document.createElement('p'), idx = 0, x0 = null, ultimul = null;
    cut.className = 'fx-lumina'; cut.setAttribute('role', 'dialog'); cut.setAttribute('aria-modal', 'true'); cut.setAttribute('aria-label', 'Galerie foto'); cut.hidden = true;
    cut.innerHTML = '<button type="button" class="fx-l-x" aria-label="Închide">×</button><button type="button" class="fx-l-st" aria-label="Poza anterioară">‹</button><button type="button" class="fx-l-dr" aria-label="Poza următoare">›</button>';
    cut.appendChild(poza); cut.appendChild(txt); document.body.appendChild(cut);
    function arata(i) { idx = (i + poze.length) % poze.length; var im = poze[idx]; poza.src = im.currentSrc || im.src; poza.alt = im.alt; txt.textContent = im.alt + '  ·  ' + (idx + 1) + ' / ' + poze.length; }
    function deschide(i) { ultimul = document.activeElement; arata(i); cut.hidden = false; document.body.classList.add('fx-fara-scroll'); cut.querySelector('.fx-l-x').focus(); }
    function inchide() { cut.hidden = true; document.body.classList.remove('fx-fara-scroll'); if (ultimul) ultimul.focus(); }
    poze.forEach(function (im, i) {
      im.classList.add('fx-clic'); im.setAttribute('tabindex', '0'); im.setAttribute('role', 'button');
      im.addEventListener('click', function () { deschide(i); });
      im.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); deschide(i); } });
    });
    cut.querySelector('.fx-l-x').onclick = inchide;
    cut.querySelector('.fx-l-st').onclick = function () { arata(idx - 1); };
    cut.querySelector('.fx-l-dr').onclick = function () { arata(idx + 1); };
    cut.addEventListener('click', function (e) { if (e.target === cut) inchide(); });
    document.addEventListener('keydown', function (e) {
      if (cut.hidden) return;
      if (e.key === 'Escape') inchide(); else if (e.key === 'ArrowLeft') arata(idx - 1); else if (e.key === 'ArrowRight') arata(idx + 1);
    });
    cut.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    cut.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) arata(idx + (dx < 0 ? 1 : -1)); x0 = null; });
  });

  /* 10. în banda de meniu, numele cocktailurilor se schimbă pe rând */
  var bMeniu = document.querySelector('#meniu .banda-scurta .txt b');
  if (bMeniu) {
    var nume = bMeniu.textContent.split(',').map(function (n) { return n.trim(); }).filter(Boolean);
    var linie = document.createElement('p'), cuv = document.createElement('span'), k = 0;
    linie.className = 'fx-rotire'; linie.setAttribute('aria-hidden', 'true');
    cuv.textContent = nume[0]; linie.appendChild(cuv);
    bMeniu.closest('.txt').parentNode.insertBefore(linie, bMeniu.closest('.txt'));
    setInterval(function () {
      cuv.classList.add('iese');
      setTimeout(function () { k = (k + 1) % nume.length; cuv.textContent = nume[k]; cuv.classList.remove('iese'); }, 350);
    }, 2200);
  }

  /* 11. la „Cum lucrăm”, linia aurie se trage pe măsură ce derulezi și aprinde pașii */
  $$('.steps').forEach(function (st) {
    var pasi = $$('.step', st);
    st.classList.add('fx-linie');
    function trage() {
      var r = st.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (vh * 0.5)));
      st.style.setProperty('--fx-p', p.toFixed(3));
      pasi.forEach(function (ps, i) { ps.classList.toggle('aprins', p >= (i + 0.5) / pasi.length); });
    }
    trage();
    window.addEventListener('scroll', trage, { passive: true });
    window.addEventListener('resize', trage);
  });

  /* 10. pozele din hero se schimbă singure, una la 6 secunde, cu trecere lină */
  var fund = $$('.hero-plin .hero-fundal');
  if (fund.length > 1) {
    var hp = fund[0].closest('.hero-plin'), ia = 0, puncte = document.createElement('div'), ceas = null;
    hp.classList.add('hero-carusel');
    puncte.className = 'hero-puncte'; puncte.setAttribute('aria-label', 'Alege poza');
    fund.forEach(function (f, i) {
      var b = document.createElement('button'); b.type = 'button';
      b.setAttribute('aria-label', 'Poza ' + (i + 1) + ' din ' + fund.length);
      b.addEventListener('click', function () { mergi(i); porneste(); });
      puncte.appendChild(b);
    });
    (hp.querySelector('.wrap') || hp).appendChild(puncte);
    function marcheaza() { $$('button', puncte).forEach(function (b, i) { b.setAttribute('aria-current', i === ia ? 'true' : 'false'); }); }
    function mergi(n) {
      n = (n + fund.length) % fund.length;
      if (n === ia) return;
      var v = fund[ia];
      v.classList.remove('activ'); v.classList.add('iese');
      setTimeout(function () { v.classList.remove('iese'); }, 1500);
      ia = n; fund[ia].classList.add('activ'); marcheaza();
    }
    function urmatoarea() {
      if (document.hidden) return;
      var n = (ia + 1) % fund.length, im = fund[n];
      if (im.complete && im.naturalWidth) mergi(n); else im.decode && im.decode().then(function () { mergi(n); }, function () {});
    }
    function porneste() { clearInterval(ceas); ceas = setInterval(urmatoarea, 6000); }
    fund.slice(1).forEach(function (im) { im.loading = 'eager'; });
    marcheaza(); porneste();
  }
})();
