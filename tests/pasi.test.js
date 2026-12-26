/* Pașii evenimentului: fiecare bifă se scrie acolo unde stă informația (contract, fișă, încărcare), iar navigarea
   pornește de la Calendar, cu dosarul fiecărui eveniment pe etape.   Rulare: npm test   (după bash src/build.sh) */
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

test("avansul, diferența și mulțumirea bifate la Pașii ajung în contract, și invers", async () => {
  const S = seed(), { p, ctx, errors } = await open(S), C1 = S.B + "/contracte/c1";
  await p.evaluate(() => window.__go("ev:e1:pasi")); await desfa(p);
  await p.click('#evPasi [data-sk="e1:avans"]');
  await p.waitForFunction(k => window.__STORE.get(k).avansPlatit === true, C1);
  await p.click('#evPasi [data-sk="e1:rest"]');
  await p.waitForFunction(k => window.__STORE.get(k).restPlatit === true, C1);
  await p.click('#evPasi [data-sk="e1:thx"]');
  await p.waitForFunction(k => !!window.__STORE.get(k).thanksAt, C1);
  await p.evaluate(() => window.__go("cal"));
  await p.waitForFunction(() => /Comanda/.test(document.querySelector("#aziL").textContent) && !/Avans/.test(document.querySelector("#aziL").textContent));
  // debifat în contract = debifat la Pașii
  await p.evaluate(k => firebase.firestore().doc(k).set({ avansPlatit: false }, { merge: true }), C1);
  await p.evaluate(() => window.__go("ev:e1:pasi")); await desfa(p);
  await p.waitForFunction(() => !document.querySelector('#evPasi [data-sk="e1:avans"]').checked);
  assert.equal(await p.$eval('#evPasi [data-sk="e1:contract"]', e => e.disabled), true, "contractul nu se bifează de mână");
  assert.deepEqual(errors, []); await ctx.close();
});

test("transportul scris la Pașii ajunge în fișă, fără să strice restul fișei și bifele", async () => {
  const S = seed(), { p, ctx, errors } = await open(S), inainte = (await fisa(p, S)).aoa;
  await p.evaluate(() => window.__go("ev:e1:incarcare"));
  await p.click('#evView label:has([data-k])');
  await p.click('#evView [data-mode="pasi"]'); await desfa(p);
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
  await p.evaluate(() => window.__go("ev:e1:pasi")); await desfa(p);
  const cb = k => p.$eval(`#evPasi [data-sk="e1:${k}"]`, e => e.checked);
  assert.equal(await cb("transport"), false, "nu e făcut cât timp barmanii nu îl văd");
  assert.equal(await cb("print"), true, "bifa veche de print pe săptămână se păstrează la evenimente");
  await p.click('#evPasi [data-sact="transport"]');
  await p.waitForFunction(k => /Toyota, Sebi/.test(window.__STORE.get(k).json), S.B + "/config/evenimente");
  await p.click('#evPasi [data-sact="incarcare"]');
  await p.click("#evAll"); await p.click("#evAll");
  await p.waitForFunction(k => Object.keys((window.__STORE.get(k) || { items: {} }).items).length === 2, `${S.B}/checks/${S.ds}/events/e1`);
  await p.click('#evView [data-mode="pasi"]'); await desfa(p);
  assert.equal(await cb("marfa"), true);
  assert.deepEqual(errors, []); await ctx.close();
});

