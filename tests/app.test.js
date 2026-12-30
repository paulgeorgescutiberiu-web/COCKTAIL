/* Testul aplicației: pornește index.html construit, cu Firebase simulat (administrator), deschide fiecare tab
   și verifică cererile de ofertă („De făcut”, reveniri, șabloane) și cardul „Săptămâna ta”.
   Rulare: npm test   (după bash src/build.sh) */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { seed } = require("./date-test.js");

const ROOT = path.join(__dirname, "..");
const ORIGIN = "https://app.test/";
const FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".png": "image/png", ".webmanifest": "application/manifest+json", ".js": "text/javascript", ".svg": "image/svg+xml" };
let browser, page, S;
const errors = [], blocked = new Set();

async function open() {
  S = seed();
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block" });
  await ctx.addInitScript(s => { window.__SEED = s; }, { docs: S.docs, user: S.user });
  await ctx.route("**/*", async route => {
    const url = route.request().url();
    if (url.startsWith(ORIGIN)) {
      const rel = decodeURIComponent(new URL(url).pathname.slice(1)) || "index.html";
      const f = path.join(ROOT, rel);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: "" });
      return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) });
    }
    if (/firebasejs\/[\d.]+\/firebase-app-compat\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebasejs\/[\d.]+\/firebase-[a-z-]+-compat\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: "" });
    if (/xlsx(\.full)?\.min\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: "window.XLSX={utils:{},read(){return{SheetNames:[],Sheets:{}}},writeFile(){}};" });
    if (/fonts\.(googleapis|gstatic)\.com/.test(url)) return route.fulfill({ contentType: "text/css", body: "" });
    blocked.add(new URL(url).host);
    return route.abort();
  });
  page = await ctx.newPage();
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push("console: " + m.text()); });
  await page.goto(ORIGIN + "index.html#k=" + S.TEAM);
  await page.waitForFunction(() => window.CPFS && window.CPCore && window.__qr && window.__rez, null, { timeout: 15000 });
}
const writes = () => page.evaluate(() => window.__WRITES);
const store = p => page.evaluate(p => { const d = window.__STORE.get(p); return d ? JSON.parse(JSON.stringify(d)) : null; }, p);
/* primul eveniment din fișă, cu tot cu cele de săptămâna trecută (care altfel sunt ascunse) */
async function laCal() { await page.$eval('nav.grpnav [data-g="cal"]', b => b.click()); await page.waitForSelector("#calRest"); await page.$eval("#calRest", d => { d.open = true; }); }
async function firstRow() { await page.evaluate(() => window.__ev.go("ziua")); const o = await page.$('[data-gol="old"]'); if (o) { await o.click(); await page.waitForSelector(".ev-trow"); } await page.click(".ev-trow[data-r] >> nth=0"); await page.click('#evView [data-mode="fisa"]'); }
/* taburile vechi sunt ascunse (navigarea pe grupuri le apasă); testele le apasă la fel */
async function tab(view) { await page.evaluate(v => document.querySelector(`[role=tab][data-view="${v}"]`).click(), view); await page.waitForSelector(`#v-${view}:not([hidden])`); }

before(async () => { browser = await chromium.launch(); await open(); });
after(async () => { if (browser) await browser.close(); });

test("aplicația pornește ca administrator, fără erori", async () => {
  assert.equal(await page.evaluate(() => window.CPFS.isAdmin), true);
  assert.deepEqual(errors, []);
});

test("fiecare tab se deschide și are conținut, fără erori", async () => {
  const views = await page.$$eval("nav.tabs [role=tab][data-view]", b => b.map(x => x.dataset.view));
  assert.ok(views.length >= 8, "lipsesc taburi: " + views.join(","));
  for (const v of views) {
    await tab(v);
    await page.waitForTimeout(250);
    const len = await page.$eval(`#v-${v}`, el => el.innerText.trim().length);
    assert.ok(len > 0, `tabul ${v} e gol`);
  }
  assert.deepEqual(errors, [], errors.join("\n"));
});

test("Contracte: „De făcut” arată cererile care așteaptă, în ordinea corectă", async () => {
  await tab("contracte");
  await page.waitForSelector(".ld-todo");
  const rows = await page.$$eval(".ld-todo .ld-td", r => r.map(x => ({ nume: x.querySelector("b").textContent, pas: x.querySelector(".ld-pas").textContent, urgent: x.classList.contains("ld-urgent") })));
  assert.deepEqual(rows.map(r => r.nume), ["Ana Marin", "Bogdan", "Carmen Pop", "Dan"]);
  assert.equal(rows[0].urgent, true, "cererea de acum 30 de ore e întârziată");
  assert.match(rows[0].pas, /Fără răspuns de o zi/);
  assert.match(rows[2].pas, /Oferta trimisă acum 5 zile/);
  assert.match(rows[3].pas, /Două reveniri/);
  // Florin (contactat acum 4 ore) și Elena (câștigată) nu apar
  assert.ok(!rows.some(r => /Florin|Elena/.test(r.nume)));
});

test("insigna de pe tabul Contracte numără doar ce e de făcut", async () => {
  assert.equal(await page.$eval('[data-view="contracte"] .tab-n', e => e.textContent), "3");
});

test("mesajele WhatsApp sunt completate din cerere", async () => {
  const prim = await page.$eval('.ld-todo a[data-lu="contact"][data-id="l1"][href*="wa.me"]', a => a.href);
  const t = decodeURIComponent(new URL(prim).searchParams.get("text"));
  assert.match(new URL(prim).pathname, /40744000001/);
  assert.match(t, /^Bună, Ana! Sunt Paul de la Cocktail Philosophy\. Am primit cererea voastră pentru \d+ \w+ \d{4}, Sibiu\. Mulțumim!/);
  const rev = await page.$eval('a[data-lu="rev1"]', a => decodeURIComponent(new URL(a.href).searchParams.get("text")));
  assert.match(rev, /^Bună, Carmen! Revin cu drag la oferta/);
  assert.match(rev, /e încă liberă la noi/);
  assert.match(rev, /Oferta: https:\/\/drive\.example\/oferta\.pdf/);
});

test("„Am vorbit deja” notează contactul, iar „Anulează” îl scoate", async () => {
  await page.click('.ld-td button[data-lu="vorbit"][data-id="l2"]');
  await page.waitForSelector(".ld-undo");
  await page.waitForFunction(() => window.__WRITES.some(w => w.path === "barLead/l2" && w.data.contactAt));
  assert.ok((await store("barLead/l2")).contactAt);
  await page.waitForFunction(() => !document.querySelector('.ld-td [data-id="l2"]'));
  await page.click('.ld-undo [data-lu="undo"]');
  await page.waitForFunction(() => window.__STORE.get("barLead/l2").contactAt == null);
  await page.waitForSelector('.ld-td [data-id="l2"]');
});

test("revenirea pe WhatsApp e notată și cererea iese din „De făcut” până la următoarea", async () => {
  await page.$eval('a[data-lu="rev1"][data-id="l3"]', a => { a.removeAttribute("target"); a.href = "javascript:void 0"; });
  await page.click('a[data-lu="rev1"][data-id="l3"]');
  await page.waitForFunction(() => (window.__STORE.get("barLead/l3").fu || []).length === 1);
  await page.waitForFunction(() => !document.querySelector('.ld-td [data-id="l3"]'));
});

test("„Marchează pierdută” după două reveniri pune motivul „Nu a mai răspuns”", async () => {
  await page.click('.ld-td button[data-lu="pierduta"][data-id="l4"]');
  await page.waitForFunction(() => window.__STORE.get("barLead/l4").st === "pierduta");
  assert.equal((await store("barLead/l4")).lost, "Nu a mai răspuns");
});

