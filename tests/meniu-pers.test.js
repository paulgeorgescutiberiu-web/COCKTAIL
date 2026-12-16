/* Meniul personalizat: cererea gata scrisă pentru Claude și meniul gata pus înapoi în fișă. Rulare: npm test */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { seed } = require("./date-test.js");
const ROOT = path.join(__dirname, ".."), ORIGIN = "https://app.test/", FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
const PDFJS = process.env.PDFJS || "";   // folderul pdfjs-dist/build, pentru proba cu un PDF adevărat pe calculator
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });
async function open(S, ua, init) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block", ...(ua ? { userAgent: ua } : {}), permissions: ["clipboard-read", "clipboard-write"] });
  await ctx.addInitScript(s => { window.__SEED = s; window.__OPEN = []; window.open = u => { window.__OPEN.push(u); return null; }; try { localStorage.setItem("cp-name", "Test"); } catch (e) {} }, { docs: S.docs, user: S.user });
  if (init) await ctx.addInitScript(init);
  await ctx.route("**/*", r => { const u = r.request().url();
    if (u.startsWith(ORIGIN)) { const f = path.join(ROOT, decodeURIComponent(new URL(u).pathname.slice(1)) || "index.html");
      return fs.existsSync(f) ? r.fulfill({ contentType: /html$/.test(f) ? "text/html; charset=utf-8" : "application/octet-stream", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); }
    if (/firebase-app-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebase-[a-z-]+-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: "" });
    if (PDFJS && /pdfjs-dist/.test(u)) return r.fulfill({ contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(path.join(PDFJS, path.basename(u))) });
    if (/fonts\./.test(u)) return r.fulfill({ contentType: "text/css", body: "" });
    return r.abort(); });
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(ORIGIN + "index.html#k=" + S.TEAM);
  await p.waitForFunction(() => window.CPFS && window.__ev && window.__cer && window.__qr && window.__gd, null, { timeout: 15000 });
  await p.waitForTimeout(500);
  return { p, ctx, errors };
}
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAFCAYAAAB8ZH1oAAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC", "base64");
const meniu = (p, S) => p.evaluate(k => window.__STORE.get(k) || null, `${S.B}/config/meniu-nunta-ana-si-dan-` + S.zi);
function cuZi() { const S = seed(); const d = new Date(); S.zi = String(d.getDate()).padStart(2, "0") + String(d.getMonth() + 1).padStart(2, "0"); return S; }

test("butonul deschide Claude cu toată cererea scrisă, fără telefon, preț sau discuțiile cu clientul", async () => {
  const S = cuZi(); Object.assign(S.docs[`${S.B}/contracte/c1`], { pret: "14,4", notes: [{ d: "2026-12-01", t: "SECRET discuție" }], portalResp: { obs: "Vrem și un Münich Mule" } });
  const { p, ctx, errors } = await open(S);
  await p.evaluate(() => window.__go("ev:e1:fisa"));
  await p.fill("[data-mptxt]", "Tema mării, albastru și auriu & perle");
  await p.click('[data-mpb="web"]');
  const u = new URL(await p.evaluate(() => window.__OPEN[0])), q = u.searchParams.get("q");
  assert.equal(u.origin + u.pathname, "https://claude.ai/new");
  for (const x of [/NUNTA ANA SI DAN/i, /Tema mării, albastru și auriu & perle/, /Münich Mule/, /- Negroni: gin, Campari, vermut/, /Zero-proof signature:\n- Villalobos/, /210 × 148 mm/, new RegExp("bar/\\?e=nunta-ana-si-dan-" + S.zi), /3 mm/]) assert.match(q, x);
  assert.equal((q.match(/^- .+: /gm) || []).length >= 18, true);
  assert.doesNotMatch(q, /0722111222|14,4|SECRET/);
  assert.ok(q.length < 12001);
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), q, "cererea e și copiată");
  assert.equal(await p.$eval("[data-mptxt]", e => e.value), "Tema mării, albastru și auriu & perle");
  assert.deepEqual(errors, []); await ctx.close();
});

