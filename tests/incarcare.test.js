/* Încărcarea (lista din depozit) și acțiunile rapide de la Retur.   Rulare: npm test */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
let browser, p; const errors = [];
before(async () => { browser = await chromium.launch(); p = await browser.newPage({ viewport: { width: 390, height: 844 } }); p.on("pageerror", e => errors.push(e.message));
  await p.goto("file://" + path.join(__dirname, "..", "demo.html")); await p.waitForFunction(() => window.CPFS && window.__ev && document.querySelector(".grpnav")); await p.waitForTimeout(600); });
after(async () => { if (browser) await browser.close(); });
const ram = async () => +((await p.innerText(".inc-nr")).match(/\d+/) || [0])[0], casute = () => p.$$eval("#evView .ev-item input", x => x.length), pauza = () => p.waitForTimeout(200);
const rand = n => p.locator(".ev-ret", { hasText: new RegExp("^\\s*" + n + "Trimis") }).first();

test("Încărcare: bifatele dispar, ultima bifă se anulează, lista întreagă e la un buton", async () => {
  await p.evaluate(() => window.__go("ev:e3:incarcare")); await p.waitForSelector(".inc-nr");
  const n = await ram(); assert.ok(n > 3); assert.equal(await casute(), n);
  await p.locator("#evView .ev-item label").first().click(); await pauza();
  assert.equal(await ram(), n - 1); assert.equal(await casute(), n - 1);
  await p.click('[data-inc="undo"]'); await pauza(); assert.equal(await ram(), n);
  await p.locator("#evView .ev-item label").first().click(); await pauza(); await p.click('[data-inc="f"]'); await pauza();
  assert.ok(await casute() >= n); assert.match(await p.innerText("#evView"), /Bifat/); await p.click('[data-inc="f"]');
});
test("Încărcare: ordinea din depozit se pune o dată și e la toate evenimentele", async () => {
  await p.click('[data-inc="ord"]'); for (const t of ["Prosecco", "Gin", "Aperol"]) await p.locator(".inc-o", { hasText: new RegExp("^\\s*" + t + "$") }).first().click();
  await p.click('[data-inc="ord-ok"]'); await pauza();
  for (const e of ["e3", "e2"]) { await p.evaluate(e => window.__go(`ev:${e}:incarcare`), e); await pauza();
    const L = await p.$$eval("#evView .ev-list", x => [...x[0].querySelectorAll(".lbl")].map(y => y.firstChild.textContent)), ce = ["Prosecco", "Gin", "Aperol"].filter(x => L.includes(x));
    assert.deepEqual(L, ce, e); }
});
test("Încărcare: verificarea de final spune ce lipsește, apoi că e totul", async () => {
  await p.evaluate(() => window.__go("ev:e3:incarcare")); await pauza();
  await p.click('[data-inc="fin"]'); assert.match(await p.innerText(".inc-fin"), /Lipsesc/);
  await p.click("#evAll"); await p.click("#evAll"); await pauza(); await p.click('[data-inc="fin"]');
  assert.match(await p.innerText(".inc-fin"), /Totul e bifat/);
});
test("Retur: returnat, consumat, sferturi, pierdere, luat în plus", async () => {
  await p.evaluate(() => window.__go("ev:e1:retur")); await p.waitForSelector("[data-rq]");
  const A = rand("Prosecco"), G = rand("Gin"), V = rand("Aperol");
  await A.getByText("Totul returnat").click(); await pauza(); assert.match(await A.innerText(), /Consum\s*0$/m);
  await V.getByText("Consumat integral").click(); await pauza(); assert.equal(await V.locator(".ev-rin").inputValue(), "0");
  await G.locator(".ev-rin").fill("1"); await G.locator(".ev-rin").blur(); await pauza(); await G.locator('[data-rfr="0.5"]').click(); await pauza();
  assert.equal(await G.locator(".ev-rin").inputValue(), "1,5");
  await G.locator("[data-rp]").click(); await p.fill("#rtN", "1"); await G.locator('[data-pt="Spart"]').click(); await pauza();
  assert.match(await G.innerText(), /Spart: 1/); assert.match(await p.innerText("#evView"), /Pierderi notate: Gin 1 \(spart\)/);
  const D = () => p.evaluate(() => { const d = [...window.__STORE].filter(([k]) => /retur\/.*\/events\/e1$/.test(k)).map(x => x[1]).find(d => d.loss); const k = Object.keys(d.loss)[0]; return { l: d.loss[k], r: d.items[k], x: d.extra && d.extra[k] }; });
  assert.deepEqual((await D()).l, { n: 1, t: "Spart" }); assert.equal((await D()).r, 1.5);
  await p.selectOption(".ev-xadd", { label: "Gin" }); await p.fill('[data-plus="1"] .ev-xin', "2"); await p.keyboard.press("Tab"); await pauza();
  assert.deepEqual((await D()).x, { plus: 2 });
  const q = await p.evaluate(async () => { const X = window.__cx, P = await X.loadPrices(), e = X.getD().events.find(e => e.id === "e1"), c = X.buildRows(e, P).cons.find(c => c.label === "Gin"); return [c.sent, c.ret, c.cons]; });
  assert.equal(q[2], q[0] - 1.5, "ce s-a luat în plus intră în consum"); assert.deepEqual(errors, []);
});
