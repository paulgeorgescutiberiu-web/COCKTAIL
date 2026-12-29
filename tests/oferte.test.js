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
  /* 22 dec. 2026: meniul pliant în două variante, crem și pe negru, una lângă alta */
  const m = L.map((c, i) => [c, i]).filter(([c]) => /Meniu pliant/.test(c.t)); assert.equal(m.length, 2); assert.equal(m[1][1], m[0][1] + 1);
  assert.match(m[0][0].u, /meniu-cocktail-philosophy-2026\.pdf/); assert.match(m[1][0].u, /cp-meniu-pliant-negru\.pdf/);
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
      const lp = L.filter(c => /Lista de prețuri Pernod Ricard 2027/.test(c.t));
      assert.equal(lp.length, user ? 0 : 1, "lista de prețuri a furnizorului o vede doar Paul");
      if (!user) assert.match(lp[0].u, /\/oferte\/pernod-lista-preturi-2027\.pdf$/);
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

/* Ofertă personalizată: formularul face PDF-ul în telefon (pdf-lib), nu scrie nimic în baza de date */
const LIBS = { "pdf-lib.min.js": "node_modules/pdf-lib/dist/pdf-lib.min.js", "fontkit.umd.min.js": "node_modules/@pdf-lib/fontkit/dist/fontkit.umd.min.js" };
async function pers(S) {
  const o = await open(S);
  await o.ctx.route(/cdn\.jsdelivr\.net/, r => { const k = Object.keys(LIBS).find(k => r.request().url().endsWith(k));
    return k ? r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(ROOT, LIBS[k])) }) : r.abort(); });
  await o.p.evaluate(() => {
    window.__SHARED = []; window.__CLIP = null; navigator.canShare = () => true;
    navigator.share = async x => { const f = x.files[0], b = new Uint8Array(await f.arrayBuffer()); let s = ""; b.forEach(c => s += String.fromCharCode(c)); window.__SHARED.push({ n: f.name, t: x.text, b: btoa(s) }); };
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { window.__CLIP = t; } }, configurable: true });
  });
  await carduri(o.p);
  return o;
}
test("Ofertă personalizată: doar Paul o vede; prețurile urmează calculatorul de pe site", async () => {
  const S = seed(); let o = await pers(S);
  const c = await o.p.evaluate(() => { const P = window.__ofertaPers; return [P.pretAI(25), P.pretAI(120), P.pretAI(500), P.calc({ inv: "120", ce: "ambele", redAI: "10%", redBM: "50", redBMu: "eur" }), P.calc({ inv: "210", ce: "ambele", redAI: "15", redBM: "5" }), P.calc({ inv: "210", ce: "ai", redAI: "15", redAIu: "eur" })]; });
  assert.equal(c[0], 18.4); assert.equal(c[2], 6.4); assert.ok(c[1] < 15.4 && c[1] > 12.4);
  assert.equal(c[3].bm.k, 2); assert.equal(c[3].bm.p, 470); assert.equal(c[3].ai.p, Math.round(c[1] * 0.9 * 10) / 10);
  /* 21 dec. 2026: „15” la 210 invitați dădea 0 €. Acum fără unitate e %, iar 15 € la un preț de 9,7 € e eroare, nu ofertă */
  assert.equal(c[4].ai.r.pct, 15); assert.equal(c[4].ai.p, Math.round(c[4].ai.p0 * 0.85 * 10) / 10); assert.ok(c[4].ai.p > 0); assert.equal(c[4].bm.p, 494);
  assert.match(c[5].ai.r.err, /prea mare/);
  assert.equal(await o.p.$$eval("#v-oferte [data-opers]", L => L.length), 1); await o.ctx.close();
  const B = seed(); B.user = BARMAN; o = await open(B); await carduri(o.p);
  assert.equal(await o.p.$$eval("#v-oferte [data-opers]", L => L.length), 0, "barmanii nu văd butonul"); await o.ctx.close();
});
test("Ofertă personalizată: completez, apăs „Trimite clientului” și pleacă PDF-ul clientului cu mesajul lui", async () => {
  const { PDFDocument } = require("pdf-lib");
  for (const [ce, pag] of [["ambele", 4], ["ai", 3], ["bm", 3]]) {
    const S = seed(), { p, ctx, errors } = await pers(S);
    /* config/cereri și privat/rezumat le scrie aplicația singură, pe cronometru (cereri.js, rezumat.js), nu oferta */
    const inainte = await p.evaluate(() => JSON.stringify([...window.__STORE.entries()].filter(([k]) => !/\/(config\/cereri|privat\/rezumat)$/.test(k))));
    await p.click("#v-oferte [data-opers]"); await p.waitForSelector("#opOv .op-box");
    await p.fill('[data-op="nume"]', "Ana & Mihai Ionescu"); await p.fill('[data-op="data"]', "2027-06-12");
    await p.fill('[data-op="loc"]', "Symphony by the Lake"); await p.fill('[data-op="inv"]', "120");
    await p.check(`input[name="opCe"][value="${ce}"]`);
    if (ce !== "bm") { await p.fill('[data-op="redAI"]', "1"); await p.selectOption('[data-op="redAIu"]', "eur"); }
    if (ce !== "ai") await p.fill('[data-op="redBM"]', "10%");
    await p.fill('[data-op="nota"]', "Includem și un cocktail cu numele vostru.");
    const rez = await p.textContent("#opRez");
    if (ce !== "bm") assert.match(rez, /All you can drink/); else assert.doesNotMatch(rez, /All you can drink/);
    if (ce !== "ai") assert.match(rez, /2 barmani · 520 € 468 €/);
    await p.click("[data-ops]");
    await p.waitForFunction(() => window.__SHARED.length === 1, null, { timeout: 20000 });
    const s = await p.evaluate(() => ({ sh: window.__SHARED[0], clip: window.__CLIP }));
    assert.equal(s.sh.n, "Oferta Cocktail Philosophy - Ana Mihai Ionescu.pdf");
    assert.match(s.sh.t, /^Bună ziua, Ana & Mihai Ionescu!/); assert.match(s.sh.t, /12 iunie 2027/); assert.match(s.sh.t, /Symphony by the Lake/);
    assert.match(s.sh.t, /cocktailphilosophy\.ro\/oferte\//); assert.equal(s.clip, s.sh.t);
    const pdf = await PDFDocument.load(Buffer.from(s.sh.b, "base64"));
    assert.equal(pdf.getPageCount(), pag); assert.equal(pdf.getTitle(), "Oferta Cocktail Philosophy - Ana & Mihai Ionescu");
    if (ce === "ambele") fs.writeFileSync(path.join(require("os").tmpdir(), "oferta-pers-test.pdf"), Buffer.from(s.sh.b, "base64"));
    assert.equal(await p.evaluate(() => JSON.stringify([...window.__STORE.entries()].filter(([k]) => !/\/(config\/cereri|privat\/rezumat)$/.test(k)))), inainte, "nu se scrie nimic în baza de date");
    assert.deepEqual(errors, []); await ctx.close();
  }
});
test("Ofertă personalizată: pleacă și cu date lipsă (fără nume, dată, locație sau invitați)", async () => {
  const { PDFDocument } = require("pdf-lib");
  for (const [k, ce, date, pag, fis, msg] of [["gol", "ambele", {}, 4, "Oferta Cocktail Philosophy - personalizata.pdf", /^Bună ziua! [^]*pentru evenimentul vostru, cu cele/],
    ["ai", "ai", { redAI: "10" }, 3, "Oferta Cocktail Philosophy - personalizata.pdf", /împreună cu meniul/], ["bm", "bm", { loc: "Hotel Ana" }, 3, "Oferta Cocktail Philosophy - Hotel Ana.pdf", /de la Hotel Ana/],
    ["fara-nume", "ambele", { inv: "120", data: "2027-06-12" }, 4, "Oferta Cocktail Philosophy - 2027-06-12.pdf", /12 iunie 2027/], ["fara-inv", "ambele", { nume: "Ana" }, 4, "Oferta Cocktail Philosophy - Ana.pdf", /^Bună ziua, Ana!/]]) {
    const { p, ctx, errors } = await pers(seed());
    await p.click("#v-oferte [data-opers]"); await p.check(`input[name="opCe"][value="${ce}"]`);
    for (const [c, v] of Object.entries(date)) await p.fill(`[data-op="${c}"]`, v);
    if (ce !== "bm" && !date.inv) assert.match(await p.textContent("#opRez"), date.redAI ? /între 5,8 și 16,6 €/ : /între 6,4 și 18,4 €/);
    await p.click("[data-ops]"); await p.waitForFunction(() => window.__SHARED.length === 1, null, { timeout: 20000 });
    const s = await p.evaluate(() => window.__SHARED[0]); assert.equal(s.n, fis); assert.match(s.t, msg); assert.doesNotMatch(s.t, /undefined|null|NaN/);
    const buf = Buffer.from(s.b, "base64"); assert.equal((await PDFDocument.load(buf)).getPageCount(), pag);
    if (process.env.CP_SHOTS) fs.writeFileSync(path.join(process.env.CP_SHOTS, `oferta-${k}.pdf`), buf);
    assert.deepEqual(errors, []); await ctx.close();
  }
});
test("Ofertă personalizată: fără invitați, o reducere în € la prețul pe invitat cere procent, nu dă preț greșit", async () => {
  const { p, ctx } = await pers(seed());
  await p.click("#v-oferte [data-opers]"); await p.fill('[data-op="redAI"]', "2"); await p.selectOption('[data-op="redAIu"]', "eur"); await p.click("[data-ops]");
  await p.waitForTimeout(300); assert.equal(await p.evaluate(() => window.__SHARED.length), 0);
  assert.match(await p.textContent("#toast"), /numărul de invitați/);
  /* 28 dec. 2026: avertismentul apărea în spatele formularului, deci butoanele păreau moarte */
  const sus = await p.evaluate(() => { const r = document.querySelector("#toast").getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t && t.id; });
  assert.equal(sus, "toast", "mesajul stă deasupra formularului");
  assert.equal(await p.$$eval(".op-lipsa", L => L.length), 1); await ctx.close();
});
test("Ofertă personalizată: „Vezi PDF-ul” descarcă oferta", async () => {
  const S = seed(), { p, ctx } = await pers(S);
  await p.click("#v-oferte [data-opers]"); await p.fill('[data-op="nume"]', "Ana"); await p.fill('[data-op="inv"]', "70");
  const [d] = await Promise.all([p.waitForEvent("download", { timeout: 20000 }), p.click("[data-opv]")]);
  assert.equal(d.suggestedFilename(), "Oferta Cocktail Philosophy - Ana.pdf"); await ctx.close();
});
test("Ofertă personalizată: dacă telefonul refuză trimiterea fiindcă PDF-ul a durat, a doua apăsare trimite pe loc", async () => {
  const S = seed(), { p, ctx } = await pers(S);
  await p.evaluate(() => { const bun = navigator.share; let n = 0; navigator.share = async x => { if (!n++) throw new DOMException("x", "NotAllowedError"); return bun(x); }; });
  await p.click("#v-oferte [data-opers]"); await p.fill('[data-op="nume"]', "Ana"); await p.fill('[data-op="inv"]', "70"); await p.click("[data-ops]");
  await p.waitForFunction(() => /E gata/.test(document.querySelector("[data-ops]").textContent), null, { timeout: 20000 });
  assert.equal(await p.evaluate(() => window.__SHARED.length), 0);
  await p.click("[data-ops]"); await p.waitForFunction(() => window.__SHARED.length === 1, null, { timeout: 2000 }); await ctx.close();
});
test("Ofertă personalizată: o reducere prea mare (15 € la 9,7 €) oprește trimiterea, nu dă 0 €", async () => {
  const S = seed(), { p, ctx } = await pers(S);
  await p.click("#v-oferte [data-opers]"); await p.fill('[data-op="nume"]', "Gabriel"); await p.fill('[data-op="inv"]', "210");
  await p.check('input[name="opCe"][value="ai"]'); await p.fill('[data-op="redAI"]', "15");
  assert.match(await p.textContent("#opRez"), /15,0 € \/ invitat|8,2 €/);
  await p.selectOption('[data-op="redAIu"]', "eur");
  assert.match(await p.textContent("#opRez"), /prea mare/);
  await p.click("[data-ops]"); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => window.__SHARED.length), 0); assert.match(await p.textContent("#toast"), /prea mare/); await ctx.close();
});

