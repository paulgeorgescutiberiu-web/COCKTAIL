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
const rand = n => p.locator(".ev-ret", { hasText: new RegExp("^\\s*" + n + "\\s*dus") }).first();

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
test("Retur: un singur buton, „Consumat integral”; returul scris de mână, luat în plus", async () => {
  await p.evaluate(() => window.__go("ev:e1:retur")); await p.waitForSelector("[data-rq]");
  const n = await p.locator("#evView .ev-rin").count(); assert.equal(await p.locator("#evView .rt-q button").count(), n, "câte un buton la fiecare poziție");
  assert.ok((await p.$$eval("#evView .rt-q button", L => L.map(b => b.textContent.replace("✓ ", "")))).every(t => t === "Consumat integral"));
  assert.doesNotMatch(await p.innerText("#evView"), /Totul returnat|Pierdere|Toate s-au întors/);
  const G = rand("Gin"), V = rand("Aperol"), b = V.getByText("Consumat integral");
  await b.click(); await pauza(); assert.equal(await V.locator(".ev-rin").inputValue(), "0"); assert.equal(await b.getAttribute("aria-pressed"), "true");
  await b.click(); await pauza(); assert.equal(await V.locator(".ev-rin").inputValue(), "", "apăsat din nou, se anulează");
  await G.locator(".ev-rin").fill("1,5"); await G.locator(".ev-rin").blur(); await pauza();
  await p.selectOption(".ev-xadd", { label: "Gin" }); await p.fill('.ev-xin[data-f="plus"]', "2"); await p.keyboard.press("Tab"); await pauza();
  const q = await p.evaluate(async () => { const X = window.__cx, P = await X.loadPrices(), e = X.getD().events.find(e => e.id === "e1"), c = X.buildRows(e, P).cons.find(c => c.label === "Gin"); return [c.sent, c.ret, c.cons]; });
  assert.equal(q[1], 1.5); assert.equal(q[2], q[0] - 1.5, "ce s-a luat în plus intră în consum"); assert.deepEqual(errors, []);
});

/* 16 dec. 2026: barmanii văd toate pozițiile, și cele fără cantitate; Paul marchează ce pune el */
const C = require("../src/cp-core.js");
async function cuFisa(user, zile = 0, plus = []) {
  const { seed } = require("./date-test.js"), fs = require("fs"), S = seed(), d = C.iso(C.addDays(new Date(), zile)).split("-").reverse().join(".");
  const aoa = [["", "NUNTA ANA SI DAN", "BOTEZ"], ["DATA", d, d], ["BAR", "da", "da"], ["MASA", "NU", "da"], ["LINGURITE", null, null], ["PENSETA", null, null], ["MENTA", null, 2], ["GIN", 3, 1], ["ROM 1L", 0, 1], ...plus];
  S.docs[`${S.B}/config/evenimente`] = { json: JSON.stringify({ fileName: "Saptamana test.xlsx", aoa }), at: new Date().toISOString() };
  S.docs[`${S.B}/coduri/ABC234`] = { pana: new Date(Date.now() + 3 * 864e5).toISOString() }; S.docs[`${S.B}/acces/uid-ana`] = { cod: "ABC234", nume: "Ana" }; S.docs[`${S.B}/oameni/uid-ana`] = { name: "Ana", proc: { ok: { cod: "ABC234", v: 1 } } };
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }), q = await ctx.newPage(), er = []; q.on("pageerror", e => er.push(e.message));
  await ctx.addInitScript(s => { window.__SEED = s; try { localStorage.setItem("cp-name", "Ana"); } catch (e) {} }, { docs: S.docs, user: user || {} });
  const F = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
  await ctx.route("**/*", r => { const u = r.request().url();
    if (u.startsWith("https://app.test/index.html")) return r.fulfill({ contentType: "text/html; charset=utf-8", body: fs.readFileSync(path.join(__dirname, "..", "index.html")) });
    if (/firebase-app-compat/.test(u)) return r.fulfill({ contentType: "text/javascript", body: F });
    if (/firebase-[a-z-]+-compat/.test(u)) return r.fulfill({ contentType: "text/javascript", body: "" }); return r.abort(); });
  await q.goto("https://app.test/index.html#k=" + S.TEAM); await q.waitForFunction(() => window.CPFS && window.__ev && document.querySelector(".grpnav")); await q.waitForTimeout(500);
  return { q, ctx, er, K: `${S.B}/config/evenimente` };
}
const deschide = async q => { await q.evaluate(() => window.__go("ev:e1:incarcare")); await q.waitForSelector(".inc-nr"); };
const poza = (q, n) => process.env.CP_SHOTS && q.screenshot({ path: path.join(process.env.CP_SHOTS, n + ".png"), fullPage: true });

