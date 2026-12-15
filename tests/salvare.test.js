/* Salvarea: ce scrii nu se pierde. Fără internet, la o eroare de moment, la un eșec și la un contract început.   Rulare: npm test */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const DEMO = "file://" + path.join(__dirname, "..", "demo.html");
let browser, page; const errors = [];
const deschide = async () => { await page.goto(DEMO); await page.waitForFunction(() => window.CPFS && window.__ev && document.querySelector(".grpnav")); await page.waitForTimeout(600); };
before(async () => { browser = await chromium.launch(); page = await browser.newPage({ viewport: { width: 412, height: 915 } }); page.on("pageerror", e => errors.push(e.message)); page.on("dialog", d => d.accept()); });
after(async () => { if (browser) await browser.close(); });
const bara = () => page.evaluate(() => { const b = document.getElementById("syncBar"); return [b.className, b.textContent]; });
/* scrierile în retur: „mut” = serverul nu răspunde (fără internet), număr = de câte ori cade cu „unavailable” */
const strica = mod => page.evaluate(mod => {
  const c0 = CPFS.fs.collection; window.__INCERCARI = [];
  CPFS.fs.collection = p => { const c = c0(p); if (!/\/retur\//.test(p)) return c; const d0 = c.doc;
    c.doc = id => { const d = d0(id), s0 = d.set; d.set = (x, o) => { window.__INCERCARI.push({ x, o }); if (mod === "mut") return new Promise(() => {}); if (mod-- > 0) return Promise.reject({ code: "unavailable" }); return s0(x, o); }; return d; }; return c; };
}, mod);
const scrie = (i, v) => page.evaluate(([i, v]) => { const x = document.querySelectorAll(".ev-rin")[i]; x.value = v; x.dispatchEvent(new Event("change", { bubbles: true })); }, [i, v]);
const semnal = on => page.evaluate(on => { Object.defineProperty(navigator, "onLine", { configurable: true, get: () => on }); window.dispatchEvent(new Event(on ? "online" : "offline")); }, on);

test("fără internet: fiecare modificare pleacă imediat, nu o așteaptă pe cea dinainte, și nu șterge ce au scris alții", async () => {
  await deschide(); await page.evaluate(() => window.__go("ev:e1:retur")); await page.waitForSelector(".ev-rin");
  await strica("mut"); await semnal(false);
  for (let i = 0; i < 4; i++) await scrie(i, String(i + 1));
  const L = await page.evaluate(() => window.__INCERCARI);
  assert.equal(L.length, 4, "toate patru au ajuns la Firebase");
  assert.ok(L.every(x => x.o && x.o.merge && Object.keys(x.x.items).length === 1), "se adaugă, nu se rescrie tot documentul");
  const [c, t] = await bara(); assert.equal(c, "sy-off"); assert.match(t, /Salvat pe telefon: 4 modificări/); assert.doesNotMatch(t, /Nu închide/);
});
test("eroare de moment: după reîncercare nu mai rămâne „în așteptare”", async () => {
  await deschide(); await page.evaluate(() => window.__go("ev:e1:retur")); await page.waitForSelector(".ev-rin");
  await strica(1); await semnal(false); await scrie(0, "1"); await semnal(true);
  await page.waitForFunction(() => document.getElementById("syncBar").className === "sy-ok", null, { timeout: 5000 });
});
test("eșec: spune că nu s-a salvat, nu „Sincronizat”", async () => {
  await deschide(); await page.evaluate(() => window.__go("ev:e1:retur")); await page.waitForSelector(".ev-rin");
  await strica(99); await semnal(false); await scrie(0, "1"); await semnal(true);
  await page.waitForFunction(() => /nu s-a salvat/.test(document.getElementById("syncBar").textContent), null, { timeout: 5000 });
  await page.waitForTimeout(600); assert.doesNotMatch((await bara())[1], /Sincronizat/);
});
test("contract început: rămâne ca ciornă, se continuă, iar după salvare dispare", async () => {
  await deschide(); await page.evaluate(() => window.__go("contracte"));
  await page.click('[data-c="new"]'); await page.click('[data-c="back"]');
  assert.equal(await page.$$eval(".ct-ciorna", x => x.length), 0, "un formular neatins nu lasă ciornă");
  for (const n of ["Primul Client", "Al Doilea"]) { await page.click('[data-c="new"]'); await page.fill('[data-f="nume"]', n); await page.waitForTimeout(700); await page.click('[data-c="back"]'); }
  assert.equal(await page.$$eval(".ct-ciorna", x => x.length), 2, "fiecare are ciorna ei");
  await page.click('.ct-ciorna:has-text("Primul Client") [data-c="ci-da"]');
  assert.equal(await page.inputValue('[data-f="nume"]'), "Primul Client");
  await page.click('[data-c="save"]'); await page.waitForTimeout(400);
  await page.evaluate(() => { const b = document.querySelector('[data-c="back"]'); if (b) b.click(); });
  assert.deepEqual(await page.$$eval(".ct-ciorna b", x => x.map(y => y.textContent)), ["Contract început, nesalvat: Al Doilea"]);
  await page.click('[data-c="ci-nu"]'); await page.click('[data-c="ci-nu"]');
  assert.equal(await page.$$eval(".ct-ciorna", x => x.length), 0);
});
test("contract existent: deschis și închis fără schimbări nu lasă ciornă; schimbat, lasă", async () => {
  await page.click("[data-ed]"); await page.waitForTimeout(200); await page.click('[data-c="back"]');
  assert.equal(await page.$$eval(".ct-ciorna", x => x.length), 0);
  await page.click("[data-ed]"); await page.fill('[data-f="tel"]', "0700 999 999"); await page.click('[data-c="back"]');
  assert.equal(await page.$$eval(".ct-ciorna", x => x.length), 1);
  await page.click('[data-c="ci-da"]'); assert.equal(await page.inputValue('[data-f="tel"]'), "0700 999 999");
  assert.deepEqual(errors, []);
});
