/* Pașii evenimentului: fiecare bifă se scrie acolo unde stă informația (contract, fișă, încărcare), iar navigarea
   urmează regula Săptămâna = comun, Evenimentul = al lui.   Rulare: npm test   (după bash src/build.sh) */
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
const doc = (p, k) => p.evaluate(k => JSON.parse(JSON.stringify(window.__STORE.get(k) || null)), k);
const fisa = async (p, S) => JSON.parse((await doc(p, S.B + "/config/evenimente")).json);
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });

test("avansul, diferența și mulțumirea bifate la Pașii ajung în contract, și invers", async () => {
  const S = seed(), { p, ctx, errors } = await open(S), C1 = S.B + "/contracte/c1";
  await p.evaluate(() => window.__go("ev:e1:pasi"));
  await p.click('#evPasi [data-sk="e1:avans"]');
  await p.waitForFunction(k => window.__STORE.get(k).avansPlatit === true, C1);
  await p.click('#evPasi [data-sk="e1:rest"]');
  await p.waitForFunction(k => window.__STORE.get(k).restPlatit === true, C1);
  await p.click('#evPasi [data-sk="e1:thx"]');
  await p.waitForFunction(k => !!window.__STORE.get(k).thanksAt, C1);
  await p.evaluate(() => window.__go("azi"));
  await p.waitForFunction(() => /Pregătirea/i.test(document.querySelector("#aziL").innerText));
  assert.doesNotMatch(await p.$eval("#aziL", e => e.innerText), /Avans/);
  // debifat în contract = debifat la Pașii
  await p.evaluate(k => firebase.firestore().doc(k).set({ avansPlatit: false }, { merge: true }), C1);
  await p.evaluate(() => window.__go("ev:e1:pasi"));
  await p.waitForFunction(() => !document.querySelector('#evPasi [data-sk="e1:avans"]').checked);
  assert.equal(await p.$eval('#evPasi [data-sk="e1:contract"]', e => e.disabled), true, "contractul nu se bifează de mână");
  assert.deepEqual(errors, []); await ctx.close();
});

test("transportul scris la Pașii ajunge în fișă, fără să strice restul fișei și bifele", async () => {
  const S = seed(), { p, ctx, errors } = await open(S), inainte = (await fisa(p, S)).aoa;
  await p.evaluate(() => window.__go("ev:e1:incarcare"));
  await p.click('#evView label:has([data-k])');
  await p.click('#evView [data-mode="pasi"]');
  await p.fill('[data-st="e1:transport"]', "Dacia, Andra conduce, 15:00");
  await p.press('[data-st="e1:transport"]', "Tab");
  await p.waitForFunction(k => /Andra conduce/.test(window.__STORE.get(k).json), S.B + "/config/evenimente");
  const dupa = (await fisa(p, S)).aoa;
  assert.deepEqual(dupa.slice(0, inainte.length).map(r => r.slice(0, 3)), inainte.map(r => r.slice(0, 3)), "restul fișei rămâne la fel");
  assert.deepEqual(dupa.at(-1).slice(0, 3), ["TRANSPORT", "Dacia, Andra conduce, 15:00", null]);
  await p.waitForFunction(() => document.querySelector('#evPasi [data-sk="e1:transport"]').checked);
  assert.match(await p.$eval('#evPasi label:has([data-sk="e1:marfa"])', e => e.innerText), /1 din 2 articole/);
  await p.click('#evView [data-mode="fisa"]');
  assert.match(await p.$eval("#evView .ev-hero", e => e.innerText), /Dacia, Andra conduce, 15:00/);
  assert.deepEqual(errors, []); await ctx.close();
});

test("marfa: „Bifează tot” (cu confirmare) face pasul; transportul vechi, scris doar la Pașii, se poate trimite în fișă", async () => {
  const S = seed(); S.docs[`${S.B}/privat/sapt-${S.ds}`] = { checks: { "w:print": true, "e1:transport": true, "e1:contract": true }, txt: { "e1:transport": "Toyota, Sebi" } };
  const { p, ctx, errors } = await open(S);
  await p.evaluate(() => window.__go("ev:e1:pasi"));
  const cb = k => p.$eval(`#evPasi [data-sk="e1:${k}"]`, e => e.checked);
  assert.equal(await cb("transport"), false, "nu e făcut cât timp barmanii nu îl văd");
  assert.equal(await cb("print"), true, "bifa veche de print pe săptămână se păstrează la evenimente");
  await p.click('#evPasi [data-sact="transport"]');
  await p.waitForFunction(k => /Toyota, Sebi/.test(window.__STORE.get(k).json), S.B + "/config/evenimente");
  await p.click('#evPasi [data-sact="incarcare"]');
  await p.click("#evAll"); await p.click("#evAll");
  await p.waitForFunction(k => Object.keys((window.__STORE.get(k) || { items: {} }).items).length === 2, `${S.B}/checks/${S.ds}/events/e1`);
  await p.click('#evView [data-mode="pasi"]');
  assert.equal(await cb("marfa"), true);
  assert.deepEqual(errors, []); await ctx.close();
});