test("Încărcare: apar toate pozițiile; echipamentul gol se încarcă, marfa fără cantitate doar se vede", async () => {
  const { q, ctx, er } = await cuFisa(); await deschide(q);
  assert.match(await q.innerText(".inc-nr"), /Mai ai 4 de încărcat/);   // bar, lingurițe, pensetă, gin; masa e „nu”
  const L = await q.$$eval("#evView .ev-item .lbl", x => x.map(y => y.firstChild.textContent));
  for (const n of ["Bar", "Lingurițe", "Pensetă", "Mentă", "Gin", "Rom 1 L"]) assert.ok(L.includes(n), n + " lipsește");
  assert.ok(!L.includes("Masă"), "ce e „nu” nu se ia");
  await q.click('[data-inc="f"]'); assert.match(await q.innerText("#evView"), /Masă/); await q.click('[data-inc="f"]');
  await q.click('[data-inc="fin"]'); assert.match(await q.innerText(".inc-fin"), /Lingurițe/); assert.doesNotMatch(await q.innerText(".inc-fin"), /Mentă|Rom/);
  assert.deepEqual(er, []); await ctx.close();
});
test("„O pune Paul”: un buton pe categorie (premixuri, soft, alcool), nu pe produs; barmanul îl vede și nu i se numără", async () => {
  const { q, ctx, er, K } = await cuFisa(null, 0, [["HUGO", 2, null], ["COLA 1 L", 4, null], ["GHEATA", 10, null]]); await deschide(q);
  assert.equal(await q.locator(".ev-item .inc-p").count(), 0, "nu la fiecare produs"); assert.equal(await q.locator(".ev-h2 .inc-p").count(), 3);
  const cap = n => q.locator("#evView .ev-h2", { hasText: new RegExp(n, "i") }); assert.equal(await cap("Gheață").locator(".inc-p").count(), 0);
  assert.match(await q.innerText(".inc-nr"), /Mai ai 7 de/);
  for (const n of ["Alcool", "Soft"]) { await cap(n).locator(".inc-p").click(); await cap(n).locator('.inc-p[aria-pressed="true"]').waitFor(); }
  assert.match(await q.innerText(".inc-nr"), /Mai ai 5 de/); await poza(q, "inc-paul");
  const rand = () => q.evaluate(k => JSON.parse(window.__STORE.get(k).json).aoa.find(r => r[0] === "PUNE PAUL"), K);
  assert.equal((await rand())[1], "@SOFT | @ALCOOL"); assert.ok(!(await rand())[2], "doar la evenimentul ăsta");
  await q.evaluate(() => window.__go("ev:e1:fisa")); await q.click("[data-enedit]");
  assert.equal(await q.locator(".inc-p").count(), 3); assert.equal(await q.locator('.inc-p[aria-pressed="true"]').count(), 2);
  await q.click('[data-enact="paul"][data-c="soft"]'); await q.click('[data-enact="save"]');
  await q.waitForFunction(k => JSON.parse(window.__STORE.get(k).json).aoa.some(r => r[0] === "PUNE PAUL" && r[1] === "@ALCOOL"), K);
  await deschide(q); for (const n of ["Bar", "Lingurițe", "Pensetă", "Gheață", "Hugo", "Cola"]) { await q.locator(".ev-item label", { hasText: n }).first().click(); await q.waitForTimeout(150); }
  await q.click('[data-inc="fin"]'); assert.match(await q.innerText("#evView"), /Le pune Paul și nu sunt bifate încă: Gin 3(?!, )/i); assert.doesNotMatch(await q.innerText(".inc-fin"), /Poți pleca/);
  assert.deepEqual(er, []); await ctx.close();
  const b = await cuFisa({ uid: "uid-ana", email: null, isAnonymous: true }, 0, [["PUNE PAUL", "@ALCOOL", null]]);
  await b.q.click('#evView .ev-trow:has-text("Nunta")'); await b.q.click('#evView [data-mode="incarcare"]'); await b.q.waitForSelector(".inc-nr");
  assert.equal(await b.q.locator(".inc-p").count(), 0, "barmanul nu are butonul"); assert.match(await b.q.locator("#evView .ev-h2", { hasText: /alcool/i }).innerText(), /O pune Paul/);
  await poza(b.q, "inc-barman"); assert.deepEqual(b.er, []); await b.ctx.close();
});
test("„O pune Paul” cu ordinea din depozit pusă: butoanele stau deasupra listei", async () => {
  const { q, ctx, er } = await cuFisa(); await deschide(q);
  await q.evaluate(() => firebase.firestore().doc(window.CPFS.base + "/config/ordine").set({ list: ["GIN", "BAR"] })); await q.waitForSelector(".inc-pl");
  await q.locator(".inc-pl .inc-p").last().click(); await q.locator('.inc-pl .inc-p[aria-pressed="true"]').waitFor(); assert.match(await q.locator(".ev-item", { hasText: "Gin" }).innerText(), /O pune Paul/);
  assert.deepEqual(er, []); await ctx.close();
});
test("echipamentul scos cu × de la un eveniment devine „nu” doar acolo; la evenimentele trecute rândurile goale nu se numără", async () => {
  const a = await cuFisa(); await a.q.evaluate(() => window.__go("ev:e1:fisa")); await a.q.click("[data-enedit]"); await a.q.click('[data-enact="del"][data-l="LINGURITE"]'); await a.q.click('[data-enact="save"]');
  await a.q.waitForFunction(k => JSON.parse(window.__STORE.get(k).json).aoa.some(r => r[0] === "LINGURITE" && r[1] === "NU" && r[2] == null), a.K); await a.ctx.close();
  const b = await cuFisa(null, -2); assert.equal(await b.q.evaluate(() => window.__ev.marfa("e1").n), 2); await b.ctx.close();
});
const consum = q => q.evaluate(() => { const X = window.__cx; return X.loadPrices().then(P => X.buildRows(X.getD().events.find(e => e.id === "e1"), P).cons.map(c => [c.label, c.sent, c.ret, c.cons])); });
const rind = (q, n) => q.locator(".ev-ret:not(.ev-xrow)", { hasText: n });
async function scrie(q, loc, v) { await loc.fill(v); await q.keyboard.press("Tab"); await q.waitForTimeout(300); }

