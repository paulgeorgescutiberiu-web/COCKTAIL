/* „+ Adaugă pas” în dosarul evenimentului și pasul trimis ca task în Google Calendar (Google simulat).   Rulare: npm test */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { seed } = require("./date-test.js");
const ROOT = path.join(__dirname, ".."), ORIGIN = "https://app.test/", FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
const GIS = `window.google={accounts:{oauth2:{initTokenClient:c=>({requestAccessToken:o=>{(window.__CERUT=window.__CERUT||[]).push({scope:c.scope,...o});setTimeout(()=>c.callback({access_token:"tok",expires_in:3600}),20)}})}}};`;
let browser;
async function open(S, api) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block" });
  await ctx.addInitScript(s => { window.__SEED = s; try { localStorage.setItem("cp-name", "Test"); } catch (e) {} }, { docs: S.docs, user: S.user });
  const cereri = [];
  await ctx.route("**/*", async r => { const q = r.request(), u = q.url();
    if (u.startsWith(ORIGIN)) { const f = path.join(ROOT, decodeURIComponent(new URL(u).pathname.slice(1)) || "index.html");
      return fs.existsSync(f) ? r.fulfill({ contentType: /html$/.test(f) ? "text/html; charset=utf-8" : "application/octet-stream", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); }
    if (/firebase-app-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebase-[a-z-]+-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: "" });
    if (/accounts\.google\.com\/gsi/.test(u)) return r.fulfill({ contentType: "text/javascript", body: GIS });
    if (/tasks\.googleapis\.com/.test(u)) { const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
      if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
      const x = { m: q.method(), id: u.split("/tasks").pop().slice(1), b: q.postData() ? JSON.parse(q.postData()) : null }; cereri.push(x);
      const a = api(x, cereri); return r.fulfill({ status: a.status || 200, headers: cors, contentType: "application/json", body: a.status === 204 ? "" : JSON.stringify(a.body || {}) }); }
    if (/fonts\./.test(u)) return r.fulfill({ contentType: "text/css", body: "" });
    return r.abort(); });
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(ORIGIN + "index.html#k=" + S.TEAM);
  await p.waitForFunction(() => window.CPFS && window.__ev && window.__cer, null, { timeout: 15000 });
  await p.waitForTimeout(600);
  await p.evaluate(() => window.__go("ev:e1:pasi"));
  await p.$$eval("#evPasi details", L => L.forEach(d => { d.open = true; }));
  return { p, ctx, errors, cereri, sapt: () => p.evaluate(k => JSON.parse(JSON.stringify(window.__STORE.get(k) || {})), `${S.B}/privat/sapt-${S.ds}`) };
}
const pana = async (f, ce) => { for (let i = 0; i < 60; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 50)); } assert.fail("nu s-a întâmplat: " + ce); };
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });

test("pas adăugat la Ziua evenimentului, fără Google: rămâne la etapa lui, se numără, se bifează și se șterge", async () => {
  const S = seed(), { p, ctx, errors, cereri, sapt } = await open(S, () => ({}));
  assert.equal(await p.$$eval("#evPasi [data-ad]", L => L.length), 5, "butonul e la toate etapele");
  await p.click('#evPasi [data-det="4"] [data-ad]');
  await p.fill("[data-adt]", "De luat gheața <14:00>"); await p.press("[data-adt]", "Enter");
  const R = '#evPasi [data-det="4"] .sp-row:has([data-sk^="t:"])';
  assert.match(await p.innerText(R), /De luat gheața <14:00>/);
  assert.match(await p.innerText('#evPasi [data-det="4"] .do-b'), /0 din 2/);
  assert.equal(await p.$eval("[data-adt]", e => e.value + (document.activeElement === e)), "true", "gata pentru încă un pas");
  await p.click(R + " [data-sk]"); await pana(async () => Object.entries((await sapt()).checks || {}).some(([k, v]) => /^t:/.test(k) && v), "bifa salvată");
  assert.equal((await sapt()).todo[0].et, 4);
  await p.click(R + " [data-sdt]"); await pana(async () => (await sapt()).todo.length === 0, "șters");
  assert.equal(cereri.length, 0); assert.equal(await p.evaluate(() => (window.__CERUT || []).length), 0, "Google nu e cerut fără task");
  assert.deepEqual(errors, []); await ctx.close();
});