test("meniul gata se pune în fișă, originalul în Drive, se mărește și se poate scoate", async () => {
  const S = cuZi(), { p, ctx, errors } = await open(S);
  await p.evaluate(() => { window.__UP = []; window.__gd.upload = async (f, an) => { window.__UP.push([f.name, an]); return { link: "https://drive.google.com/file/d/X/view" }; }; window.__go("ev:e1:fisa"); });
  await p.setInputFiles("[data-mpfis]", [{ name: "meniu-1.png", mimeType: "image/png", buffer: PNG }, { name: "meniu-2.png", mimeType: "image/png", buffer: PNG }]);
  await p.waitForSelector('.mp a[href^="https://drive.google.com"]');
  assert.equal(await p.$$eval(".mp-pg img", L => L.length), 2);
  assert.deepEqual(await p.evaluate(() => window.__UP), [["meniu-1.png", new Date().getFullYear()]]);
  assert.equal((await meniu(p, S)).pag.length, 2);
  await p.click('[data-mpz="0"]'); await p.waitForSelector(".mp-mare img"); await p.click(".mp-mare .btn"); assert.equal(await p.$(".mp-mare"), null);
  await p.click('[data-mpb="sterge"]'); assert.ok(await meniu(p, S), "prima apăsare doar întreabă");
  await p.click('[data-mpb="sterge"]'); await p.waitForFunction(() => !document.querySelector(".mp-pg"));
  assert.equal(await meniu(p, S), null);
  assert.deepEqual(errors, []); await ctx.close();
});

test("fără Drive, meniul rămâne în fișă și originalul se poate trimite din nou; fișier stricat: mesaj clar", async () => {
  const S = cuZi(), { p, ctx, errors } = await open(S);
  await p.evaluate(() => { window.__gd.upload = async () => { throw { msg: "Google nu e conectat." }; }; window.__go("ev:e1:fisa"); });
  await p.setInputFiles("[data-mpfis]", { name: "rau.png", mimeType: "image/png", buffer: Buffer.from("nu e poză") });
  await p.waitForFunction(() => /Nu am putut deschide fișierul/.test(document.querySelector(".mp").innerText));
  await p.setInputFiles("[data-mpfis]", { name: "meniu.png", mimeType: "image/png", buffer: PNG });
  await p.waitForSelector('[data-mpb="drive"]');
  assert.equal(await p.$$eval(".mp-pg img", L => L.length), 1);
  await p.evaluate(() => { window.__gd.upload = async () => ({ link: "https://drive.google.com/file/d/Y/view" }); });
  await p.click('[data-mpb="drive"]'); await p.waitForSelector('.mp a[href$="/Y/view"]');
  if (PDFJS) { await p.setInputFiles("[data-mpfis]", path.join(ROOT, "site-nou/meniu-cocktail-philosophy-2026.pdf"));
    await p.waitForFunction(() => document.querySelectorAll(".mp-pg img").length === 2, null, { timeout: 60000 });
    const d = await meniu(p, S); assert.ok(JSON.stringify(d).length < 1e6); console.log("PDF real:", d.pag.map(x => x.length));
    await p.waitForTimeout(3500); await p.locator(".mp").screenshot({ path: "/tmp/mp.png" }); }
  assert.deepEqual(errors, []); await ctx.close();
});

test("barmanul vede meniul, fără butoanele lui Paul", async () => {
  const S = cuZi(); S.user = { uid: "uid-b", email: null, isAnonymous: true };
  S.docs[`${S.B}/acces/uid-b`] = { cod: "1234" }; S.docs[`${S.B}/oameni/uid-b`] = { name: "Ana", proc: { ok: { cod: "1234", v: 1 } } }; S.docs[`${S.B}/coduri/1234`] = { pana: new Date(Date.now() + 864e5).toISOString() };
  S.docs[`${S.B}/config/meniu-nunta-ana-si-dan-${S.zi}`] = { pag: ["data:image/jpeg;base64,/9j/4AAQ", "javascript:alert(1)"], link: "https://drive.google.com/file/d/X/view" };
  const { p, ctx, errors } = await open(S);
  await p.click('.ev-trow[data-r="e1"]');
  await p.waitForSelector(".mp-pg img", { state: "attached" });
  assert.equal(await p.$$eval(".mp-pg img", L => L.length), 1, "doar imagini adevărate");
  assert.equal(await p.$("[data-mpb], [data-mptxt], [data-mpfis], .mp a"), null);
  assert.deepEqual(errors, []); await ctx.close();
});