test("Retur: toate pozițiile, la fel, cu „Consumat integral”, și echipamentul, și ce nu are cantitate în fișă", async () => {
  const { q, ctx, er } = await cuFisa(); await q.evaluate(() => window.__go("ev:e1:retur")); await q.waitForSelector("#evRetCount");
  for (const n of ["Bar", "Lingurițe", "Pensetă", "Mentă", "Gin", "Rom 1 L"]) { assert.equal(await rind(q, n).locator(".ev-rin").count(), 1, n); assert.equal(await rind(q, n).getByText("Consumat integral").count(), 1, n); }
  assert.equal(await rind(q, "Masă").count(), 0, "ce e „nu” în fișă nu apare"); assert.match(await q.innerText("#evView"), /Retur notat la 0 din 1/);
  await rind(q, "Lingurițe").getByText("Consumat integral").click(); await rind(q, "Rom 1 L").getByText("Consumat integral").click(); await rind(q, "Gin").getByText("Consumat integral").click(); await q.waitForTimeout(300);
  assert.equal(await rind(q, "Lingurițe").locator(".ev-rin").inputValue(), "0");
  assert.match(await q.innerText("#evView .cx-warn"), /Rom 1 L \(consumat integral\)/); await poza(q, "retur-la-fel");
  await q.click("[data-retf]").catch(() => {}); assert.deepEqual(er, []); await ctx.close();
});
test("Retur fără cantitate în fișă: se păstrează, avertizează, se folosește când apare cantitatea (din fișă sau „dus”)", async () => {
  const { q, ctx, er, K } = await cuFisa(); await q.evaluate(() => window.__go("ev:e1:retur")); await q.waitForSelector("#evRetCount");
  await scrie(q, rind(q, "Rom 1 L").locator(".ev-rin"), "0,5"); await scrie(q, rind(q, "Mentă").locator(".ev-rin"), "1");
  assert.ok(!(await consum(q)).some(c => /Rom|Ment/.test(c[0])), "fără cantitate dusă nu inventăm consum");
  await scrie(q, rind(q, "Gin").locator(".ev-rin"), "1"); assert.match(await q.innerText("#evView .cx-warn"), /Rom 1 L \(întors 0,5\)/);
  assert.equal(await rind(q, "Gin").locator('[data-f="luat"]').count(), 0, "cu cantitate în fișă, „dus” e doar text"); assert.match(await rind(q, "Gin").innerText(), /dus\s*3/);
  await scrie(q, rind(q, "Mentă").locator('[data-f="luat"]'), "3"); await poza(q, "retur-dus");
  const [d, t] = [await rind(q, "Mentă").locator('[data-f="luat"]').boundingBox(), await rind(q, "Mentă").locator(".ev-rin").boundingBox()]; assert.ok(d.y + d.height <= t.y && d.x > t.x + t.width, "„dus” stă sus, departe de retur");
  await q.addStyleTag({ content: "#evView .rt-q button{font-family:Verdana,'DejaVu Sans',sans-serif!important}" });   // și cu un font mai lat, cum au unele telefoane
  await q.setViewportSize({ width: 360, height: 800 }); assert.equal(await q.$$eval("#evView .rt-r", L => L.filter(r => { const R = r.getBoundingClientRect(), c = [...r.querySelectorAll("input,button,.cons,.rt-dus")].map(x => x.getBoundingClientRect()); return c.some(b => b.right > R.right - 8) || r.querySelector(".rt-q button").getBoundingClientRect().right > r.querySelector(".cons").getBoundingClientRect().left; }).length), 0, "rândul încape pe un telefon îngust"); await poza(q, "retur-360"); await q.setViewportSize({ width: 390, height: 844 });
  await scrie(q, rind(q, "Pensetă").locator('[data-f="luat"]'), "2"); assert.ok(!(await consum(q)).some(c => /Pens/.test(c[0])), "echipamentul scris la „dus” nu ajunge în Excelul clientului");
  assert.deepEqual((await consum(q)).find(c => /Ment/.test(c[0])), ["Mentă", 3, 1, 2]);
  await q.evaluate(() => window.__go("ev:e1:fisa")); await q.click("[data-enedit]"); await q.fill('[data-eq="ROM 1L"]', "2"); await q.click('[data-enact="save"]');
  await q.waitForFunction(k => JSON.parse(window.__STORE.get(k).json).aoa.some(r => r[0] === "ROM 1L" && r[1] === 2), K); await q.waitForTimeout(300);
  assert.deepEqual((await consum(q)).find(c => /Rom/.test(c[0])), ["Rom 1 L", 2, 0.5, 1.5]);
  await q.evaluate(() => window.__go("ev:e1:retur")); await scrie(q, rind(q, "Rom 1 L").locator(".ev-rin"), ""); assert.equal((await consum(q)).find(c => /Rom/.test(c[0]))[2], null, "returul se poate șterge");
  assert.deepEqual(er, []); await ctx.close();
});
test("Retur notat în varianta de dimineață (luat / întors împreună) se citește în continuare și se poate schimba", async () => {
  const { q, ctx, er } = await cuFisa(); await q.evaluate(() => window.__go("ev:e1:retur")); await q.waitForSelector("#evRetCount");
  await scrie(q, rind(q, "Gin").locator(".ev-rin"), "1");
  await q.evaluate(() => { const k = [...window.__STORE.keys()].find(k => /retur\/.*\/events\/e1$/.test(k)), it = window.__cp.parseAOA(window.__cp.evd().aoa, "x.xlsx").items.find(i => i.excelLabel === "ROM 1L").key; return firebase.firestore().doc(k).set({ extra: { [it]: { luat: 4, retur: 1 } } }, { merge: true }); }); await q.waitForTimeout(400);
  assert.deepEqual((await consum(q)).find(c => /Rom/.test(c[0])), ["Rom 1 L", 4, 1, 3]);
  await scrie(q, rind(q, "Rom 1 L").locator(".ev-rin"), "2"); assert.deepEqual((await consum(q)).find(c => /Rom/.test(c[0])), ["Rom 1 L", 4, 2, 2]);
  assert.deepEqual(er, []); await ctx.close();
});

