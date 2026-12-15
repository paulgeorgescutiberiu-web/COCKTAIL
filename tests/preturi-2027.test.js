/* Lista Pernod Ricard din ianuarie 2027: prețul nou de la 1 ianuarie, cel vechi pentru evenimentele din 2026; lista salvată se aduce la zi fără să atingă prețurile puse de Paul. */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { seed } = require("./date-test.js");
const ROOT = path.join(__dirname, ".."), ORIGIN = "https://app.test/", FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });
async function preturi(salvat) {
  const S = seed(); delete S.docs[`${S.B}/privat/preturi`];
  if (salvat) S.docs[`${S.B}/privat/preturi`] = salvat;
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block" });
  await ctx.addInitScript(s => { window.__SEED = s; }, { docs: S.docs, user: S.user });
  await ctx.route("**/*", r => { const u = r.request().url();
    if (u.startsWith(ORIGIN)) return r.fulfill({ contentType: "text/html; charset=utf-8", body: fs.readFileSync(path.join(ROOT, "index.html")) });
    if (/firebase-app-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebase-[a-z-]+-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: "" });
    if (/fonts\./.test(u)) return r.fulfill({ contentType: "text/css", body: "" });
    return r.abort(); });
  const p = await ctx.newPage(), errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.goto(ORIGIN + "index.html#k=" + S.TEAM);
  await p.waitForFunction(() => window.CPFS && window.__cx && window.__cx.getD(), null, { timeout: 15000 });
  const q = await p.evaluate(async () => { const X = window.__cx, P = await X.loadPrices(), ev = X.getD().events[0];
    const la = d => Object.fromEntries(X.buildRows({ ...ev, date: d }, P).rows.filter(r => r.s === "alcool" && r.brand).map(r => [r.brand, r.pret]));
    return { v: P.v, dec: la(new Date(2026, 11, 31)), ian: la(new Date(2027, 0, 1)) }; });
  assert.deepEqual(errors, []); await ctx.close(); return q;
}
test("decembrie 2026 rămâne pe prețurile vechi, din 1 ianuarie 2027 intră cele noi", async () => {
  const q = await preturi();
  assert.deepEqual([q.dec.ABSOLUT, q.dec.HAVANA, q.dec.JAMESON, q.dec.BEEFEATER], [85.99, 92.4, 111.6, 94]);
  assert.deepEqual([q.ian.ABSOLUT, q.ian.HAVANA, q.ian.JAMESON, q.ian.BEEFEATER], [89.43, 94.26, 112.78, 97.78]);
  assert.equal(q.ian.TANQUERAY, 89); assert.equal(q.ian.APEROL, 82.4);
});
test("lista deja salvată primește prețurile noi, dar un preț pus de mână rămâne", async () => {
  const r = (brand, k, pret) => ({ s: "alcool", tip: brand, brand, unit: "sticla 700 ml", pret, k, f: 1.4286 });
  const q = await preturi({ v: 4, furnizor: "X", discPct: 8, discLabel: "X", rows: [r("ABSOLUT", "VODKA 1L", 85.99), r("BEEFEATER", "GIN", 99)] });
  assert.equal(q.v, 5); assert.equal(q.ian.ABSOLUT, 89.43); assert.equal(q.dec.ABSOLUT, 85.99);
  assert.equal(q.ian.BEEFEATER, 99); assert.equal(q.dec.BEEFEATER, 99);
});