test("șabloanele de mesaje se salvează separat de datele firmei", async () => {
  await page.click(".ld-tpl summary");
  const ta = page.locator('textarea[data-tpl="prim"]');
  await ta.fill("Salut, {prenume}! [Pentru {data}?]");
  await page.click('[data-lu="tplsave"]');
  await page.waitForFunction(() => window.__STORE.get(`echipe/TESTTESTTESTTESTTEST1234/privat/sabloane`));
  const s = await store("echipe/TESTTESTTESTTESTTEST1234/privat/sabloane");
  assert.equal(s.t.prim, "Salut, {prenume}! [Pentru {data}?]");
  assert.equal((await store("echipe/TESTTESTTESTTESTTEST1234/privat/firma")).capBar, "2", "datele firmei rămân neatinse");
  const href = await page.$eval('.ld-td a[data-lu="contact"][href*="wa.me"]', a => a.href);
  assert.match(decodeURIComponent(new URL(href).searchParams.get("text")), /^Salut, Ana! Pentru \d+ \w+ \d{4}\?$/);
  await page.click('[data-lu="tplreset"]');
  await page.waitForFunction(() => Object.keys(window.__STORE.get(`echipe/TESTTESTTESTTESTTEST1234/privat/sabloane`).t).length === 0);
});

test("Restanțe: fiecare apare o singură dată, iar cardul „Săptămâna ta” nu mai e în Contracte", async () => {
  assert.equal(await page.$("details.rz"), null);
  await laCal();
  await page.waitForFunction(() => /Marfă/i.test(document.querySelector("#aziL").innerText));
  const t = await page.$eval("#aziL", e => e.innerText);
  assert.match(t, /Diferența · Corporate Firma/i);
  assert.equal((t.match(/avans/gi) || []).length, 1, "avansul apare o singură dată:\n" + t);
  assert.doesNotMatch(t, /fără echipă/, "echipa lipsă stă pe rândul evenimentului");
  assert.equal((await page.$eval("#evView", e => e.innerText)).match(/fără echipă/g).length, 1);
  assert.doesNotMatch(t, /n-a confirmat/i, "cine n-a confirmat încă nu e restanță");
  await page.evaluate(() => { const k = [...window.__STORE.keys()].find(k => /\/disp\/uid-mihai$/.test(k)), e = [...window.__STORE.entries()].find(([x]) => /\/disp\/uid-andrei$/.test(x))[1]; return firebase.firestore().doc(k).set({ conf: { [Object.keys(e.conf)[0]]: "nu" } }, { merge: true }); });
  await page.waitForFunction(() => /Mihai nu poate la Nunta Ana Si Dan/i.test(document.querySelector("#aziL").textContent), null, { timeout: 8000 });
  await page.evaluate(() => { const k = [...window.__STORE.keys()].find(k => /\/disp\/uid-mihai$/.test(k)); return firebase.firestore().doc(k).set({ name: "Mihai", conf: {} }); });
  assert.doesNotMatch(t, /Andrei/);
  assert.doesNotMatch(t, /Comanda la furnizor trimisă[\s\S]*articole nu ajung|articole nu ajung[\s\S]*Comanda la furnizor trimisă/);
});

test("aplicația salvează fișa și stocul pentru emailul de luni (privat/rezumat)", async () => {
  await page.waitForFunction(() => window.__STORE.get(`echipe/TESTTESTTESTTESTTEST1234/privat/rezumat`), null, { timeout: 15000 });
  const r = await store("echipe/TESTTESTTESTTESTTEST1234/privat/rezumat");
  assert.equal(r.fisa.events.length, 2);
  assert.equal(r.fisa.events[0].key, S.ds + "|1");
  assert.deepEqual(r.fisa.events[0].team, ["Andrei", "Mihai"]);
  assert.ok(Array.isArray(r.stoc.lipsa));
});