test("navigarea: Calendar, Marfă pe părți, Restul; drumul înapoi; fișa începută nu se pierde", async () => {
  const S = seed(), { p, ctx, errors } = await open(S);
  const unde = () => p.evaluate(() => [document.querySelector('.grpnav [aria-current="page"]').textContent, (document.querySelector('.subtabs:not([hidden]) [aria-current="page"]') || {}).textContent || "", (document.querySelector('.marfa-n:not([hidden]) [aria-selected="true"]') || {}).textContent || ""]);
  assert.ok(await p.isVisible("#v-acasa"), "pornește de pe Acasă"); await p.click('[data-bar="cal"]');
  assert.deepEqual(await unde(), ["Calendar", "", ""]);
  await p.$eval('.grpnav [data-g="marfa"]', b => b.click()); assert.deepEqual(await unde(), ["Marfă", "", "Total"]);
  assert.equal(await p.$eval("#calRest", e => e.offsetParent), null, "restanțele se văd doar în Calendar");
  for (const [k, t] of [["stoc", "Stoc și comandă"], ["sapt", "Metro"], ["prep", "Premixuri"], ["consum", "Consum"]]) {
    await p.click(`[data-mf="${k}"]`); assert.deepEqual(await unde(), ["Marfă", "", t]);
    assert.equal(await p.$$eval("#marfaPas [data-sk]", l => l.length), k === "consum" ? 0 : 1); }
  await p.click('[data-mf="sapt"]'); await p.click("#marfaPas label");
  await p.waitForFunction(k => (window.__STORE.get(k) || { checks: {} }).checks["w:metro"], `${S.B}/privat/sapt-${S.ds}`);
  assert.deepEqual(await unde(), ["Marfă", "", "Metro ✓"]);
  await p.$eval('.grpnav [data-g="cal"]', b => b.click()); await p.click('#evView [data-r="e2"]');
  assert.deepEqual(await unde(), ["Calendar", "", ""]);
  assert.match(await p.$eval("#evView .ev-hero h2", e => e.textContent), /Botez Ionescu/);
  assert.equal(await p.$eval(".ev-top", e => e.hidden), true);
  await p.click('#evView [data-mode="fisa"]'); await p.click("[data-enedit]"); await p.click('[data-enact="cancel"]');
  assert.match(await p.$eval("#evView .ev-hero h2", e => e.textContent), /Botez Ionescu/, "după Renunță rămâi la eveniment");
  await p.click(".nav-ina"); assert.ok(await p.$("#calRest:not([hidden])")); assert.match(await p.$eval("h1", e => e.textContent), /^Calendar/);
  await p.$eval('.grpnav [data-g="rest"]', b => b.click()); assert.deepEqual(await unde(), ["Restul", "", ""]); assert.ok(await p.isVisible("#v-echipa"));
  await p.evaluate(() => window.__go("date")); assert.match(await p.$eval("h1", e => e.textContent), /^Date/);
  await p.$eval('.grpnav [data-g="cereri"]', b => b.click()); assert.deepEqual(await unde(), ["Cereri", "Cereri și contracte", ""]);
  await p.$eval('.grpnav [data-g="rest"]', b => b.click()); await p.evaluate(() => window.__go("feedback")); assert.match(await p.$eval("h1", e => e.textContent), /^Feedback/);
  await p.$eval('.grpnav [data-g="cal"]', b => b.click()); await p.click("#evNou"); await p.fill('[data-en="nume"]', "Nunta Test");
  await p.$eval('.grpnav [data-g="bani"]', b => b.click()); await p.$eval('.grpnav [data-g="cal"]', b => b.click());
  assert.equal(await p.$eval('[data-en="nume"]', e => e.value), "Nunta Test");
  assert.deepEqual(errors, []); await ctx.close();
});