const STILURI = /const STILURI=true/.test(fs.readFileSync(path.join(ROOT, "src/oferta-pers.js"), "utf8"));
test("Ofertă personalizată: deocamdată o singură grafică, cea de bază, la toate ofertele", { skip: STILURI }, async () => {
  const S = seed(), { p, ctx, errors } = await pers(S), cerute = [];
  p.on("request", r => { if (/oferte\/.*\.pdf/.test(r.url())) cerute.push(r.url().split("/").pop()); });
  await p.click("#v-oferte [data-opers]"); await p.waitForSelector("#opOv .op-box");
  assert.equal(await p.$$eval('[name="opTip"]', L => L.length), 0);
  await p.fill('[data-op="nume"]', "Gabriel"); await p.fill('[data-op="inv"]', "210"); await p.click("[data-ops]");
  await p.waitForFunction(() => window.__SHARED.length === 1, null, { timeout: 20000 });
  assert.deepEqual([...new Set(cerute)], ["pers-inchis.pdf"]);
  assert.match((await p.evaluate(() => window.__SHARED[0].t)), /pentru evenimentul vostru/);
  assert.deepEqual(errors, []); await ctx.close();
});
test("Ofertă personalizată: tipul evenimentului schimbă grafica, tonul și mesajul", { skip: !STILURI }, async () => {
  const { PDFDocument } = require("pdf-lib"), S = seed(), { p, ctx, errors } = await pers(S);
  await p.click("#v-oferte [data-opers]");
  assert.deepEqual(await p.$$eval('[name="opTip"]', L => L.map(x => x.value)), ["nunta", "botez", "corporate", "petrecere"]);
  await p.fill('[data-op="data"]', "2027-06-12"); await p.fill('[data-op="loc"]', "Symphony by the Lake"); await p.fill('[data-op="inv"]', "120"); await p.fill('[data-op="redAI"]', "10");
  let k = 0;
  for (const [tip, nume, ce, pag, re] of [["nunta", "Ana & Mihai Ionescu", "ambele", 4, /pentru nunta voastră din/], ["botez", "Familia Pop", "ai", 3, /pentru botezul vostru din/],
    ["corporate", "Firma Exemplu SRL", "ambele", 4, /^Bună ziua! [^]*pentru Firma Exemplu SRL, pentru evenimentul din [^]*Dumneavoastră știți/], ["corporate", "Firma Exemplu SRL", "bm", 3, /împreună cu meniul/], ["petrecere", "Andrei", "ambele", 4, /pentru evenimentul vostru din/]]) {
    await p.check(`input[name="opTip"][value="${tip}"]`); await p.check(`input[name="opCe"][value="${ce}"]`); await p.fill('[data-op="nume"]', nume);
    await p.click("[data-ops]"); k++;
    await p.waitForFunction(k => window.__SHARED.length === k, k, { timeout: 20000 });
    const s = await p.evaluate(() => window.__SHARED[window.__SHARED.length - 1]);
    assert.match(s.t, re); if (tip === "corporate") assert.doesNotMatch(s.t, /voastră din|vostru|Voi |🍸/);
    const buf = Buffer.from(s.b, "base64"); assert.equal((await PDFDocument.load(buf)).getPageCount(), pag);
    fs.writeFileSync(path.join(require("os").tmpdir(), `pers-${tip}-${ce}.pdf`), buf);
    await p.waitForSelector("[data-ops]:not([disabled])");
  }
  assert.deepEqual(errors, []); await ctx.close();
});
