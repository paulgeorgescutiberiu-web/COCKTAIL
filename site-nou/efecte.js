/* Efecte vizuale pentru site-ul Cocktail Philosophy:
   1. apariție la scroll  2. cifre care urcă  3. paharul din calculator
   4. banda cu clienți    5. poze la hover    6. bule în hero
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
})();
