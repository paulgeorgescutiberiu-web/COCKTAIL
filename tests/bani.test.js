/* Bani → „Din contracte, încă nenotate”: ce e notat în orice lună nu se mai propune și nu se poate trece de două ori. */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { seed } = require("./date-test.js");
const C = require("../src/cp-core.js");
const ROOT = path.join(__dirname, ".."), ORIGIN = "https://app.test/", FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });
const azi = C.iso(new Date()), luna = n => { const d = new Date(); return C.iso(new Date(d.getFullYear(), d.getMonth() - n, 10)); };
function date(items) {
  const S = seed();
  for (const id of ["c1", "c2", "c3"]) delete S.docs[`${S.B}/contracte/${id}`];
  const ct = (id, nume) => S.docs[`${S.B}/contracte/${id}`] = { nume, locatie: "LOC " + id, dataEv: azi, avans: "500", monedaAvans: "RON", avansPlatit: true, avansPlatitLa: azi, pret: "10", invitati: "10" };
  ct("a1", "NOTAT DEMULT"); ct("a2", "NENOTAT DELOC");
  S.docs[`${S.B}/privat/bani`] = { curs: "5", firma: "Bar Philosophy SRL" };
  for (const [n, id, ref] of items) S.docs[`${S.B}/privat/bani-${luna(n).slice(0, 7)}`] = { items: { [id]: { tip: "in", suma: 500, moneda: "RON", cat: "Avans eveniment", data: luna(n), met: "numerar", nota: "Avans " + id, ref, at: azi } } };
  return S;
}
async function open(S) {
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
  await p.waitForFunction(() => window.CPFS && window.__go && window.__ev, null, { timeout: 15000 });
  await p.evaluate(() => window.__go("bani"));
  await p.waitForSelector('#v-bani [data-bn="sg"]');
  return { p, ctx, errors };
}
const text = p => p.$eval("#v-bani", e => e.innerText);

test("un avans notat acum 5 luni sau acum 2 ani nu se mai propune; cel nenotat, da", async () => {
  for (const n of [5, 24]) {
    const { p, ctx, errors } = await open(date([[n, "x1", "a1|avans"]]));
    const t = await text(p);
    assert.doesNotMatch(t, /Loc A1/i); assert.match(t, /Loc A2/i); assert.equal(await p.$("#bnDublu"), null);
    assert.deepEqual(errors, []); await ctx.close();
  }
});

test("adăugarea merge o dată; dacă a fost notat între timp de pe alt telefon, nu se trece din nou", async () => {
  const S = date([[5, "x1", "a1|avans"]]), k = `${S.B}/privat/bani-${azi.slice(0, 7)}`;
  let o = await open(S);
  await o.p.click('#v-bani [data-bn="sg"]'); await o.p.click('#v-bani [data-bn="save"]');
  await o.p.waitForFunction(k => Object.values((window.__STORE.get(k) || { items: {} }).items).length === 1, k);
  await o.p.waitForFunction(() => !document.querySelector('#v-bani [data-bn="sg"]'));
  assert.deepEqual(o.errors, []); await o.ctx.close();
  o = await open(S);
  await o.p.click('#v-bani [data-bn="sg"]');
  await o.p.evaluate(([k, x]) => window.__STORE.set(k, { items: { alt: x } }), [k, { tip: "in", suma: 500, moneda: "RON", cat: "Avans eveniment", data: azi, ref: "a2|avans", at: azi }]);
  await o.p.click('#v-bani [data-bn="save"]');
  await o.p.waitForFunction(() => /Era deja notat/.test(document.getElementById("toast").textContent));
  assert.deepEqual(await o.p.evaluate(k => Object.keys(window.__STORE.get(k).items), k), ["alt"]);
  assert.deepEqual(o.errors, []); await o.ctx.close();
});

test("sumele trecute deja de două ori sunt semnalate, nu șterse", async () => {
  const S = date([[5, "x1", "a1|avans"], [3, "x2", "a1|avans"]]), { p, ctx } = await open(S);
  assert.match(await p.$eval("#bnDublu", e => e.innerText), /Notate de două ori: Avans x1/);
  assert.equal(await p.evaluate(B => [...window.__STORE.keys()].filter(k => k.startsWith(B + "/privat/bani-")).length, S.B), 2);
  await ctx.close();
});