test("dosarul: cinci etape, cea curentă deschisă; contractul se deschide și te întorci la dosar", async () => {
  const S = seed(), { p, ctx, errors } = await open(S); await p.evaluate(() => window.__go("cal"));
  await p.click('#evView [data-r="e1"]');
  assert.deepEqual(await p.$$eval("#evPasi .do-et summary b", L => L.map(x => x.textContent)), ["1. Cerere și ofertă", "2. Contract și avans", "3. Pregătire", "4. Ziua evenimentului", "5. Închidere"]);
  assert.deepEqual(await p.$$eval("#evPasi .do-et[open]", L => L.map(x => x.dataset.det)), ["2"], "avansul lipsește, deci e la etapa 2");
  assert.equal(await p.$$eval("#evPasi [data-sk]", L => L.length), 13, "toți pașii sunt în dosar");
  await p.click('#evPasi [data-sk="e1:avans"]');
  await p.waitForFunction(() => document.querySelector('#evPasi [data-det="3"]').open && document.querySelector('#evPasi [data-det="2"]').classList.contains("ok"));
  await p.click('#evPasi [data-det="1"] summary'); await p.click('#evPasi [data-det="1"] [data-sact]');
  await p.waitForFunction(() => /1 contract/.test(document.querySelector("#v-contracte").innerText));
  assert.match(await p.$eval(".nav-ina", e => e.textContent), /Nunta Ana/);
  await p.click(".nav-ina"); await p.waitForSelector("#evPasi .do-et");
  assert.deepEqual(errors, []); await ctx.close();
});

test("calendarul: contractele care nu sunt în fișă apar la data lor, o singură dată, și deschid contractul", async () => {
  const S = seed(), { p, ctx, errors } = await open(S); await p.evaluate(() => window.__go("cal"));
  const nr = await p.$$eval("#v-evenimente [data-calct]", L => L.map(x => x.dataset.calct));
  assert.ok(nr.includes("c3"), "evenimentul viitor"); assert.ok(nr.includes("c2"), "evenimentul trecut"); assert.ok(!nr.includes("c1"), "c1 e deja în fișă");
  assert.equal(new Set(nr).size, nr.length);
  await p.$$eval("#evTarziu details", L => L.forEach(d => { d.open = true; }));
  await p.click('[data-calct="c3"]');
  await p.waitForFunction(() => /Ion Vasile/i.test(document.querySelector("#v-contracte").innerText) && /1 contract/.test(document.querySelector("#v-contracte").innerText));
  assert.deepEqual(errors, []); await ctx.close();
});

test("calendarul: De făcut stă sub evenimentele apropiate, iar Mai târziu jos de tot", async () => {
  const S = seed(), d = new Date(); d.setDate(d.getDate() + 60);
  const k = Object.keys(S.docs).find(x => /\/contracte\/c3$/.test(x)); S.docs[k].dataEv = d.toISOString().slice(0, 10);
  const { p, ctx, errors } = await open(S); await p.evaluate(() => window.__go("cal"));
  await p.waitForSelector("#aziSr #srF");
  const y = await p.evaluate(() => ["#evView", "#aziSr", "#aziChat", "#evTarziu"].map(s => document.querySelector(s).getBoundingClientRect().top));
  assert.deepEqual(y, [...y].sort((a, b) => a - b));
  assert.match(await p.$eval("#evTarziu", e => e.innerText), /Mai târziu/i); assert.doesNotMatch(await p.$eval("#evView", e => e.innerText), /Mai târziu/i);
  await p.$$eval("#evTarziu details", L => L.forEach(x => { x.open = true; })); await p.waitForTimeout(100);
  if (process.env.CP_SHOTS) { fs.mkdirSync(process.env.CP_SHOTS, { recursive: true }); await p.screenshot({ path: path.join(process.env.CP_SHOTS, "calendar.png"), fullPage: true }); }
  await p.click('#evTarziu [data-calct="c3"]');
  await p.waitForFunction(() => /1 contract/.test(document.querySelector("#v-contracte").innerText));
  await p.$eval('.grpnav [data-g="cal"]', b => b.click()); await p.click('#evView [data-r="e1"]');
  assert.equal(await p.$eval("#evTarziu", e => e.innerHTML), "", "în dosarul unui eveniment nu apare Mai târziu");
  assert.deepEqual(errors, []); await ctx.close();
});

