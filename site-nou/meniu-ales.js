/* „Meniul meu”: pe pagina Meniu, clientul alege până la 10 cocktailuri cu alcool din cele 14.
   Cele 4 fără alcool sunt incluse mereu. Selecția se păstrează în browser (cp_meniu) și ajunge
   în cererea de ofertă: cerere.js o pune în mesaj, în aplicație și pe WhatsApp. */
(function () {
  var MAX = 10, CHEIE = 'cp_meniu';
  function citeste() { try { return JSON.parse(localStorage.getItem(CHEIE) || '[]') || []; } catch (e) { return []; } }
  function scrie(l) { try { localStorage.setItem(CHEIE, JSON.stringify(l)); } catch (e) {} }
  var ales = citeste();
  var randuri = document.querySelectorAll('.band-row[data-s]');
  if (!randuri.length) return;

  var zero = [];
  randuri.forEach(function (r) {
    var s = r.getAttribute('data-s');
    r.querySelectorAll('article.drink').forEach(function (a) {
      var nume = a.querySelector('h3').textContent.trim();
      if (s === 'zero') {
        zero.push(nume);
        var t = document.createElement('span'); t.className = 'mm-inclus'; t.textContent = '✓ Inclus mereu';
        a.appendChild(t);
        return;
      }
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'mm-btn'; b.setAttribute('data-nume', nume);
      b.addEventListener('click', function () { comuta(nume); });
      a.appendChild(b);
    });
  });

  var bara = document.createElement('div');
  bara.className = 'mm-bara'; bara.setAttribute('role', 'region'); bara.setAttribute('aria-label', 'Meniul tău');
  bara.innerHTML = '<div class="mm-txt"><b class="mm-nr"></b><span class="mm-lista"></span></div>' +
    '<div class="mm-act"><button type="button" class="mm-gol">Golește</button><a class="btn btn-gold" href="index.html#contact">Trimite în cererea de ofertă</a></div>' +
    '<p class="mm-msg" role="status"></p>';
  document.body.appendChild(bara);
  bara.querySelector('.mm-gol').addEventListener('click', function () { ales = []; scrie(ales); arata(); });
  bara.querySelector('.btn').addEventListener('click', function () {
    try { window.gtag && gtag('event', 'meniu_ales', { numar: ales.length, cocktailuri: ales.join(', ') }); } catch (e) {}
  });

  function comuta(nume) {
    var i = ales.indexOf(nume), msg = bara.querySelector('.mm-msg');
    msg.textContent = '';
    if (i >= 0) ales.splice(i, 1);
    else if (ales.length >= MAX) { msg.textContent = 'Ai ales deja 10. Scoate unul ca să adaugi ' + nume + '.'; return; }
    else ales.push(nume);
    scrie(ales); arata();
  }
  function arata() {
    document.querySelectorAll('.mm-btn').forEach(function (b) {
      var on = ales.indexOf(b.getAttribute('data-nume')) >= 0;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? '✓ În meniul tău' : '+ Adaugă în meniul meu';
    });
    bara.classList.toggle('vizibila', ales.length > 0);
    document.body.classList.toggle('cu-mm', ales.length > 0);
    bara.querySelector('.mm-nr').textContent = 'Meniul tău: ' + ales.length + ' / ' + MAX;
    bara.querySelector('.mm-lista').textContent = ales.join(', ') + ' + ' + zero.length + ' Zero-proof signature incluse';
  }
  arata();
})();
