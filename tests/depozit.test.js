/* Ora la depozit (încărcare): se scrie în fișă, o vede echipa, gol = nu apare nicăieri.   Rulare: npm test */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { seed } = require("./date-test.js");
const ROOT = path.join(__dirname, ".."), ORIGIN = "https://app.test/", FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
let browser;
async function open(S, q = "") {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block" });
  await ctx.addInitScript(s => { window.__SEED = s; try { localStorage.setItem("cp-name", "Test"); } catch (e) {} }, { docs: S.docs, user: S.user });
  await ctx.route("**/*", r => { const u = r.request().url();
    if (u.startsWith(ORIGIN)) { const f = path.join(ROOT, decodeURIComponent(new URL(u).pathname.slice(1)) || "index.html");
      return fs.existsSync(f) ? r.fulfill({ contentType: /html$/.test(f) ? "text/html; charset=utf-8" : "application/octet-stream", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); }
    if (/firebase-app-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebase-[a-z-]+-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: "" });
    if (/fonts\./.test(u)) return r.fulfill({ contentType: "text/css", body: "" });
    return r.abort(); });
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(ORIGIN + "index.html" + q + "#k=" + S.TEAM);
  await p.waitForFunction(() => window.CPFS && window.__ev && window.__cer, null, { timeout: 15000 });
  await p.waitForTimeout(600);
  return { p, ctx, errors };
}
const desfa = p => p.$$eval("#evPasi details", L => L.forEach(d => { d.open = true; }));   // toate etapele dosarului
const doc = (p, k) => p.evaluate(k => JSON.parse(JSON.stringify(window.__STORE.get(k) || null)), k);
const fisa = async (p, S) => JSON.parse((await doc(p, S.B + "/config/evenimente")).json);
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });
const depRow = A => A.find(r => r && r[0] === "PREZENTARE DEPOZIT");

test("ora la depozit: se salvează în fișă fără să mute rândurile, se vede, se poate șterge", async () => {
  const S = seed(), { p, ctx, errors } = await open(S), inainte = (await fisa(p, S)).aoa, K = S.B + "/config/evenimente";
  await p.evaluate(() => window.__go("ev:e1:fisa"));
  assert.doesNotMatch(await p.$eval("#evView .ev-hero", e => e.innerText), /depozit/i);
  const ora = await p.evaluate(() => window.__cp.parseAOA(window.__cp.evd().aoa, window.__cp.evd().fileName).events.map(e => e.time));
  await p.click("[data-enedit]");
  await p.fill('[data-en="depozit"]', "14:30");
  if (process.env.CP_SHOTS) await p.screenshot({ path: path.join(process.env.CP_SHOTS, "depozit-form.png") });
  await p.click('[data-enact="save"]');
  await p.waitForFunction(k => /PREZENTARE DEPOZIT/.test(window.__STORE.get(k).json), K);
  const A = (await fisa(p, S)).aoa;
  assert.equal(depRow(A)[1], "14:30"); assert.ok(!depRow(A)[2], "celălalt eveniment rămâne gol");
  assert.deepEqual(A.slice(0, inainte.length).map(r => r[0] ?? null), inainte.map(r => r[0] ?? null), "bifele țin de numărul rândului");
  const P = await p.evaluate(() => { const x = window.__cp.evd(), d = window.__cp.parseAOA(x.aoa, x.fileName); return { t: d.events.map(e => e.time), d: d.events.map(e => e.depozit), art: d.items.some(i => /DEPOZIT/i.test(i.excelLabel)) }; });
  assert.deepEqual(P.t, ora, "ora începerii nu se schimbă"); assert.equal(P.d[0], "14:30"); assert.equal(P.art, false, "nu apare ca articol de marfă");
  await p.evaluate(() => window.__go("ev:e1:fisa"));
  assert.match(await p.$eval("#evView .ev-hero", e => e.innerText), /La depozit, încărcare\s+14:30/i);
  if (process.env.CP_SHOTS) await p.screenshot({ path: path.join(process.env.CP_SHOTS, "depozit-fisa.png") });
  await p.evaluate(() => window.__go("ev:e1:incarcare"));
  assert.match(await p.$eval("#evView .ev-mini", e => e.innerText), /la depozit 14:30/);
  await p.evaluate(() => window.__go("cal"));
  assert.match(await p.$eval('#evView [data-r="e1"]', e => e.innerText), /la depozit 14:30/);
  await p.evaluate(() => window.__go("ev:e1:fisa")); await p.click("[data-enedit]");
  assert.equal(await p.inputValue('[data-en="depozit"]'), "14:30");
  await p.fill('[data-en="depozit"]', ""); await p.click('[data-enact="save"]');
  await p.waitForFunction(k => !/14:30/.test(window.__STORE.get(k).json), K);
  assert.deepEqual(errors, []); await ctx.close();
});

test("ora la depozit nu se împarte ca marfa la „Împarte în baruri”", async () => {
  const S = seed(), { p, ctx } = await open(S);
  const out = await p.evaluate(() => window.__enSplitAOA([["", "NUNTA"], ["PREZENTARE DEPOZIT", "14:30"], ["GIN", 4]], 1, 2));
  assert.deepEqual(out[1].slice(1, 3), ["14:30", "14:30"]); await ctx.close();
});