test("calendarul merge și fără fișă încărcată: contractele apar la data lor", async () => {
  const S = seed(); delete S.docs[S.B + "/config/evenimente"];
  const { p, ctx, errors } = await open(S);
  await p.waitForSelector('#v-evenimente [data-calct="c1"]', { state: "attached" });
  assert.deepEqual(errors, []); await ctx.close();
});

test("barmanul: Fișa, Încărcare, Retur și taburile lui rămân; fără Pașii", async () => {
  const S = seed(); S.user = { uid: "uid-b", email: null, isAnonymous: true };
  S.docs[`${S.B}/acces/uid-b`] = { cod: "1234" }; S.docs[`${S.B}/oameni/uid-b`] = { name: "Ana", proc: { ok: { cod: "1234", v: 1 } } }; S.docs[`${S.B}/coduri/1234`] = { pana: new Date(Date.now() + 864e5).toISOString() };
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

test("codul de acces: se face și se copiază din dosar, e bifat la toate evenimentele, se redeschide la un cod nou", async () => {
  const S = seed(), { p, ctx, errors } = await open(S);
  await p.evaluate(() => { navigator.clipboard.writeText = async t => { window.__CP = t; }; window.__go("ev:e1:pasi"); }); await desfa(p);
  const R = e => `#evPasi label:has([data-sk="${e}:cod"])`, cb = e => p.$eval(`#evPasi [data-sk="${e}:cod"]`, x => x.checked);
  assert.match(await p.innerText(R("e1")), /Codul de acces trimis barmanilor[^]*nu e făcut încă/);
  assert.doesNotMatch(await p.textContent("#evPasi"), /Fișa trimisă barmanilor/);
  assert.equal(await p.$eval('#evPasi [data-sk="e1:cod"]', x => x.disabled), true, "fără cod nu ai ce bifa");
  await p.click('#evPasi [data-sact="cod"]');
  await p.waitForFunction(() => window.__CP && document.querySelector('#evPasi [data-sk="e1:cod"]').checked);
  const coduri = () => p.evaluate(B => [...window.__STORE.keys()].filter(k => k.startsWith(B + "/coduri/")).map(k => k.split("/").pop()), S.B);
  const [cod] = await coduri(); assert.equal((await coduri()).length, 1);
  assert.ok((await p.evaluate(() => window.__CP)).includes(cod)); assert.ok((await p.innerText(R("e1"))).includes(cod), "codul se vede în dosar");
  await p.waitForFunction(([k, c]) => (window.__STORE.get(k) || { checks: {} }).checks["w:cod"] === c, [`${S.B}/privat/sapt-${S.ds}`, cod]);
  const alt = await p.evaluate(() => window.__saptTodo().evs.map(e => e.lipsa.some(x => x.k === "cod")));
  assert.ok(alt.length && alt.every(x => !x), "bifat la toate evenimentele");
  // debifat și bifat de mână
  await p.click('#evPasi [data-sk="e1:cod"]'); await p.waitForFunction(() => !document.querySelector('#evPasi [data-sk="e1:cod"]').checked);
  await p.click('#evPasi [data-sk="e1:cod"]'); await p.waitForFunction(() => document.querySelector('#evPasi [data-sk="e1:cod"]').checked);
  // cod nou din Echipa: pasul se redeschide
  await p.evaluate(() => window.__go("echipa")); await p.click("[data-acnou]");
  await p.waitForFunction(c => document.querySelector(".ac-big") && document.querySelector(".ac-big").textContent !== c, cod);
  await p.evaluate(() => window.__go("ev:e1:pasi")); await desfa(p);
  assert.equal(await cb("e1"), false);
  if (process.env.POZA) await p.locator(R("e1")).screenshot({ path: process.env.POZA });
  await p.click('#evPasi [data-sact="cod"]'); await p.waitForFunction(() => document.querySelector('#evPasi [data-sk="e1:cod"]').checked);
  assert.deepEqual(errors, []); await ctx.close();
});
