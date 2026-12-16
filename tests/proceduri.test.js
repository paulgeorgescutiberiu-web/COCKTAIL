/* Procedurile barmanului: se citesc și se confirmă după codul săptămânii, apoi se bifează în ziua evenimentului; Paul vede cine și ce. */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { seed, B } = require("./date-test.js");
const ROOT = path.join(__dirname, ".."), ORIGIN = "https://app.test/";
const FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
const SHOTS = process.env.CP_SHOTS;
const viitor = () => new Date(Date.now() + 3 * 864e5).toISOString();
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });

async function open({ name, uid, admin, extra = {}, ora }) {
  const now = new Date(); if (ora != null) now.setHours(ora, 0, 0, 0);
  const S = seed(now), errors = [];
  const ctx = await browser.newContext({ viewport: { width: 412, height: 860 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block" });
  const user = admin ? {} : { uid, email: null, emailVerified: false, isAnonymous: true, displayName: null };
  await ctx.addInitScript(s => { window.__SEED = s; try { localStorage.setItem("cp-name", s.name); } catch (e) {} },
    { docs: { ...S.docs, [`${B}/coduri/ABC234`]: { pana: viitor(), at: "1" }, ...(admin ? {} : { [`${B}/acces/${uid}`]: { cod: "ABC234", nume: name } }), ...extra }, user, name });
  await ctx.route("**/*", async route => {
    const url = route.request().url();
    if (url.startsWith(ORIGIN)) {
      const f = path.join(ROOT, decodeURIComponent(new URL(url).pathname.slice(1)) || "index.html");
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: "" });
      return route.fulfill({ status: 200, contentType: /\.html$/.test(f) ? "text/html; charset=utf-8" : "application/octet-stream", body: fs.readFileSync(f) });
    }
    if (/firebase-app-compat\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebase-[a-z-]+-compat\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: "" });
    if (/xlsx(\.full)?\.min\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: "window.XLSX={utils:{},read(){return{SheetNames:[],Sheets:{}}},writeFile(){}};" });
    if (/fonts\.googleapis\.com/.test(url)) return route.fulfill({ contentType: "text/css", body: "" });
    return route.abort();
  });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(e.message));
  if (ora != null) await page.clock.setFixedTime(now);
  await page.goto(ORIGIN + "index.html#k=" + S.TEAM);
  await page.waitForFunction(() => window.CPFS && document.querySelector(".grpnav"), null, { timeout: 15000 });
  return { page, ctx, S, errors };
}
const proc = (page, uid) => page.evaluate(k => (window.__STORE.get(k) || {}).proc || null, `${B}/oameni/${uid}`);
const poza = async (page, n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, n + ".png") }); } };

