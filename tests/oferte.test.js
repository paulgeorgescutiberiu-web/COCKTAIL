/* Oferte și meniu: meniul e doar pliantul, oferta barmani + consumație o văd și barmanii.   Rulare: npm test */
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
const BARMAN = { uid: "uid-ana", email: null, emailVerified: false, isAnonymous: true, displayName: null };
async function carduri(p) {
  await p.evaluate(() => document.querySelector('nav.tabs button[data-view="oferte"]').click());
  await p.waitForSelector("#v-oferte .of-card");
  return p.$$eval("#v-oferte .of-card", L => L.map(c => ({ t: c.querySelector("b").textContent, u: c.querySelector(".ct-b a").href, d: c.querySelector("p").textContent })));
}
function verifica(L) {
  assert.ok(!L.some(c => /cocktailphilosophy\.ro\/meniu/.test(c.u)), "meniul nu mai trimite la site");
  assert.equal(L.filter(c => /Meniu/.test(c.t)).length, 1); assert.match(L.find(c => /Meniu/.test(c.t)).u, /\.pdf/);
  const b = L.filter(c => /barmani \+ consumație \(completă\)/.test(c.t)); assert.equal(b.length, 1); assert.match(b[0].d, /1 barman 350 €.*separat/);
}
const VECHE = [{ id: "meniu", titlu: "Meniu 2026", fisier: "https://cocktailphilosophy.ro/meniu/", toti: true }, { id: "allinc", titlu: "Ofertă All you can drink", fisier: "https://cocktailphilosophy.ro/oferte/#all-inclusive", toti: false },
  { id: "barmani", titlu: "Ofertă Pachet barmani", fisier: "https://cocktailphilosophy.ro/oferte/#pachet-barmani", toti: false }, { id: "d1", titlu: "Ofertă Symphony", fisier: "https://x.test/s.pdf", toti: false }];

for (const [nume, lista] of [["implicită", null], ["salvată mai demult", { docs: VECHE }]])
  test(`oferte, lista ${nume}: meniul doar pliant, cele 4 oferte PDF (complete + scurte) la administrator și la barmani`, async () => {
    for (const user of [null, BARMAN]) {
      const S = seed(); if (user) { S.user = user; S.docs[`${S.B}/coduri/ABC234`] = { pana: new Date(Date.now() + 3 * 864e5).toISOString() }; S.docs[`${S.B}/acces/uid-ana`] = { cod: "ABC234", nume: "Ana" }; S.docs[`${S.B}/oameni/uid-ana`] = { name: "Ana", proc: { ok: { cod: "ABC234", v: 1 } } }; }
      if (lista) S.docs[`${S.B}/config/oferte`] = lista;
      const { p, ctx, errors } = await open(S), L = await carduri(p); verifica(L);
      for (const t of ["All you can drink (completă)", "All you can drink (scurtă, 2 pagini)", "barmani + consumație (completă)", "barmani + consumație (scurtă, 2 pagini)"]) {
        const c = L.find(x => x.t.endsWith(t)); assert.ok(c, "lipsește oferta " + t); assert.match(c.u, /\/oferte\/cp-.*\.pdf$/);
      }
      assert.equal(L.some(c => /Symphony/.test(c.t)), !user && !!lista, "documentele „doar eu” nu ajung la barmani");
      if (process.env.CP_SHOTS) await p.screenshot({ path: path.join(process.env.CP_SHOTS, `oferte-${user ? "barman" : "paul"}.png`), fullPage: true });
      assert.deepEqual(errors, []); await ctx.close();
    }
  });

test("ce schimbă Paul după aceea în listă nu se mai suprascrie", async () => {
  const S = seed(); S.docs[`${S.B}/config/oferte`] = { v: 3, removed: ["calc"], docs: [{ ...VECHE[2], titlu: "Titlul meu", toti: false }] };
  const { p, ctx } = await open(S), L = await carduri(p); assert.ok(L.some(c => c.t === "Titlul meu")); await ctx.close();
});

test("„Ambele variante + meniu”: primele în listă, pleacă un singur PDF cu nume frumos și mesajul standard (copiat și în clipboard)", async () => {
  for (const lista of [null, { v: 3, removed: [], docs: VECHE }]) {
    const S = seed(); if (lista) S.docs[`${S.B}/config/oferte`] = lista;
    const { p, ctx, errors } = await open(S);
    await p.evaluate(() => {
      window.__SHARED = []; window.__CLIP = null;
      navigator.canShare = () => true;
      navigator.share = async o => { window.__SHARED.push({ n: o.files && o.files[0] && o.files[0].name, t: o.text }); };
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { window.__CLIP = t; } }, configurable: true });
    });
    const L = await carduri(p);
    assert.match(L[0].t, /^Ambele variante \+ meniu \(completă\)/); assert.match(L[0].u, /oferte\/cp-ambele-variante-complet\.pdf$/);
    assert.match(L[1].t, /^Ambele variante \+ meniu \(scurtă/);
    await p.click("#v-oferte [data-share='0']");
    await p.waitForFunction(() => window.__SHARED.length === 1);
    const s = await p.evaluate(() => ({ sh: window.__SHARED[0], clip: window.__CLIP }));
    assert.equal(s.sh.n, "Oferta Cocktail Philosophy.pdf");
    assert.match(s.sh.t, /^Bună ziua! Vă mulțumim pentru interes/); assert.match(s.sh.t, /cele două variante de colaborare și meniul/);
    assert.equal(s.clip, s.sh.t); assert.match(s.sh.t, /cocktailphilosophy\.ro\/oferte\//);
    assert.deepEqual(errors, []); await ctx.close();
  }
});