test("pas cu task: ajunge în Google în ziua evenimentului; bifa și ștergerea se duc și acolo", async () => {
  const S = seed(), { p, ctx, errors, cereri, sapt } = await open(S, x => x.m === "POST" ? { body: { id: "G1" } } : x.m === "DELETE" ? { status: 204 } : {});
  await p.click('#evPasi [data-det="4"] [data-ad]'); await p.fill("[data-adt]", "De luat gheața"); await p.check("[data-adg]");
  assert.equal(await p.inputValue("[data-adt]"), "De luat gheața", "textul rămâne după bifă");
  const ziua = await p.inputValue("[data-add]");
  if (process.env.POZA_PASI) await p.locator('#evPasi [data-det="4"]').screenshot({ path: process.env.POZA_PASI + "-form.png" });
  await p.click("[data-adf] .primary");
  await pana(async () => ((await sapt()).todo || []).some(x => x.g && x.g.id === "G1"), "taskul salvat");
  assert.equal(cereri.length, 1); assert.match(cereri[0].b.title, /^De luat gheața · Nunta Ana/i); assert.equal(cereri[0].b.due, ziua + "T00:00:00.000Z");
  const cerut = await p.evaluate(() => window.__CERUT); assert.equal(cerut.length, 1); assert.match(cerut[0].scope, /auth\/tasks$/); assert.equal(cerut[0].login_hint, "cocktailphilosophy@gmail.com");
  const R = '#evPasi [data-det="4"] .sp-row:has([data-sk^="t:"])'; assert.match(await p.innerText(R), /în Google Calendar, /);
  if (process.env.POZA_PASI) await p.locator('#evPasi [data-det="4"]').screenshot({ path: process.env.POZA_PASI + "-gata.png" });
  await p.click(R + " [data-sk]"); await pana(() => cereri.some(x => x.m === "PATCH" && x.id === "G1" && x.b.status === "completed"), "bifat în Google");
  await pana(async () => (await sapt()).todo[0].g.s === true, "starea salvată");
  await p.click(R + " [data-sk]"); await pana(() => cereri.some(x => x.m === "PATCH" && x.b.status === "needsAction"), "debifat în Google");
  await pana(async () => (await sapt()).todo[0].g.s === false, "starea salvată");
  await p.click(R + " [data-sdt]"); await pana(() => cereri.some(x => x.m === "DELETE" && x.id === "G1"), "șters din Google");
  await pana(async () => { const s = await sapt(); return !s.todo.length && !s.gdel.length; }, "nimic rămas la rând");
  assert.equal(cereri.filter(x => x.m === "POST").length, 1);
  assert.deepEqual(errors, []); await ctx.close();
});

test("Google Tasks oprit: pasul rămâne în aplicație, spune de ce și se poate trimite din nou", async () => {
  let oprit = true;
  const S = seed(), { p, ctx, errors, cereri, sapt } = await open(S, () => oprit ? { status: 403, body: { error: { message: "Google Tasks API has not been used in project 1 before or it is disabled." } } } : { body: { id: "G2" } });
  await p.click('#evPasi [data-det="3"] [data-ad]'); await p.fill("[data-adt]", "Sunat la locație"); await p.check("[data-adg]"); await p.click("[data-adf] .primary");
  const R = '#evPasi [data-det="3"] .sp-row:has([data-sk^="t:"])';
  await p.waitForSelector(R + ' a[href*="tasks.googleapis.com"]');
  assert.match(await p.innerText(R), /Nu a ajuns în Google Calendar/);
  if (process.env.POZA_PASI) await p.locator(R).screenshot({ path: process.env.POZA_PASI + "-oprit.png" });
  await pana(async () => ((await sapt()).todo || []).length === 1, "pasul salvat în aplicație");
  oprit = false; await p.click(R + " button[data-gt]");
  await pana(async () => (((await sapt()).todo || [{}])[0].g || {}).id === "G2", "trimis a doua oară");
  assert.equal(await p.$eval(R + " [data-sk]", e => e.checked), false, "butonul nu bifează pasul");
  assert.equal(cereri.length, 2); assert.deepEqual(errors, []); await ctx.close();
});