test("barmanul cu cod citește procedurile, confirmă, apoi bifează ce a făcut", async () => {
  const { page, ctx, S, errors } = await open({ name: "Andrei", uid: "uid-andrei", ora: 18 });
  await page.waitForSelector("#procBox");
  assert.match(await page.textContent("#procBox"), /Igiena[\s\S]*unghii/i);
  await poza(page, "proceduri-1");
  await page.keyboard.press("Escape");
  assert.ok(await page.$("#procBox"), "nu se poate sări peste proceduri");
  assert.ok(await page.evaluate(() => document.querySelector("main").inert), "aplicația din spate nu se poate apăsa");
  for (let i = 0; i < 4; i++) { assert.equal(await proc(page, "uid-andrei"), null); await page.click('[data-pr="+"]'); }
  await poza(page, "proceduri-5");
  await page.click('[data-pr="-"]'); await page.click('[data-pr="+"]');
  await page.click('[data-pr="+"]');
  const ok = (await proc(page, "uid-andrei")).ok;
  assert.equal(ok.cod, "ABC234"); assert.equal(ok.v, 1);
  // e în echipă azi: lista de început se deschide singură
  await page.waitForSelector('[data-prb="incarcare"]');
  assert.equal(await page.$$eval("[data-prb]", b => b.length), 6);
  await page.click('[data-prb="incarcare"]'); await page.click('[data-prb="montaj"]'); await page.click('[data-prb="montaj"]');
  await poza(page, "proceduri-bife");
  const m = (await proc(page, "uid-andrei")).ev[`${S.ds}|1`].i;
  assert.ok(m.incarcare); assert.equal(m.montaj, "", "debifat");
  await page.click('[data-pr="x"]');
  assert.equal(await page.evaluate(() => document.querySelector("main").inert), false);
  assert.match(await page.textContent("#procBanner"), /Nunta Ana Si Dan[\s\S]*Înainte · 1\/6[\s\S]*După · 0\/6/i);
  await poza(page, "proceduri-card");
  await page.click('[data-prz="s"]');
  for (const id of ["retur", "obs", "curat", "strans", "gunoi", "verificat"]) await page.click(`[data-prb="${id}"]`);
  assert.match(await page.textContent(".pr-ok"), /toate sunt făcute/);
  await page.click('[data-pr="x"]');
  assert.match(await page.textContent("#procBanner"), /✓ După · 6\/6/);
  assert.equal((await proc(page, "uid-andrei")).ok.cod, "ABC234", "bifele nu șterg confirmarea");
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("cine a confirmat deja codul ăsta nu mai e întrebat; la cod nou, da", async () => {
  const pr = cod => ({ [`${B}/oameni/uid-ana`]: { name: "Ana", proc: { ok: { cod, v: 1, at: "x" } } } });
  let o = await open({ name: "Ana", uid: "uid-ana", extra: pr("ABC234") });
  await o.page.waitForTimeout(600);
  assert.equal(await o.page.$("#procBox"), null);
  // numele ei nu e în nicio echipă: vede totuși toate evenimentele zilei și poate începe
  assert.equal(await o.page.$$eval("#procBanner .pr-card", c => c.length), 2);
  assert.match(await o.page.textContent("#procBanner"), /evenimentul la care lucrezi/);
  await o.page.click('#procBanner [data-prz="i"] >> nth=1'); await o.page.click('[data-prb="incarcare"]'); await o.page.click('[data-pr="x"]');
  assert.equal(Object.keys((await proc(o.page, "uid-ana")).ev).length, 1);
  await poza(o.page, "proceduri-doua");
  await o.ctx.close();
  o = await open({ name: "Ana", uid: "uid-ana", extra: pr("VECHI2") });
  await o.page.waitForSelector("#procBox");
  assert.deepEqual(o.errors, []);
  await o.ctx.close();
});

test("un singur eveniment azi: lista se deschide și pentru un nume care nu e în fișă", async () => {
  const S = seed(), ev = JSON.parse(S.docs[`${B}/config/evenimente`].json); ev.aoa = ev.aoa.map(r => r.slice(0, 2));
  const { page, ctx, errors } = await open({ name: "Andreiutz 🍸", uid: "uid-x", extra: { [`${B}/config/evenimente`]: { json: JSON.stringify(ev) }, [`${B}/oameni/uid-x`]: { name: "x", proc: { ok: { cod: "ABC234", v: 1 } } } } });
  await page.waitForSelector('[data-prb="incarcare"]');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("după miezul nopții bifele de la evenimentul de ieri rămân, până la prânz", async () => {
  const ieri = new Date(); ieri.setDate(ieri.getDate() - 1);
  const S = seed(ieri), ok = { [`${B}/oameni/uid-andrei`]: { name: "Andrei", proc: { ok: { cod: "ABC234", v: 1 } } }, [`${B}/config/evenimente`]: S.docs[`${B}/config/evenimente`] };
  for (const [ora, are] of [[3, true], [13, false]]) {
    const { page, ctx } = await open({ name: "Andrei", uid: "uid-andrei", ora, extra: ok });
    await page.waitForTimeout(700);
    assert.equal(!!(await page.$("[data-prz]")), are, `ora ${ora}`);
    await ctx.close();
  }
});

test("Paul vede cine a confirmat și ce a bifat fiecare", async () => {
  const ds = seed().ds;
  const { page, ctx, errors } = await open({ name: "Paul", admin: true, extra: {
    [`${B}/oameni/uid-andrei`]: { name: "Andrei", proc: { ok: { cod: "ABC234", v: 1 }, ev: { [`${ds}|1`]: { i: { incarcare: "x", montaj: "x", fructe: "x", statie: "x", meniu: "x", gata: "x" }, s: { retur: "x", obs: "" } } } } } } });
  assert.equal(await page.$("#procBox"), null, "Paul nu primește fereastra");
  await page.evaluate(() => window.__go("echipa"));
  await page.waitForFunction(() => /Au citit/.test((document.getElementById("procAdm") || {}).textContent || ""));
  const t = await page.textContent("#procAdm");
  assert.match(t, /Au citit și confirmat: Andrei/);
  assert.match(t, /Andrei✓ Înainte 6\/6După 1\/6/);
  assert.match(t, /Nunta Ana Si Dan✓ Înainte 6\/6După 1\/6/i);
  assert.match(t, /Botez IonescuÎnainte 0\/6După 0\/6Nu a bifat nimeni/i);
  if (SHOTS) await (await page.$("#procAdm")).scrollIntoViewIfNeeded();
  await poza(page, "proceduri-paul");
  await page.click("#procAdm [data-prv]");
  for (let i = 0; i < 5; i++) await page.click('[data-pr="+"]');
  assert.equal(await page.$("#procBox"), null);
  assert.equal(await proc(page, "uid-paul"), null, "răsfoirea nu salvează nimic");
  assert.deepEqual(errors, []);
  await ctx.close();
});