test("Încărcare: la marfa fără cantitate se scrie cât s-a luat; se bifează singură și apare la „dus” la Retur", async () => {
  const { q, ctx, er } = await cuFisa(); await deschide(q); const rd = n => q.locator("#evView .ev-item", { hasText: n });
  for (const n of ["Rom 1 L", "Mentă"]) assert.equal(await rd(n).locator(".ev-xin").count(), 1, n);
  for (const n of ["Gin", "Lingurițe", "Bar"]) assert.equal(await rd(n).locator(".ev-xin").count(), 0, n);
  // bifat fără cantitate: rămâne pe ecran și e semnalat la verificare
  await rd("Mentă").locator("label").first().click(); await q.waitForTimeout(250); assert.match(await rd("Mentă").innerText(), /scrie și câte ai luat/);
  await q.click('[data-inc="fin"]'); assert.match(await q.innerText(".inc-fc"), /Mentă/); await poza(q, "inc-luat");
  await scrie(q, rd("Rom 1 L").locator(".ev-xin"), "4"); await q.evaluate(() => document.activeElement.blur()); await q.waitForTimeout(300);
  assert.equal(await rd("Rom 1 L").count(), 0, "cu cantitate scrisă e bifat, deci iese din lista rămasă");
  await q.click('[data-inc="f"]'); assert.equal(await rd("Rom 1 L").locator("input[type=checkbox]").isChecked(), true); assert.equal(await rd("Rom 1 L").locator(".ev-xin").inputValue(), "4"); await q.click('[data-inc="f"]');
  await q.evaluate(() => window.__go("ev:e1:retur")); await q.waitForSelector("#evRetCount");
  assert.equal(await rind(q, "Rom 1 L").locator('[data-f="luat"]').inputValue(), "4"); assert.match(await q.innerText("#evRetCount"), /0 din 2/);
  await scrie(q, rind(q, "Gin").locator(".ev-rin"), "1"); await q.evaluate(() => document.activeElement.blur()); await q.waitForTimeout(300);
  assert.match(await q.innerText("#evView .cx-warn"), /Fără retur la 1 articol: Rom 1 L/, "fără retur nu trece neobservat");
  await scrie(q, rind(q, "Rom 1 L").locator(".ev-rin"), "1,5"); assert.deepEqual((await consum(q)).find(c => /Rom/.test(c[0])), ["Rom 1 L", 4, 1.5, 2.5]);
  assert.deepEqual(er, []); await ctx.close();
});

test("Total marfă: doar marfa, fără echipament bar și fără scule", async () => {
  const { q, ctx, er } = await cuFisa(); await q.evaluate(() => window.__go("marfa")); await q.waitForSelector("#evView .ev-trow2");
  const t = await q.innerText("#evView"); assert.match(t, /Gin/); assert.match(t, /Mentă/); assert.doesNotMatch(t, /Echipament bar|Scule și consumabile|Lingurițe|Pensetă/i);
  await poza(q, "total"); assert.deepEqual(er, []); await ctx.close();
});