test("navigarea: Săptămâna (evenimente, marfă, echipă), Evenimentul deschis pe cel mai apropiat, Mai mult", async () => {
  const S = seed(), { p, ctx, errors } = await open(S);
  const unde = () => p.evaluate(() => [document.querySelector('.grpnav [aria-current="page"]').textContent, (document.querySelector('.subtabs:not([hidden]) [aria-current="page"]') || {}).textContent || "", (document.querySelector('.marfa-n:not([hidden]) [aria-selected="true"]') || {}).textContent || ""]);
  await p.click('.grpnav [data-g="sapt"]'); assert.deepEqual(await unde(), ["Săptămâna", "Evenimente", ""]);
  await p.click('.subtabs [data-sv="marfa"]'); assert.deepEqual(await unde(), ["Săptămâna", "Marfă", "Total"]);
  for (const [k, t] of [["stoc", "Stoc și comandă"], ["sapt", "Metro"], ["prep", "Premixuri"], ["consum", "Consum"]]) {
    await p.click(`[data-mf="${k}"]`); assert.deepEqual(await unde(), ["Săptămâna", "Marfă", t]);
    assert.equal(await p.$$eval("#marfaPas [data-sk]", l => l.length), k === "consum" ? 0 : 1); }
  await p.click('[data-mf="sapt"]'); await p.click("#marfaPas label");
  await p.waitForFunction(k => (window.__STORE.get(k) || { checks: {} }).checks["w:metro"], `${S.B}/privat/sapt-${S.ds}`);
  assert.deepEqual(await unde(), ["Săptămâna", "Marfă", "Metro ✓"]);
  await p.click('.grpnav [data-g="ev"]'); assert.deepEqual(await unde(), ["Evenimentul", "", ""]);
  assert.match(await p.$eval("#evView .ev-hero h2", e => e.textContent), /Botez Ionescu/, "cel de la 14:00 e primul");
  assert.equal(await p.$eval(".ev-top", e => e.hidden), true);
  await p.click("[data-enedit]"); assert.equal((await unde())[0], "Evenimentul");
  await p.click('[data-enact="cancel"]'); assert.equal((await unde())[0], "Evenimentul", "după Renunță rămâi la eveniment");
  await p.click('.grpnav [data-g="mai"]'); await p.click('.subtabs [data-sv="date"]'); assert.deepEqual(await unde(), ["Mai mult", "Date și backup", ""]);
  await p.click('.grpnav [data-g="clienti"]'); assert.deepEqual(await unde(), ["Clienți", "Contracte și cereri", ""]);
  await p.click('.grpnav [data-g="mai"]'); await p.click('.subtabs [data-sv="feedback"]'); assert.deepEqual(await unde(), ["Mai mult", "Feedback", ""]);
  await p.click('.grpnav [data-g="sapt"]'); await p.click('.subtabs [data-sv="echipa"]'); assert.deepEqual(await unde(), ["Săptămâna", "Echipa", ""]);
  // o fișă începută nu se pierde când pleci de pe ecran
  await p.click('.subtabs [data-sv="evl"]'); await p.click("#evNou"); await p.fill('[data-en="nume"]', "Nunta Test");
  await p.click('.grpnav [data-g="azi"]'); await p.click('.grpnav [data-g="sapt"]');
  assert.equal(await p.$eval('[data-en="nume"]', e => e.value), "Nunta Test");
  assert.deepEqual(errors, []); await ctx.close();
});

test("barmanul: Fișa, Încărcare, Retur și taburile lui rămân; fără Pașii", async () => {
  const S = seed(); S.user = { uid: "uid-b", email: null, isAnonymous: true };
  S.docs[`${S.B}/acces/uid-b`] = { cod: "1234" }; S.docs[`${S.B}/coduri/1234`] = { pana: new Date(Date.now() + 864e5).toISOString() };
  const { p, ctx, errors } = await open(S);
  assert.deepEqual(await p.$$eval(".grpnav button", b => b.map(x => x.textContent)), ["Evenimentul", "Rețetar", "Disponibilitate", "Mai mult"]);
  assert.match(await p.$eval("#evTabs", e => e.innerText), /Ziua[\s\S]*Total marfă[\s\S]*Consum[\s\S]*Preparare/);
  await p.click(".ev-trow >> nth=0");
  assert.deepEqual(await p.$$eval("#evView [data-mode]", b => b.map(x => x.textContent)), ["Fișa", "Încărcare", "Retur și consum"]);
  await p.click('#evView [data-mode="incarcare"]');
  assert.equal(await p.$("#evAll"), null, "„Bifează tot” e doar pentru Paul");
  await p.click("#evView label:has([data-k])");
  await p.waitForFunction(() => /1 din 2 bifate/.test(document.querySelector("#evView").innerText));
  assert.equal(await p.$("#marfaPas .sp-row"), null);
  assert.deepEqual(errors, []); await ctx.close();
});

test("aplicația separată „Săptămâna” (?sapt) merge în continuare, cu toate la un loc", async () => {
  const S = seed(), { p, ctx, errors } = await open(S, "?sapt");
  await p.waitForSelector("#v-sapt .sp-ev");
  const t = await p.$eval("#v-sapt", e => e.innerText);
  assert.match(t, /Spune-mi ce ai făcut/); assert.match(t, /De făcut: pregătire și depozit/); assert.match(t, /Marfa săptămânii/); assert.match(t, /Nunta Ana Si Dan/);
  await p.click('#v-sapt [data-sk="e1:avans"]');
  await p.waitForFunction(k => window.__STORE.get(k).avansPlatit === true, S.B + "/contracte/c1");
  assert.deepEqual(errors, []); await ctx.close();
});
