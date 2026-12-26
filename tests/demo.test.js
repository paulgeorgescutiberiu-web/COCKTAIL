/* demo.html: aceeași aplicație, cu date inventate. Trebuie să fie la zi cu src/, să nu conțină nimic real,
   să nu atingă memoria aplicației adevărate din același browser și să nu trimită nimic în afară.   Rulare: npm test */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, ".."), O = "https://app.test/COCKTAIL/";
let browser, page, ctx; const errors = [], cereri = [], iesiri = [];
const PUBLICE = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
before(async () => {
  browser = await chromium.launch();
  ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block" });
  await ctx.route("**/*", r => { const u = r.request().url();
    if (u === O + "real.html") return r.fulfill({ contentType: "text/html", body: "<p>aplicația adevărată</p>" });
    if (u.startsWith(O)) { const f = path.join(ROOT, decodeURIComponent(new URL(u).pathname.replace("/COCKTAIL/", "")));
      return fs.existsSync(f) ? r.fulfill({ contentType: /html$/.test(f) ? "text/html; charset=utf-8" : "application/octet-stream", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); }
    cereri.push(u); return r.abort(); });
  ctx.on("page", p => { if (page) iesiri.push(p.url()); });
  page = await ctx.newPage();
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(O + "real.html");
  await page.evaluate(() => { localStorage.setItem("cp-team", "ECHIPAREALA1234567890"); localStorage.setItem("cp-name", "Paul"); });
  await page.goto(O + "demo.html");
  await page.waitForFunction(() => window.CPFS && document.querySelector(".grpnav") && window.__ev, null, { timeout: 15000 });
});
after(async () => { if (browser) await browser.close(); });

test("demo: pornește ca administrator, cu o săptămână plină, pe toate ecranele", async () => {
  assert.equal(await page.evaluate(() => CPFS.isAdmin && CPFS.base), "echipe/DEMODEMODEMODEMODEMO");
  assert.match(await page.$eval("#demoBar", e => e.innerText), /Demo cu date inventate/);
  assert.ok(await page.isVisible("#hmQ"), "pornește de pe Acasă"); await page.evaluate(() => window.__go("cal"));
  await page.waitForFunction(() => /NUNTA IOANA SI VLAD/i.test(document.querySelector("main").innerText));
  const grupe = await page.$$eval(".grpnav [data-g]", b => b.map(x => x.dataset.g));
  assert.ok(grupe.length >= 5, grupe.join());
  for (const v of ["echipa", "retete", "postare", "feedback", "date"]) { await page.evaluate(v => window.__go(v), v); await page.waitForTimeout(250); assert.ok((await page.$eval("main", e => e.innerText)).trim().length > 200, v); }
  for (const g of grupe) { await page.$eval(`.grpnav [data-g="${g}"]`, b => b.click());
    for (const v of await page.$$eval(".subtabs:not([hidden]) [data-sv]", b => b.map(x => x.dataset.sv))) {
      await page.click(`.subtabs [data-sv="${v}"]`); await page.waitForTimeout(250);
      assert.ok((await page.$eval("main", e => e.innerText)).trim().length > 200, `${g}/${v} e gol`); } }
  assert.deepEqual(errors, []);
});

test("demo: se poate lucra în el, iar la reîncărcare revine la început", async () => {
  await page.evaluate(() => window.__go("ev:e3:pasi"));
  await page.waitForSelector("#evPasi [data-sk]", { state: "attached" });
  await page.evaluate(() => document.querySelector('[data-sk="e3:avans"]').click());
  await page.waitForFunction(() => window.__STORE.get(CPFS.base + "/contracte/c2").avansPlatit === true);
  await page.reload();
  await page.waitForFunction(() => window.__STORE && window.CPFS && window.__ev);
  assert.equal(await page.evaluate(() => window.__STORE.get(CPFS.base + "/contracte/c2").avansPlatit), false);
});

test("demo: WhatsApp, telefon, portal și alte site-uri nu se deschid, ci arată un mesaj", async () => {
  for (const href of ["https://wa.me/40700000011", "tel:0700000011", "portal.html?t=x", "index.html", "https://drive.google.com/file/d/demo/view", "https://cocktailphilosophy.ro/bar/?e=x"]) {
    await page.evaluate(h => { document.getElementById("demoMsg")?.remove(); const a = document.createElement("a"); a.href = h; a.target = "_blank"; a.textContent = "x"; document.body.appendChild(a); a.click(); a.remove(); }, href);
    assert.match(await page.$eval("#demoMsg", e => e.textContent), /Indisponibil în demo/, href); }
  await page.evaluate(() => window.open("https://wa.me/?text=x", "_blank"));
  assert.ok(await page.evaluate(() => fetch("https://www.googleapis.com/drive/v3/files").then(() => false, () => true)), "regula paginii oprește legătura cu Google");
  assert.ok(await page.evaluate(() => fetch("https://firestore.googleapis.com/v1/x").then(() => false, () => true)), "și cu Firebase");
  await page.waitForTimeout(300);
  assert.deepEqual(iesiri, []);
  assert.match(page.url(), /demo\.html$/);
  assert.deepEqual(cereri.filter(u => !PUBLICE.test(u)), [], "nicio cerere în afara bibliotecilor publice");
});

test("demo: nu atinge memoria aplicației adevărate din același browser", async () => {
  await page.goto(O + "real.html");
  assert.deepEqual(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage))), { "cp-team": "ECHIPAREALA1234567890", "cp-name": "Paul" });
});

test("demo: fără date reale în pagină", () => {
  const h = fs.readFileSync(path.join(ROOT, "demo.html"), "utf8"), real = fs.readFileSync(path.join(ROOT, "src/contracte.js"), "utf8").match(/const FIRMA_DEF=\{(.*?)\};/s)[1];
  for (const v of [...real.matchAll(/:"([^"]{8,})"/g)].map(m => m[1]).filter(v => v !== "ADMINISTRATOR")) assert.ok(!h.includes(v), "a rămas în demo: " + v);
  assert.ok(!/AIzaSy|firebaseapp|0743/.test(h));
});