test("Postare: programează o poză, apare în „Programate”, se poate șterge; ideile se deschid", async () => {
  await tab("postare");
  await page.setInputFiles("#socFile", { name: "bar.png", mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAYAAAC56t6BAAAAEklEQVR4nGP4z8DwHwYZYQwAhp4D/U8RnIkAAAAASUVORK5CYII=", "base64") });
  await page.waitForSelector("#socCv");
  await page.check('input[name="socWhen"][value="plan"]');
  await page.waitForSelector("#socAt");
  const ms = await page.evaluate(() => { const d = new Date(Date.now() + 3 * 864e5); d.setHours(19, 30, 0, 0); return d.getTime(); });
  const local = await page.evaluate(ms => { const d = new Date(ms), z = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; }, ms);
  await page.fill("#socAt", local);
  await page.dispatchEvent("#socAt", "change");
  await page.fill("#socTxt", "Seară frumoasă 🍸 #cocktailphilosophy");
  await page.click('[data-c="socpost"]');
  assert.match(await page.textContent('[data-c="socpost"]'), /Sigur/);
  await page.click('[data-c="socpost"]');
  await page.waitForFunction(() => [...window.__STORE.keys()].some(k => k.startsWith("socialCoada/")), null, { timeout: 10000 });
  const id = await page.evaluate(() => [...window.__STORE.keys()].find(k => k.startsWith("socialCoada/")).split("/")[1]);
  const q = await store("socialCoada/" + id), p = await store("socialPoze/" + id);
  assert.equal(q.cand, ms); assert.equal(q.stare, "programat"); assert.equal(q.hook, "https://hook.eu1.make.com/test-social");
  assert.equal(q.caption, "Seară frumoasă 🍸 #cocktailphilosophy"); assert.match(q.mic, /^data:image\/jpeg/);
  assert.ok(p.img.length > 100 && p.img.length < 900e3); assert.equal(Buffer.from(p.img, "base64")[0], 0xff, "JPEG");
  await page.waitForSelector(".soc-it");
  assert.match(await page.textContent(".soc-it"), /19:30/);
  if (process.env.CP_SHOTS) {
    await page.setViewportSize({ width: 430, height: 900 }); await page.click('[data-c="socidei"]');
    await page.screenshot({ path: path.join(process.env.CP_SHOTS, "postare-telefon.png"), fullPage: true });
    await page.click('[data-c="socidei"]'); await page.setViewportSize({ width: 1200, height: 900 });
  }
  await page.click('.soc-it [data-c="socdel"]'); await page.click('.soc-it [data-c="socdel"]');
  await page.waitForFunction(id => !window.__STORE.get("socialCoada/" + id) && !window.__STORE.get("socialPoze/" + id), id, { timeout: 5000 });
  await page.click('[data-c="socidei"]');
  await page.waitForSelector(".soc-id li");
  assert.ok((await page.$$(".soc-id li")).length >= 8);
});

test("Contract: sediul, nr. de înregistrare și CUI-ul firmei sunt cele actuale", async () => {
  const t = await page.evaluate(() => JSON.stringify(window.__ct.contractDoc({ nume: "TEST" }, window.__ct.FIRMA_DEF)));
  assert.match(t, /cu sediul social în CISNĂDIE, str\. DANIEL RENARD, nr\. 2, județul SIBIU/);
  assert.doesNotMatch(t, /SLIMNIC/i);
  assert.match(t, /sub nr\. J2015000379326, cod fiscal RO34409957/);
  // sediul vechi rămas salvat în baza de date se vede ca cel nou
  await page.evaluate(() => document.querySelector('[role=tab][data-view="contracte"]').click());
  await page.evaluate(() => window.__go("date"));
  assert.match(await page.$eval('#v-contracte [data-fi="sediu"]', e => e.value), /^CISNĂDIE, str\. DANIEL RENARD/);
  assert.equal(await page.$eval('#v-contracte [data-fi="reg"]', e => e.value), "J2015000379326");
  assert.equal(await page.$eval('#v-contracte [data-fi="cui"]', e => e.value), "RO34409957");
  await page.evaluate(() => window.__go("contracte"));
  await page.waitForSelector('#v-contracte [data-c="new"]');
});

test("nicio eroare în tot testul și nicio cerere spre servicii reale", async () => {
  assert.deepEqual(errors, [], errors.join("\n"));
  const allowed = [];
  const bad = [...blocked].filter(h => !allowed.includes(h));
  // e în regulă să fie blocate (ex. Google Drive), dar le afișăm pentru claritate
  if (bad.length) console.log("Cereri blocate în test:", bad.join(", "));
});

test("Stoc: necesar din evenimente → numeri în depozit → comanda la furnizor", async () => {
  await tab("stoc");
  await page.waitForSelector("#v-stoc [data-cnt]", { timeout: 8000 });
  assert.match(await page.$eval("#v-stoc", el => el.innerText), /Stoc și comandă/i);
  const rows = await page.$$eval("#v-stoc .nx-row:not(.nx-head)", r => r.map(x => [...x.children].map(c => c.value ?? c.textContent.trim())));
  assert.ok(rows.length >= 2, "prea puține articole în necesar: " + JSON.stringify(rows));
  // la primul articol scriu cât necesarul (nu lipsește), la al doilea 0 (lipsește tot)
  const ins = await page.$$("#v-stoc [data-cnt]");
  const need0 = Number(rows[0][1].replace(",", ".")), need1 = Number(rows[1][1].replace(",", "."));
  await ins[0].fill(String(need0).replace(".", ","));
  await ins[1].fill("0");
  assert.equal(await page.$eval(`#v-stoc [data-lp="${await ins[0].getAttribute("data-cnt")}"]`, e => e.textContent), "✓");
  await page.click('#v-stoc [data-a="nxorder"]');
  await page.waitForSelector("#v-stoc [data-oq]", { timeout: 8000 });
  const txt = await page.$eval("#v-stoc", el => el.innerText);
  assert.ok(!txt.includes(rows[0][0] + "\n"), "articolul acoperit nu trebuia comandat");
  assert.ok(txt.includes(rows[1][0]) || txt.toUpperCase().includes(rows[1][0].toUpperCase()), "lipsește articolul numărat 0");
  const saved = await store(`echipe/${S.TEAM}/privat/numarare`);
  assert.ok(saved && saved.counts && Object.keys(saved.counts).length === 2, "numărătoarea nu s-a salvat");
  await page.click('#v-stoc [data-a="cancel"]');
  await page.waitForSelector("#v-stoc [data-cnt]");
  assert.ok(need1 > 0);
  assert.deepEqual(errors, []);
});

test("fișa: Bitter Angostura și Condiment Tajin apar la ierburi și se salvează după ele", async () => {
  await tab("evenimente");
  await page.click("#evNou");
  await page.waitForSelector('[data-eq="BITTER ANGOSTURA"]');
  assert.ok(await page.$('[data-eq="CONDIMENT TAJIN"]'));
  await page.fill('[data-en="nume"]', "Test Angostura");
  await page.fill('[data-en="data"]', "2026-11-07");
  await page.fill('[data-eq="BITTER ANGOSTURA"]', "1");
  await page.fill('[data-eq="CONDIMENT TAJIN"]', "2");
  await page.click('[data-enact="save"]');
  await page.waitForFunction(() => !document.querySelector('[data-eq="BITTER ANGOSTURA"]'), null, { timeout: 8000 });
  const aoa = await page.evaluate(() => window.__cp.evd().aoa);
  const labels = aoa.map(r => String((r || [])[0] || ""));
  const a = labels.indexOf("BITTER ANGOSTURA"), t = labels.indexOf("CONDIMENT TAJIN");
  assert.ok(a > 0 && t === a + 1, "rândurile nu sunt unul după altul: " + labels.join("|"));
  const garn = ["GHEATA", "LADA LIME", "PORTO BUC", "GREF", "CIMBRISOR", "ROZMARIN", "MENTA", "DESHIDRATATE", "FLORI COMES"];
  const lastG = Math.max(...labels.map((l, i) => garn.includes(l.toUpperCase()) ? i : -1));
  assert.equal(a, lastG + 1, "Angostura nu e imediat după ierburi");
  assert.deepEqual(errors, []);
});

test("necesarul pentru client are implicit Bitter Angostura și Condiment Tajin", async () => {
  const has = await page.evaluate(() => typeof window.__necNew === "function");
  assert.ok(has, "lipsește __necNew");
  await page.evaluate(() => window.__necNew({ pers: 50 }));
  await page.waitForSelector("[data-ncq]", { timeout: 8000 }).catch(() => {});
  const txt = await page.$eval("#evView", el => el.innerText).catch(() => "");
  if (!/Angostura/.test(txt)) {
    const b = await page.$('[data-ncact="calc"], [data-nca="calc"]'); if (b) await b.click();
    await page.waitForTimeout(300);
  }
  const names = await page.$$eval("#evView [data-ncn]", l => l.map(i => i.value).join("|"));
  assert.match(names, /Bitter Angostura/, names);
  assert.match(names, /Condiment Tajin/);
  assert.deepEqual(errors, []);
});

test("Raport: profit pe eveniment, de la cel mai bun la cel mai slab", async () => {
  await page.evaluate(B => Promise.all([
    firebase.firestore().doc(B + "/contracte/c1").set({ rent: { invitati: "120", calc: { venit: 9000, profit: 3600, marja: 0.4 } } }, { merge: true }),
  ]), `echipe/${S.TEAM}`);
  await tab("raport");
  await page.click('#v-raport [data-rp="reload"]');
  await page.waitForFunction(() => /profit pe eveniment/i.test(document.querySelector("#v-raport").innerText), null, { timeout: 8000 });
  const t = await page.$eval("#v-raport", e => e.innerText);
  assert.match(t, /Nunta Ana Si Dan/i);
  assert.match(t, /3\.600 lei/);
  assert.match(t, /40%/);
  assert.match(t, /30 lei\/inv/);
  assert.deepEqual(errors, []);
});

test("Preia din calendar: cu Google conectat, citește singur calendarul", async () => {
  const r = await page.evaluate(async () => {
    const d = new Date(); d.setDate(d.getDate() + 1);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    window.__gcal = { ...(window.__gcal || {}), ready: () => true,
      range: async () => [{ id: "ev1", summary: "Hanul din Sălcii 90", location: "Hanul din Sălcii, Sibiu", start: { dateTime: iso + "T18:00:00+02:00" } }] };
    return window.__ciOpen(false);
  });
  assert.equal(r.google, true);
  assert.equal(r.evenimente.length, 1);
  assert.equal(r.evenimente[0].persoane, 90);
  assert.equal(r.evenimente[0].bifat, true);
  await page.click('[data-ci="back"]');
  assert.deepEqual(errors, []);
});

test("Contract: tipul ofertei pune singur prețul (All you can drink pe persoană, barmani după număr)", async () => {
  await tab("contracte");
  await page.click('#v-contracte [data-c="new"]');
  await page.waitForSelector('#v-contracte [data-f="pachetTip"]');
  assert.equal(await page.$('#v-contracte [data-f="unitate"]'), null, "unitatea nu se mai alege de mână");
  await page.fill('#v-contracte [data-f="invitati"]', "120");
  await page.dispatchEvent('#v-contracte [data-f="invitati"]', "change");
  const ai = await page.$eval('#v-contracte [data-f="pret"]', e => e.value);
  assert.ok(/^1[2-5](,\d)?$/.test(ai), "preț All you can drink pentru 120: " + ai);
  await page.selectOption('#v-contracte [data-f="pachetTip"]', "Barmani + consumație");
  await page.waitForSelector('#v-contracte [data-f="barmani"]');
  await page.selectOption('#v-contracte [data-f="barmani"]', "3");
  await page.waitForFunction(() => document.querySelector('#v-contracte [data-f="pret"]').value === "690");
  assert.equal(await page.$eval('#v-contracte [data-cb="c5"]', e => e.checked), true);
  assert.equal(await page.$eval('#v-contracte [data-cb="c6"]', e => e.checked), true, "suplimentul pentru băutura adusă de client se bifează la barmani");
  assert.equal(await page.$eval('#v-contracte [data-f="supl"]', e => e.value), "30");
  await page.fill('#v-contracte [data-f="pret"]', "600");
  await page.selectOption('#v-contracte [data-f="barmani"]', "2");
  await page.waitForSelector('#v-contracte [data-f="barmani"]');
  assert.equal(await page.$eval('#v-contracte [data-f="pret"]', e => e.value), "600", "prețul scris de mână rămâne");
  // tarif negociat: nu pune nimic singur; alegi tu dacă e pe persoană sau total
  await page.selectOption('#v-contracte [data-f="pachetTip"]', "Tarif negociat");
  await page.waitForSelector('#v-contracte [data-f="unitate"]');
  assert.equal(await page.$('#v-contracte [data-f="barmani"]'), null);
  await page.selectOption('#v-contracte [data-f="unitate"]', "TOTAL");
  await page.fill('#v-contracte [data-f="pret"]', "2500");
  await page.fill('#v-contracte [data-f="invitati"]', "200");
  await page.dispatchEvent('#v-contracte [data-f="invitati"]', "change");
  await page.waitForSelector('#v-contracte [data-f="unitate"]');
  assert.equal(await page.$eval('#v-contracte [data-f="pret"]', e => e.value), "2500", "la tarif negociat prețul nu se schimbă după invitați");
  assert.equal(await page.$eval('#v-contracte [data-f="unitate"]', e => e.value), "TOTAL");
  assert.match(await page.$eval("#v-contracte", e => e.innerText), /Preț total/);
  await page.click('#v-contracte [data-c="back"]');
  assert.deepEqual(errors, []);
});

test("contract cu text propriu: opțiunile ajung în portal, iar după semnare textul nu se mai schimbă", async () => {
  await page.evaluate(() => { window.__realPM = window.pdfMake; window.pdfMake = { vfs: { x: 1 }, createPdf: d => ({ getBlob: cb => cb(new Blob([JSON.stringify(d)])) }) }; });
  await tab("contracte");
  await page.click('#v-contracte [data-c="new"]');
  await page.selectOption('#v-contracte [data-f="pachetTip"]', "Tarif negociat");
  await page.waitForSelector('#v-contracte [data-f="unitate"]');
  await page.selectOption('#v-contracte [data-f="unitate"]', "TOTAL");
  for (const [k, v] of Object.entries({ nume: "Proba Text", dataEv: "2027-02-13", dataRest: "2027-02-15", locatie: "Corona", pret: "2500", avans: "500" })) await page.fill(`#v-contracte [data-f="${k}"]`, v);
  await page.selectOption('#v-contracte [data-f="moneda"]', "RON");
  await page.selectOption('#v-contracte [data-f="tva"]', "nu se menționează");
  await page.click('#v-contracte [data-cb="c9"]'); await page.click('#v-contracte [data-cb="c7"]'); await page.click('#v-contracte [data-cb="c8"]');
  await page.$eval("#v-contracte .ct-mf", d => { d.open = true; });
  for (const id of ["platon", "harmony", "socrate"]) await page.click(`#v-contracte [data-mf="${id}"]`);
  await page.click('#v-contracte [data-c="save"]');
  const gaseste = () => page.evaluate(() => { const k = [...window.__STORE.keys()].find(k => /\/contracte\//.test(k) && window.__STORE.get(k).nume === "PROBA TEXT"); return k && { k, d: JSON.parse(JSON.stringify(window.__STORE.get(k))) }; });
  await page.waitForFunction(() => [...window.__STORE.values()].some(v => v && v.nume === "PROBA TEXT"));
  let c = await gaseste(); const id = c.k.split("/").pop();
  assert.deepEqual([c.d.tva, c.d.c7, c.d.c8, c.d.c9, c.d.menuFix], ["nu se menționează", false, false, true, ["harmony", "platon", "socrate"]]);
  await page.evaluate(id => window.__ctShow ? (document.querySelector('#v-contracte [data-c="back"]') || { click() {} }).click() || window.__ctShow(id) : 0, id);
  await page.click(`[data-porn="${id}"]`);
  await page.waitForSelector(`[data-porup="${id}"]`);
  c = await gaseste(); const pk = "portal/" + c.d.portalTok; let p = await store(pk);
  const txt = b => Buffer.from(b, "base64").toString("utf8");
  assert.ok(txt(p.pdf).includes("include băuturile din meniul convenit") && !/TVA|invitați minim|Cod Numeric/.test(txt(p.pdf)));
  assert.deepEqual([p.menuOpts.map(o => o.id), p.menuFix, p.menuMax, p.resp.menuIds.length], [["harmony", "platon", "socrate"], true, 2, 3]);
  assert.equal(c.d.portalC.pret, "2500");
  /* clientul semnează, apoi prețul se schimbă în aplicație: PDF-ul din portal și datele semnate rămân */
  await page.evaluate(([pk, k]) => { const x = window.__STORE.get(pk); x.resp = { ...x.resp, signedAt: "2026-12-30T12:00:00Z", nume: "Proba Text" }; window.__STORE.get(k).pret = "9999"; const l = window.__ctList().find(c => k.endsWith(c.id)); if (l) l.pret = "9999"; }, [pk, c.k]);
  await page.click(`[data-porup="${id}"]`);
  await page.waitForFunction(k => { const x = window.__STORE.get(k); return x.portalResp && x.portalResp.signedAt; }, c.k);
  const dupa = await store(pk); c = await gaseste();
  assert.equal(dupa.pdf, p.pdf); assert.equal(dupa.resp.signedAt, "2026-12-30T12:00:00Z"); assert.equal(c.d.portalC.pret, "2500");
  await page.fill("#v-contracte .ct-q", "");
  await page.waitForFunction(id => { const b = document.querySelector(`.ct-cal [data-gs="${id}"]`); return !!b; }, id);   // semnat și fără calendar: cardul cu butonul
  await page.evaluate(k => { window.__STORE.delete(k); window.pdfMake = window.__realPM; }, c.k);
  assert.deepEqual(errors, []);
});

test("Doar meniu: link fără contract, clientul alege între minim și maxim, rețetele noi sunt în listă", async () => {
  await tab("contracte");
  await page.click('#v-contracte [data-c="meniu"]');
  await page.fill('#v-contracte [data-f="nume"]', "Ioana Pop");
  await page.fill('#v-contracte [data-f="dataEv"]', "2026-12-12");
  await page.fill('#v-contracte [data-f="locatie"]', "Casa Pop");
  await page.click('#v-contracte [data-c="savemeniu"]');
  await page.waitForFunction(() => [...window.__STORE.keys()].some(k => k.startsWith("portal/") && window.__STORE.get(k).doarMeniu));
  const doc = await page.evaluate(() => { const k = [...window.__STORE.keys()].find(k => k.startsWith("portal/") && window.__STORE.get(k).doarMeniu); return { tok: k.slice(7), d: JSON.parse(JSON.stringify(window.__STORE.get(k))) }; });
  assert.equal(doc.d.menuMin, 1); assert.equal(doc.d.menuMax, 10);
  assert.equal(doc.d.pdf, null);
  const ids = doc.d.menuOpts.map(o => o.id);
  // meniul de la e.ON (dec. 2026) + Espresso Martini: 18 cocktailuri, în ordinea de pe meniu; Tonic Botanic rămâne doar în rețetar
  assert.deepEqual(ids, ["erasmus","harmony","platon","whiskey-sour","passiflora","cuba-libre","aperol-spritz","hugo","gin-tonic","pornstar-martini","amaretto-sour","paloma","negroni","espresso-martini","villa-lobos","socrate","green-apple","limonada-ghimbir"]);
  assert.deepEqual(doc.d.menuOpts.filter(o => ["passiflora","amaretto-sour"].includes(o.id)).map(o => o.name), ["Pasiflora","Disaronno Sour"]);
  assert.ok(!ids.includes("kiwi-passion"), "Kiwi Passion a fost scos din meniu");
  assert.ok(ids.length > 14);
  await page.waitForFunction(() => /Doar alegerea meniului, fără contract/.test(document.querySelector("#v-contracte").innerText), null, { timeout: 8000 });   // lista se redesenează după salvare

  // portalul, cu același document
  const ctx = page.context();
  const p2 = await ctx.newPage();
  await p2.addInitScript(d => { window.__SEED = { docs: { ["portal/" + d.tok]: d.d }, user: null }; }, doc);
  const perr = []; p2.on("pageerror", e => perr.push(e.message));
  await p2.goto(ORIGIN + "portal.html#t=" + doc.tok);
  await p2.waitForSelector("[data-m]");
  const t = await p2.$eval("body", e => e.innerText);
  assert.match(t, /alegeți oricâte|până la 10/);
  assert.match(t, /Zero-proof signature \(fără alcool\) sunt incluse mereu/);
  assert.doesNotMatch(t, /Contractul|Avansul|Le vreau pe toate/);
  // cele 4 fără alcool sunt bifate și blocate; cu alcool: cel mult 10
  assert.equal(await p2.$$eval("[data-m]:disabled:checked", l => l.length), 4);
  await p2.click("#none");
  const boxes = await p2.$$("[data-m]:not(:disabled)");
  assert.equal(boxes.length, 14);
  for (let i = 0; i < 12; i++) await boxes[i].check({ force: true }).catch(() => {});
  assert.equal(await p2.$$eval("[data-m]:not(:disabled):checked", l => l.length), 10, "nu trece de 10 cu alcool");
  assert.match(await p2.$eval("#menuOk", e => e.textContent), /cel mult 10 cocktailuri cu alcool/);
  for (let i = 0; i < 7; i++) await boxes[i].uncheck();
  await p2.click("#saveMenu");
  await p2.waitForFunction(() => /Am salvat/.test(document.querySelector("#menuOk").textContent));
  const ales = await p2.evaluate(t => window.__STORE.get("portal/" + t).resp.menuIds, doc.tok);
  assert.equal(ales.length, 3 + 4, "3 cu alcool + toate cele 4 fără alcool");
  // detaliile evenimentului: se salvează singure, întrebările condiționate apar la nevoie
  // mesajul depinde de cât mai e până la eveniment (data din test e fixă): oricare dintre cele două e corect
  assert.match(await p2.$eval("#det", e => e.innerText), /Nu e grabă|Mai e puțin până la eveniment/);
  assert.equal(await p2.$eval('[data-dt="whiskySticle"]', e => e.closest(".dt-q").classList.contains("dt-hide")), true);
  await p2.check('[data-dt="whisky"][value="Da"]', { force: true });
  assert.equal(await p2.$eval('[data-dt="whiskySticle"]', e => e.closest(".dt-q").classList.contains("dt-hide")), false);
  await p2.fill('[data-dt="whiskySticle"]', "6");
  await p2.fill('[data-dt="oraStart"]', "19:30");
  await p2.dispatchEvent('[data-dt="oraStart"]', "change");
  await p2.check('[data-dt="alergiiNone"]');
  await p2.waitForFunction(() => /Salvat/.test(document.querySelector("#detSave").textContent), null, { timeout: 5000 });
  const pdet = await p2.evaluate(t => window.__STORE.get("portal/" + t).resp.det, doc.tok);
  assert.equal(pdet.whisky, "Da"); assert.equal(pdet.whiskySticle, "6"); assert.equal(pdet.oraStart, "19:30"); assert.equal(pdet.by, "client");
  assert.match(await p2.$eval("#detSt", e => e.textContent), /3 din 8/);
  assert.deepEqual(perr, []);
  await p2.close();

  // în aplicație: Paul completează aceleași detalii de pe card
  await page.locator(".ct-card", { hasText: "Ioana Pop" }).locator("button.btn[data-det]").click();
  await page.waitForSelector("#dtBox");
  await page.fill('#dtBox [data-dt="adulti"]', "90");
  await page.check('#dtBox [data-dt="bar"][value="Afară"]', { force: true });
  await page.click('#v-contracte [data-c="savedet"]');
  await page.waitForFunction(() => [...document.querySelectorAll("#v-contracte .ct-card")].some(c => /Ioana Pop/.test(c.innerText) && /Detalii: 2\/8/.test(c.innerText)));
  const pk = await page.evaluate(t => window.__STORE.get("portal/" + t).resp.det, doc.tok);
  assert.equal(pk.adulti, "90"); assert.equal(pk.bar, "Afară"); assert.equal(pk.by, "paul");
  assert.deepEqual(errors, []);
});

test("Stoc: „Tot depozitul” arată toate articolele, „Numărătoare de la zero” golește", async () => {
  await tab("stoc");
  await page.waitForSelector("#v-stoc [data-nxall]");
  const before = await page.$$eval("#v-stoc [data-cnt]", l => l.length);
  await page.check("#v-stoc [data-nxall]");
  await page.waitForFunction(n => document.querySelectorAll("#v-stoc [data-cnt]").length > n, before);
  assert.equal(await page.$('#v-stoc [data-a="protocol"]'), null);
  assert.equal(await page.$('#v-stoc [data-a="vechi"]'), null);
  await page.click('#v-stoc [data-a="nxnew"]');
  await page.click('#v-stoc [data-a="nxnew"]');
  await page.waitForFunction(() => [...document.querySelectorAll("#v-stoc [data-cnt]")].every(i => i.value === ""));
  const saved = await store(`echipe/${S.TEAM}/privat/numarare`);
  assert.deepEqual(saved.counts, {});
  await page.uncheck("#v-stoc [data-nxall]");
  assert.deepEqual(errors, []);
});

test("Dosarul: bife automate și manuale; Marfă: bifa premixurilor", async () => {
  await page.evaluate(() => window.__go("ev:" + window.__ev.apropiat() + ":pasi"));
  await page.waitForSelector("#evPasi .do-et");
  await page.$$eval("#evPasi details", L => L.forEach(d => { d.open = true; }));
  assert.match(await page.$eval("#evPasi", e => e.innerText), /Grup WhatsApp creat/);
  await page.fill('#evPasi .sp-in[data-st$=":bar"]', "Barul alb");
  await page.locator("h1").first().click();
  await page.waitForFunction(() => [...window.__STORE.keys()].some(k => k.includes("/privat/sapt-") && Object.values(window.__STORE.get(k).txt || {}).includes("Barul alb")), null, { timeout: 5000 });
  assert.match(await page.$eval("#evPasi", e => e.innerText), /\d+ din \d+ pași/);
  await page.evaluate(() => window.__go("marfa")); await page.click('[data-mf="prep"]');
  await page.click('#marfaPas [data-sk="w:premix"]');
  await page.waitForFunction(() => [...window.__STORE.keys()].some(k => k.includes("/privat/sapt-") && (window.__STORE.get(k).checks || {})["w:premix"]));
  assert.deepEqual(errors, []);
});

test("Împarte în baruri: o fișă devine N fișe, marfa și echipa împărțite, celelalte evenimente rămân pe loc", async () => {
  // funcția pură: 2 evenimente + TOTAL
  const out = await page.evaluate(() => window.__enSplitAOA([
    ["", "E.ON", "BOTEZ", "TOTAL"], ["DATA", "04.12.2026", "04.12.2026", null], ["NR PERSOANE", 400, 60, null],
    ["ECHIPA", "Andra, Mihai, Ion, Vlad", "Dan", null], ["VODKA 1L", 7, 2, 9], ["LIME KG", 2.5, 1, 3.5], ["MENTIUNI SPECIALE", "- banner", null, null]], 1, 4));
  assert.deepEqual(out[0], ["", "E.ON · BAR 1", "BOTEZ", "E.ON · BAR 2", "E.ON · BAR 3", "E.ON · BAR 4", "TOTAL"]);
  assert.deepEqual(out[2].slice(1, 6), [100, 60, 100, 100, 100]);
  assert.deepEqual(out[3].slice(1, 6), ["Andra", "Dan", "Mihai", "Ion", "Vlad"]);
  assert.deepEqual(out[4], ["VODKA 1L", 2, 2, 2, 2, 2, 10]);
  assert.deepEqual(out[5].slice(1, 6), [1, 1, 1, 1, 1]);
  assert.equal(out[6][5], "- banner");
  // din aplicație
  await tab("evenimente");
  const before = await page.evaluate(() => window.__cp.evd().aoa[0].length);
  await firstRow();
  await page.click("[data-splopen]");
  await page.click('[data-spl="n"][data-k="2"]');
  await page.click('[data-spl="go"]');
  await page.waitForFunction(n => window.__cp.evd().aoa[0].length === n + 1, before, { timeout: 8000 });
  const hdr = await page.evaluate(() => window.__cp.evd().aoa[0]);
  assert.ok(hdr.some(h => /· BAR 1$/.test(h)) && hdr.some(h => /· BAR 2$/.test(h)), hdr.join("|"));
  assert.equal(hdr[2], "BOTEZ IONESCU", "evenimentul de alături nu trebuie să se mute");
  assert.deepEqual(errors, []);
});

test("Meniul serii: se alege în fișă, îl văd barmanii și ajunge pe QR (cu tot cu cocktailurile speciale)", async () => {
  await tab("evenimente");
  await firstRow();
  await page.click("[data-enedit]");
  // implicit e selectat tot meniul (18); „Deselectează tot”, apoi alegem 3; „Selectează tot meniul” le pune înapoi pe toate
  assert.equal(await page.$$eval('[data-enact="mtog"].on', b => b.length), 18);
  await page.click('[data-enact="mclr"]');
  assert.equal(await page.$$eval('[data-enact="mtog"].on', b => b.length), 0);
  await page.click('[data-enact="mall"]');
  assert.equal(await page.$$eval('[data-enact="mtog"].on', b => b.length), 18);
  await page.click('[data-enact="mclr"]');
  const ids = await page.$$eval('[data-enact="mtog"]', b => b.slice(0, 3).map(x => x.dataset.id));
  for (const id of ids) await page.click(`[data-enact="mtog"][data-id="${id}"]`);
  assert.equal(await page.$$eval('[data-enact="mtog"].on', b => b.length), 3);
  await page.click('[data-enact="save"]');
  await page.waitForFunction(() => !document.querySelector('[data-enact="mtog"]'), null, { timeout: 8000 });
  const row = await page.evaluate(() => window.__cp.evd().aoa.find(r => /^MENIU SERII/.test(String(r[0] || ""))));
  assert.ok(row, "lipsește rândul MENIU SERII");
  await page.waitForSelector(".ev-menu, .ev-trow");
  if (!(await page.$(".ev-menu"))) await firstRow();
  await page.waitForSelector(".ev-menu");
  assert.equal(await page.$$eval(".ev-menu [data-rec]", b => b.length), 3);
  await page.waitForFunction(ids => { const d = window.__STORE.get("bar/info"); return d && Object.values(d.ev || {}).some(x => x.menu && x.menu.length === 3 && ids.every(i => x.menu.includes(i)))
    && ids.every(i => d.menu.some(m => m.id === i)); }, ids, { timeout: 20000 });
  // la redeschidere, alegerea e păstrată
  await page.click("[data-enedit]");
  assert.equal(await page.$$eval('[data-enact="mtog"].on', b => b.length), 3);
  await page.click('[data-enact="cancel"]');
  assert.deepEqual(errors, []);
});

test("Copiază fișa: marfa și meniul unui eveniment ajung la alt eveniment, care își păstrează numele și data", async () => {
  await tab("evenimente");
  await firstRow();
  const src = await page.$eval("[data-cpyopen]", b => +b.dataset.cpyopen);
  await page.click("[data-cpyopen]");
  const to = await page.$eval("[data-cpyto]:not([data-cpyto=new]):not([data-cpyto=no])", b => +b.dataset.cpyto);
  await page.click(`[data-cpyto="${to}"]`);
  await page.waitForSelector('[data-enact="save"]');
  await page.click('[data-enact="save"]');
  await page.waitForFunction(() => !document.querySelector('[data-enact="save"]'), null, { timeout: 8000 });
  const r = await page.evaluate(([s, t]) => { const A = window.__cp.evd().aoa; const items = A.filter(r => r && typeof r[s] === "number");
    return { hdrT: A[0][t], same: items.every(r => r[t] === r[s]), n: items.length }; }, [src, to]);
  assert.ok(r.n > 0 && r.same, JSON.stringify(r));
  assert.deepEqual(errors, []);
});

test("Înregistrarea unei întâlniri: audio → transcriere pe bucăți → rezumat la notițele contractului, transcrierea în privat", async () => {
  // AI fals: transcrie fiecare bucată, apoi rezumă
  await page.evaluate(() => { window.__AUDCALLS = []; const gm = () => ({ generateContent: async parts => { window.__AUDCALLS.push(parts.map(p => typeof p === "string" ? "txt" : p.inlineData.mimeType));
      const isTr = parts.length === 2; return { response: { text: () => isTr ? "Paul: Câți invitați aveți?\nClient: Cam 150, la Hotel Ana." : "PE SCURT: Nuntă la Hotel Ana, 150 de invitați.\nCE VOR LA BAR:\n- Mojito fără alcool pentru copii" } }; } });
    window.__cpAI = { ...window.__cpAI, ready: () => true, models: ["gemini-x"], loadAI: async () => ({ aiM: { getGenerativeModel: gm }, ai: {} }) }; });
  await tab("contracte");
  await page.click('#v-contracte [data-more="c1"]');
  await page.click('#v-contracte [data-notes="c1"]');
  // 3 secunde de „voce” WAV, 8 kHz
  const n = 8000 * 3, buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(8000, 24); buf.writeUInt32LE(16000, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(8000 * Math.sin(i / 8)), 44 + i * 2);
  await page.setInputFiles("#ntAud", { name: "intalnire.wav", mimeType: "audio/wav", buffer: buf });
  await page.waitForFunction(() => /din înregistrare/.test(document.getElementById("v-contracte").innerText), null, { timeout: 15000 });
  const calls = await page.evaluate(() => window.__AUDCALLS);
  assert.deepEqual(calls[0], ["txt", "audio/wav"]);
  assert.deepEqual(calls[calls.length - 1], ["txt"]);
  const st = await page.evaluate(() => { const k = [...window.__STORE.keys()].find(k => /\/privat\/intalnire-c1-/.test(k)); const c = [...window.__STORE.entries()].find(([k]) => /\/contracte\/c1$/.test(k))[1];
    return { tr: k && window.__STORE.get(k).t, note: (c.notes || []).find(x => x.src === "audio") }; });
  assert.match(st.tr, /Cam 150/);
  assert.match(st.note.t, /Hotel Ana/);
  await page.click("[data-trs]");
  await page.waitForFunction(() => /Cam 150/.test(document.getElementById("v-contracte").innerText));
  assert.deepEqual(errors, []);
});

test("Contract incomplet: se salvează și se descarcă PDF-ul chiar dacă lipsesc strada, numărul sau buletinul", async () => {
  await tab("contracte");
  if (await page.$('#v-contracte [data-c="back"]')) await page.click('#v-contracte [data-c="back"]');
  await page.click('#v-contracte [data-c="new"]');
  await page.waitForSelector('#v-contracte [data-f="nume"]');
  await page.fill('#v-contracte [data-f="nume"]', "Maria Test");
  await page.fill('#v-contracte [data-f="dataEv"]', "2027-06-12");
  const dl = page.waitForEvent("download", { timeout: 20000 }).catch(() => null);
  await page.click('#v-contracte [data-c="pdf"]');
  await page.waitForFunction(() => /Necompletat \(contractul se salvează oricum/.test(document.getElementById("v-contracte").innerText), null, { timeout: 10000 });
  const saved = await page.evaluate(() => [...window.__STORE.entries()].some(([k, v]) => /\/contracte\//.test(k) && v && v.nume && /maria test/i.test(v.nume)));
  assert.ok(saved, "contractul incomplet trebuie salvat");
  await dl;
  await page.click('#v-contracte [data-c="back"]');
  assert.deepEqual(errors, []);
});

test("Contract: salvarea din formular nu șterge ce s-a schimbat între timp (semnătura din portal, avansul, notițele)", async () => {
  await tab("contracte");
  if (await page.$('#v-contracte [data-c="back"]')) await page.click('#v-contracte [data-c="back"]');
  await page.click('#v-contracte [data-ed="c1"]');
  await page.waitForSelector('#v-contracte [data-f="nume"]');
  // între timp, pe alt dispozitiv / din portal:
  await page.evaluate(() => { const k = [...window.__STORE.keys()].find(k => /\/contracte\/c1$/.test(k)); const d = window.__STORE.get(k);
    window.__STORE.set(k, { ...d, avansPlatit: true, portalResp: { ...(d.portalResp || {}), signedAt: "2026-12-09T10:00:00Z" }, notes: [...(d.notes || []), { d: "2026-12-09", t: "notă nouă", at: "x" }] }); });
  await page.fill('#v-contracte [data-f="locatie"]', "Hotel Test");
  await page.click('#v-contracte [data-c="save"]');
  await page.waitForFunction(() => { const k = [...window.__STORE.keys()].find(k => /\/contracte\/c1$/.test(k)); return /hotel test/i.test(window.__STORE.get(k).locatie || ""); }, null, { timeout: 8000 });
  const d = await page.evaluate(() => window.__STORE.get([...window.__STORE.keys()].find(k => /\/contracte\/c1$/.test(k))));
  assert.equal(d.avansPlatit, true);
  assert.equal(d.portalResp.signedAt, "2026-12-09T10:00:00Z");
  assert.ok(d.notes.some(n => n.t === "notă nouă"));
  if (await page.$('#v-contracte [data-c="back"]')) await page.click('#v-contracte [data-c="back"]');
  assert.deepEqual(errors, []);
});

test("Fișa: dacă a fost salvată între timp pe alt dispozitiv, nu scriu peste (întreb dacă reîncarc)", async () => {
  await tab("evenimente");
  await page.waitForSelector(".ev-trow, [data-enedit]");
  if (!(await page.$("[data-enedit]"))) await firstRow();
  await page.click("[data-enedit]");
  await page.waitForSelector('[data-enact="save"]');
  const key = await page.evaluate(() => [...window.__STORE.keys()].find(k => /\/config\/evenimente$/.test(k)));
  // alt dispozitiv salvează între timp o altă fișă
  const orig = await page.evaluate(k => window.__STORE.get(k), key);
  await page.evaluate(k => { const d = window.__STORE.get(k); const o = JSON.parse(d.json); o.aoa[0] = o.aoa[0].slice(); o.aoa[0][1] = "ALT DISPOZITIV"; window.__STORE.set(k, { ...d, json: JSON.stringify(o) }); }, key);
  let dlg = null; page.once("dialog", d => { dlg = d.message(); d.dismiss(); });
  await page.fill('[data-en="transport"]', "Dacia test conflict");
  await page.click('[data-enact="save"]');
  await page.waitForFunction(() => true);
  await page.waitForTimeout(800);
  assert.match(String(dlg), /modificat între timp pe alt dispozitiv/);
  const after = await page.evaluate(k => JSON.parse(window.__STORE.get(k).json).aoa[0][1], key);
  assert.equal(after, "ALT DISPOZITIV", "versiunea de pe celălalt dispozitiv rămâne");
  await page.evaluate(([k, o]) => window.__STORE.set(k, o), [key, orig]);   // înapoi la ce are pagina, pentru testele următoare
  const t = errors.filter(e => !/conflict/.test(e)); assert.deepEqual(t, []);
  if (await page.$('[data-enact="cancel"]')) await page.click('[data-enact="cancel"]');
});

test("Ghidul „Unde găsesc…?” se deschide din subsol pentru administrator", async () => {
  await page.click("#fbGhid");
  await page.waitForSelector("#ghidBox");
  assert.match(await page.$eval("#ghidBox", e => e.innerText), /Împarte în baruri/);
  await page.click("#ghidX");
  assert.equal(await page.$("#ghidBox"), null);
  assert.deepEqual(errors, []);
});

test("Contorul de utilizare: numără taburile și butoanele pe lună și le arată lui Paul", async () => {
  await tab("stoc"); await tab("evenimente");
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); delete document.visibilityState; });
  await page.waitForFunction(() => [...window.__STORE.entries()].some(([k, v]) => /\/oameni\//.test(k) && v && v.uz), null, { timeout: 8000 });
  const uz = await page.evaluate(() => [...window.__STORE.entries()].find(([k, v]) => /\/oameni\//.test(k) && v && v.uz)[1]);
  const m = Object.keys(uz.uz)[0];
  assert.match(m, /^\d{4}-\d{2}$/);
  assert.ok(Object.keys(uz.uz[m]).some(k => /^Tab · Stoc/.test(k)), JSON.stringify(uz.uz[m]));
  assert.ok(Object.keys(uz.uz[m]).every(k => !/\d/.test(k)), "fără cifre în chei");
  await page.click("#fbUz");
  await page.waitForFunction(() => /Ce se folosește în aplicație/.test((document.getElementById("uzBox") || {}).innerText || ""));
  assert.match(await page.$eval("#uzBox", e => e.innerText), /Tab · Stoc/);
  await page.click("#uzX");
  assert.deepEqual(errors, []);
});

test("Legătura fermă fișă ↔ contract: fișa făcută din contract păstrează codul contractului (COD CONTRACT)", async () => {
  await tab("contracte");
  if (await page.$('#v-contracte [data-c="back"]')) await page.click('#v-contracte [data-c="back"]');
  await page.click('#v-contracte [data-fisa="c1"]');
  await page.waitForSelector('[data-en="ct"]');
  assert.equal(await page.$eval('[data-en="ct"]', s => s.value), "c1");
  await page.click('[data-enact="save"]');
  await page.waitForFunction(() => { const A = window.__cp.evd().aoa; const r = A.find(r => /^COD CONTRACT/.test(String(r[0] || ""))); return r && r.includes("c1"); }, null, { timeout: 8000 });
  const ev = await page.evaluate(() => { const e = window.__cp.evd(); const D = window.__cp.parseAOA(e.aoa, e.fileName); const x = D.events.find(x => x.ct === "c1"); return x && { ct: x.ct, m: (window.__qr.match(x, D) || {}).id }; });
  assert.deepEqual(ev, { ct: "c1", m: "c1" });
  assert.deepEqual(errors, []);
});

test("Navigarea: Marfă ține minte partea deschisă, rândul unui eveniment deschide dosarul", async () => {
  assert.ok(await page.$("nav.grpnav"));
  assert.equal(await page.$eval("nav.tabs", n => getComputedStyle(n).display), "none");
  assert.deepEqual(await page.$$eval("nav.grpnav button", b => b.map(x => x.textContent)), ["Calendar", "Cereri", "Marfă", "Bani", "Restul", "Cadou"]);
  await page.$eval('nav.grpnav [data-g="marfa"]', b => b.click());
  await page.click('[data-mf="stoc"]');
  await page.waitForSelector("#v-stoc:not([hidden])");
  await page.$eval('nav.grpnav [data-g="cereri"]', b => b.click());
  await page.waitForSelector("#v-contracte:not([hidden])");
  await page.$eval('nav.grpnav [data-g="marfa"]', b => b.click());
  await page.waitForSelector("#v-stoc:not([hidden])");   // ține minte ultimul loc
  await laCal();
  await page.click('#evView [data-r="e1"]');
  await page.waitForSelector("#evPasi .do-et");
  assert.deepEqual(errors, []);
});

test("Căutarea la Clienți: sus, fără diacritice, după nume, telefon sau dată; arată și cererile de ofertă", async () => {
  await tab("contracte");
  if (await page.$('#v-contracte [data-c="back"]')) await page.click('#v-contracte [data-c="back"]');
  const first = await page.$eval("#v-contracte .ct-q", el => { const r = el.getBoundingClientRect(), c = document.querySelector("#v-contracte .ct-card"); return !c || r.top < c.getBoundingClientRect().top; });
  assert.ok(first, "căutarea e deasupra casetelor");
  const name = await page.evaluate(() => window.__qr.data().CT.find(c => c.nume).nume);
  const w = name.split(" ")[0].normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  await page.fill("#v-contracte .ct-q", w);
  await page.waitForFunction(() => /contract|cereri/.test(document.querySelector("#v-contracte .ev-file") ? document.getElementById("v-contracte").innerText : ""));
  const t = await page.$eval("#v-contracte", e => e.innerText);
  assert.match(t, /\d+ contract/);
  assert.ok(!/Săptămâna ta/.test(t), "în timpul căutării nu apar celelalte casete");
  await page.fill("#v-contracte .ct-q", "zzzxxyy");
  await page.waitForFunction(() => /Nimic găsit/.test(document.getElementById("v-contracte").innerText));
  await page.click('#v-contracte [data-c="qclr"]');
  assert.equal(await page.$eval("#v-contracte .ct-q", e => e.value), "");
  assert.deepEqual(errors, []);
});

test("Restanțe: „✓ Încasat” marchează avansul în contract, „Ascunde” scoate rândul și se ține minte", async () => {
  await laCal();
  await page.waitForFunction(() => document.querySelector('#calRest [data-act]'), null, { timeout: 8000 });
  const id = await page.$eval('#calRest [data-act="avans"], #calRest [data-act="rest"]', b => b.dataset.id + "|" + b.dataset.act);
  const [cid, act] = id.split("|");
  await page.click(`#calRest [data-act="${act}"][data-id="${cid}"]`);
  await page.waitForFunction(([c, a]) => { const k = [...window.__STORE.keys()].find(k => k.endsWith("/contracte/" + c)); const d = window.__STORE.get(k); return d && (a === "avans" ? d.avansPlatit : d.restPlatit); }, [cid, act], { timeout: 8000 });
  await page.waitForFunction(([c, a]) => !document.querySelector(`#calRest [data-act="${a}"][data-id="${c}"]`), [cid, act], { timeout: 8000 });   // rândul încasat dispare
  const k = await page.$eval("#calRest [data-hide]", b => b.dataset.hide);
  await page.click(`#calRest [data-hide="${k}"]`);
  await page.waitForFunction(k => ![...document.querySelectorAll("#calRest [data-hide]")].some(b => b.dataset.hide === k), k);
  await page.waitForFunction(k => { const e = [...window.__STORE.entries()].find(([x]) => /\/privat\/azi$/.test(x)); return e && e[1].h && e[1].h[k]; }, k);
  assert.match(await page.$eval("#calRest", e => e.innerText), /Arată și rândurile ascunse \(\d+\)/);
  assert.deepEqual(errors, []);
});

test("Fișa trecută nu se mai arată la Evenimentul; rămâne la „Vezi fișa trecută” / „arată-le”", async () => {
  await tab("evenimente");
  await page.evaluate(() => window.__ev.go("ziua"));
  const n = await page.evaluate(() => { const D = window.__cp.parseAOA(window.__cp.evd().aoa, window.__cp.evd().fileName); return [D.events.filter(window.__cpWeek.old).length, D.events.length]; });
  if (!n[0]) return;   // datele de test nu au evenimente din săptămâna trecută azi
  const asc = await page.$('[data-gol="ascunde"]'); if (asc) await asc.click();
  const t = await page.$eval("#evView", e => e.innerText);
  assert.match(t, n[0] === n[1] ? /nu ai evenimente noi/ : /săptămâna trecută (e|sunt) (ascuns|încă în fișă)/);
  await page.click('[data-gol="old"]');
  await page.waitForSelector(".ev-trow");
  assert.equal(await page.$$eval("#evView .ev-trow[data-r]", r => r.length), n[1]);
  assert.deepEqual(errors, []);
});

test("De făcut (pregătire și depozit): se adaugă sub Calendar, cu categorie și dată, și se bifează", async () => {
  await laCal();
  await page.waitForSelector("#aziSr #srF");
  await page.click('#aziSr [data-src="depozit"]');
  await page.fill("#aziSr #srT", "Spălat paharele din depozit");
  await page.fill("#aziSr #srD", "2020-01-02");
  await page.press("#aziSr #srT", "Enter");
  await page.fill("#aziSr #srT", "Etichete noi pentru siropuri");
  await page.click("#aziSr #srF .btn");
  const doc = () => page.evaluate(() => { const e = [...window.__STORE.entries()].find(([k]) => /\/privat\/sarcini$/.test(k)); return e ? e[1] : null; });
  await page.waitForFunction(() => { const e = [...window.__STORE.entries()].find(([k]) => /\/privat\/sarcini$/.test(k)); return e && e[1].items.length === 2; });
  const d = await doc();
  assert.deepEqual(d.items.map(x => [x.t, x.cat, x.zi || ""]), [["Spălat paharele din depozit", "depozit", "2020-01-02"], ["Etichete noi pentru siropuri", "depozit", ""]]);
  const t = await page.$eval("#aziSr .sp-sr", e => e.innerText);
  assert.match(t, /Depozit/);
  assert.match(t, /întârziat/);
  assert.equal((await page.$eval("#v-evenimente", e => e.innerText)).split("Spălat paharele").length, 2, "apare o singură dată");
  await page.click(`#aziSr [data-srk="${d.items[0].id}"]`);
  await page.waitForFunction(id => { const e = [...window.__STORE.entries()].find(([k]) => /\/privat\/sarcini$/.test(k)); return e && e[1].items.find(x => x.id === id).done; }, d.items[0].id);
  // bifat: trece la „Făcute”; × o șterge pe cealaltă
  await page.waitForSelector("#aziSr .sp-sr details");
  assert.match(await page.$eval("#aziSr .sp-sr details summary", e => e.textContent), /Făcute \(1\)/);
  await page.click(`#aziSr [data-srx="${d.items[1].id}"]`);
  await page.waitForFunction(() => { const e = [...window.__STORE.entries()].find(([k]) => /\/privat\/sarcini$/.test(k)); return e && e[1].items.length === 1; });
  assert.deepEqual(errors, []);
});

test("titlul de sus e „Calendar” cu data, nu „Rețetar 2026”", async () => {
  await laCal();
  const t = await page.$eval("header h1, .hero h1, h1", e => e.textContent);
  assert.match(t, /^Calendar/);
  assert.doesNotMatch(t, /Rețetar/);
});

test("Restanțe: amintește backup-ul în Google Drive când a trecut o săptămână (sau n-a fost niciunul)", async () => {
  await laCal();
  await page.waitForFunction(() => /Siguranța datelor/i.test(document.querySelector("#calRest").innerText), null, { timeout: 8000 });
  assert.ok(await page.$('#calRest [data-act="bk"]'), "lipsește butonul „Fă backup acum”");
  assert.deepEqual(errors, []);
});