const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const ANDROID = "Mozilla/5.0 (Linux; Android 16; SM-S948B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const doua = [{ name: "invitatie-1.png", mimeType: "image/png", buffer: PNG }, { name: "invitatie-2.png", mimeType: "image/png", buffer: PNG }];

test("calculator: invitația e copiată ca poză, Claude se deschide cu cererea, iar în fișă nu se salvează nimic", async () => {
  const S = cuZi(), { p, ctx, errors } = await open(S, MAC);
  await p.evaluate(() => window.__go("ev:e1:fisa"));
  await p.fill("[data-mptxt]", "cu auriu");
  await p.setInputFiles("[data-mptema]", doua);
  await p.waitForSelector(".mp-tema img");
  assert.equal(await p.$$eval(".mp-tema img", L => L.length), 2);
  assert.equal(await p.$eval("[data-mptxt]", e => e.value), "cu auriu");
  assert.match(await p.innerText(".mp-pas"), /⌘V/);
  if (process.env.POZA) await p.locator(".mp").screenshot({ path: process.env.POZA });
  await p.click('[data-mpb="web"]'); await p.waitForFunction(() => window.__OPEN.length === 1);
  assert.match(new URL(await p.evaluate(() => window.__OPEN[0])).searchParams.get("q"), /NU începe și nu inventa o temă/);
  const d = await p.evaluate(async () => { const [c] = await navigator.clipboard.read(), b = await createImageBitmap(await c.getType("image/png")); return [c.types, b.width, b.height]; });
  assert.deepEqual(d, [["image/png"], 20, 5], "cele două poze, una lângă alta");
  assert.equal(await meniu(p, S), null, "tema nu ajunge la meniul gata");
  await p.click('[data-mpb="faratema"]'); assert.equal(await p.$(".mp-tema"), null);
  assert.deepEqual(errors, []); await ctx.close();
});

test("calculator: dacă poza nu se poate copia, Claude se deschide și fișa spune să o atașezi", async () => {
  const S = cuZi(), { p, ctx, errors } = await open(S, MAC);
  await p.evaluate(() => { navigator.clipboard.write = () => new Promise(() => {}); window.__go("ev:e1:fisa"); });
  await p.setInputFiles("[data-mptema]", doua[0]); await p.waitForSelector(".mp-tema img");
  await p.click('[data-mpb="web"]'); await p.waitForFunction(() => /Poza nu s-a putut copia/.test(document.querySelector(".mp").innerText));
  assert.equal(await p.evaluate(() => window.__OPEN.length), 1);
  assert.deepEqual(errors, []); await ctx.close();
});

test("telefon: poza și cererea pleacă împreună prin „Trimite către”", async () => {
  const S = cuZi(), { p, ctx, errors } = await open(S, ANDROID, () => { navigator.canShare = d => !!(d.files && d.files.length); navigator.share = async d => { window.__SH = [d.files.map(f => f.name), d.text]; }; });
  await p.evaluate(() => window.__go("ev:e1:fisa"));
  assert.equal(await p.$('[data-mpb="trimite"]'), null);
  await p.setInputFiles("[data-mptema]", doua[0]);
  await p.click('[data-mpb="trimite"]'); await p.waitForFunction(() => window.__SH);
  const [f, t] = await p.evaluate(() => window.__SH);
  assert.deepEqual(f, ["invitatie-1.png"]); assert.match(t, /NUNTA ANA SI DAN/i); assert.match(t, /Negroni/);
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), t);
  assert.deepEqual(errors, []); await ctx.close();
});
