/* „După program”: calculele, toate camerele, și mai ales că nu atinge restul aplicației.
   Rulare: npm test   (după bash src/build.sh) */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const C = require("../src/cp-core.js"), X = require("../cadou/calcule.js");
const { seed } = require("./date-test.js");
const ROOT = path.join(__dirname, ".."), ORIGIN = "https://app.test/", FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
const TIP = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" };
const SHOTS = process.env.CP_SHOTS;
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });
async function open(S, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: o.w || 412, height: 915 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block", colorScheme: o.dark ? "dark" : "light", permissions: ["clipboard-read", "clipboard-write"] });
  await ctx.addInitScript(s => { window.__SEED = s; }, { docs: S.docs, user: S.user });
  const cerute = [], errors = [];
  await ctx.route("**/*", r => { const u = r.request().url();
    if (u.startsWith(ORIGIN)) { const n = decodeURIComponent(new URL(u).pathname.slice(1)) || "index.html", f = path.join(ROOT, n); cerute.push(n);
      return fs.existsSync(f) && !(o.fara && n.startsWith("cadou/")) ? r.fulfill({ contentType: TIP[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); }
    if (/firebase-app-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebase-[a-z-]+-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: "" });
    if (/fonts\./.test(u)) return o.fonturi ? r.continue() : r.fulfill({ contentType: "text/css", body: "" });
    return r.abort(); });
  const p = await ctx.newPage(); p.on("pageerror", e => errors.push(e.message));
  await p.goto(ORIGIN + "index.html" + (o.q || "") + "#k=" + S.TEAM);
  await p.waitForFunction(() => window.CPFS && window.__go && window.__cx, null, { timeout: 15000 }); await p.waitForTimeout(500);
  return { p, ctx, errors, cerute };
}
const shot = async (p, n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, "cadou-" + n + ".png"), fullPage: true }); } };
const cam = async (p, k) => { await p.click(`#v-cadou [data-cam="${k}"]`); await p.waitForFunction(() => document.querySelector("#cdCam") && document.querySelector("#cdCam").children.length); };

test("anul: contractul, fișa și calendarul aceluiași eveniment se numără o dată", () => {
  const L = X.anul({ C, an: 2027, contracte: [{ id: "a", nume: "ANA POPESCU", locatie: "SALA MARE", dataEv: "2027-07-17", invitati: "" }, { id: "z", nume: "VECHI", dataEv: "2026-07-17" }],
    fise: [{ n: "Popescu", d: "2027-07-17", ct: "a", inv: 140 }, { n: "Botez Ion", d: "2027-07-17", inv: 60 }, { n: "BOTEZ ION", d: "2027-07-17", inv: 60 }],
    calendar: [{ id: "g1", n: "Nunta Popescu", d: "2027-07-17" }, { id: "g2", n: "Ion botez", d: "2027-07-17" }, { id: "g3", n: "Nunta Salina 200", d: "2027-08-01" }] });
  assert.deepEqual(L.map(e => [e.d, e.inv, e.s]), [["2027-07-17", 140, "contract"], ["2027-07-17", 60, "fișă"], ["2027-08-01", 200, "calendar"]]);
  const N = X.cifreleAnului(L, "2027-07-20"); assert.deepEqual([N.n, N.trecute, N.inv, N.varf, N.ziPlina[1], N.pauza.z], [3, 2, 400, 6, 2, 15]);
});

test("anul: evenimentul împărțit pe baruri și fișa veche a unui contract nu se numără în plus", () => {
  const f = (n, inv, ct) => ({ n, d: "2026-12-04", inv, ct }), A = (fise, contracte = []) => X.anul({ C, an: 2026, contracte, fise }).map(e => [e.n, e.inv]);
  assert.deepEqual(A([f("Brad Dreapta Demo", 600), f("Scena Stanga Demo", 600), f("Scena Dreapta Demo", 600), f("Altceva", 600)]), [["Demo (3 baruri)", 600], ["Altceva", 600]]);
  assert.deepEqual(A([f("Scena E On", 600), f("Brad Eon", 600)]), [["Eon (2 baruri)", 600]]);
  assert.deepEqual(A([f("NUNTA X · BAR 1", 100), f("NUNTA X · BAR 2", 100)]), [["NUNTA X (2 baruri)", 200]]);
  assert.deepEqual(A([f("Nunta Pop", 200), f("Nunta Dan", 200)]).length, 2, "două nunți diferite rămân două");
  assert.deepEqual(A([f("Firma", 150, "c"), f("Firma Hotel", "")], [{ id: "c", nume: "FIRMA", dataEv: "2026-12-04", invitati: "150" }]), [["Firma", 150]]);
});

test("seara: aceeași seară iese la fel; mai mulți barmani, mai puțină așteptare; se potrivește cu regula 1/2/3", () => {
  const o = { invitati: 150, barmani: 2, pahare: 4, ore: 10, sec: 45, ritm: "nunta" };
  assert.deepEqual(X.seara(o).p90, X.seara(o).p90); assert.equal(X.seara(o).N, 600);
  const R = X.compara(o).R; assert.ok(R[0].p90 > R[1].p90 && R[1].p90 > R[2].p90);
  for (const n of [60, 150, 200, 300]) assert.equal(X.compara({ ...o, invitati: n }).bun, C.barmaniPt(n), n + " invitați");
  for (const c of X.seara(o).C) assert.ok(c.st >= c.t && c.end > c.st);
});

test("laboratorul: gustul, costul și rețetele inventate", () => {
  assert.equal(X.pahar([["gin", 40], ["lamaie", 20], ["harmony", 15], ["cranberry", 40]]).gust, "echilibrat");
  assert.equal(X.pahar([["gin", 40], ["lamaie", 30]]).gust, "acru"); assert.equal(X.pahar([["gin", 40], ["lamaie", 10], ["harmony", 40]]).gust, "dulce"); assert.equal(X.pahar([]).gust, "gol");
  const c = X.cost([["gin", 70], ["ananas", 60]], [{ k: "GIN", pret: 100, unit: "sticla 700 ml" }]); assert.equal(c.lei, 10); assert.deepEqual(c.fara, ["suc de ananas"]);
  for (let i = 0; i < 300; i++) { const r = X.inventeaza(i, i % 3 ? { cu: "ananas" } : { zero: true }), p = X.pahar(r.L); assert.equal(p.gust, "echilibrat"); if (i % 3) assert.ok(r.L.some(x => x[0] === "ananas")); else assert.equal(p.alc, 0); }
});

test("jocul: tava are mereu ingredientele bune și nimic care se confundă cu ele", () => {
  const R = JSON.parse(fs.readFileSync(path.join(ROOT, "src/aplicatie.html"), "utf8").match(/id="recipes-data" type="application\/json">(.*?)<\/script>/s)[1]).map(r => ({ sec: "cls", ...r })), z = X.zar(3);
  const J = X.reteteJoc(R, "tot"); assert.ok(J.length > 10); assert.ok(X.reteteJoc(R, "zero").every(r => r.zero));
  for (const r of J) for (let i = 0; i < 20; i++) { const T = X.tava(r, R, z, 9), b = r.ing.map(x => x.n); assert.equal(T.length, 9); assert.ok(b.every(x => T.includes(x)));
    T.filter(x => !b.includes(x)).forEach(x => b.forEach(y => assert.ok(!X.seConfunda(x, y), x + " / " + y))); assert.ok(X.corect(r, b)); assert.ok(!X.corect(r, b.slice(1))); }
  assert.ok(X.seConfunda("Fresh de lămâie", "Suc de lămâie")); assert.ok(!X.seConfunda("Premix Whiskey Sour", "Whiskey"));
});

test("planul, sâmbetele și jurnalul", () => {
  assert.deepEqual(X.plan({ tinta: 100000, profit: 2000, venit: 5000, scump: 10, avute: 10, conv: 2.5 }), { profEv: 2500, evNoi: 30, total: 40, cereri: 120 });
  assert.equal(X.plan({ tinta: 100, profit: "", avute: 1, conv: 1 }).evNoi, null);
  const S = X.sambete(2027, [{ d: "2027-07-17" }, { d: "2027-07-17" }], "2027-07-18"); assert.equal(S.flat().length, 52); assert.deepEqual(S[6].find(x => x.d === "2027-07-17"), { d: "2027-07-17", n: 2, trecut: true });
  assert.deepEqual(X.calibrare([{ iesit: true, sigur: 90 }, { iesit: false, sigur: 70 }, { sigur: 60 }]), { n: 2, sigur: 80, iesit: 50, dif: 30 }); assert.equal(X.calibrare([]), null);
});

test("la pornire nu se încarcă nimic din cadou/; camerele merg și scriu numai în privat/cadou", async () => {
  const S = seed(), { p, ctx, errors, cerute } = await open(S, { fonturi: !!SHOTS });
  assert.deepEqual(cerute.filter(x => x.startsWith("cadou/")), []);
  const inainte = await p.evaluate(() => window.__WRITES.length);
  await p.$eval('.grpnav [data-g="cadou"]', b => b.click()); await p.waitForSelector(".cd-raft"); assert.match(await p.$eval("h1", e => e.textContent), /^După program/); await shot(p, "raft");
  await p.click("[data-plic]"); assert.ok(await p.isVisible(".cd-scris")); await shot(p, "scrisoare");
  // anul: contracte + fișă; calendarul adaugă doar ce lipsește
  await cam(p, "stele"); await p.waitForSelector("[data-cal]"); await p.waitForTimeout(3000);
  const an = new Date().getFullYear();
  await p.evaluate(an => { window.__gcal.range = async (a, b) => { const d = an + "-03-15"; return d >= a && d <= b ? [{ id: "g1", summary: "Nunta Salina 260", start: { dateTime: d + "T17:00:00+02:00" } }, { id: "g2", summary: "Dentist", start: { date: d } }] : []; }; }, an);
  await p.click("[data-cal]"); await p.waitForSelector("[data-pune]"); assert.deepEqual(await p.$$eval("[data-gs]", L => L.map(x => x.checked)), [true, false]);
  await p.click("[data-pune]"); await p.waitForFunction(() => /1 din Google Calendar/.test(document.querySelector("#cdCam").textContent)); await p.waitForTimeout(3000); await shot(p, "stele");
  const [descarcare] = await Promise.all([p.waitForEvent("download"), p.click("[data-poza]")]); if (SHOTS) await descarcare.saveAs(path.join(SHOTS, "cadou-imagine.png"));
  // seara
  await cam(p, "seara"); await p.waitForSelector(".cd-cmp"); await p.selectOption("[data-ev]", "c1"); assert.equal(await p.$eval('[data-s="invitati"]', e => e.value), "120"); assert.equal(await p.$eval('[data-s="barmani"]', e => e.value), "2");
  await p.click("[data-joaca]"); await p.waitForTimeout(2500); await shot(p, "seara"); await p.click("[data-joaca]");
  // laboratorul
  await cam(p, "laborator"); await p.waitForFunction(() => /lei/.test(document.querySelector("[data-verdict]").textContent)); await p.click('[data-inv="ananas"]'); assert.match(await p.$eval("[data-verdict]", e => e.textContent), /echilibrat/);
  await p.fill("[data-nota]", "bun <b>"); await p.click("[data-salv]"); await p.waitForSelector("[data-ia]"); await shot(p, "laborator");
  await p.click("[data-stc]"); await p.click("[data-stc]"); await p.waitForFunction(() => !document.querySelector("[data-ia]"));
  // jocul: servesc corect, apoi greșit
  await cam(p, "joc"); await p.click("[data-start]"); await p.waitForSelector("[data-tava] button");
  const bune = await p.evaluate(() => { const n = document.querySelector("[data-com] h3").textContent; return window.__cadou.retete().find(r => r.name === n).ing.map(i => i.n); });
  await shot(p, "joc"); for (const n of bune) await p.locator("[data-i]").filter({ hasText: new RegExp("^" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$") }).click(); await p.click("[data-serv]"); assert.match(await p.$eval("[data-msg]", e => e.textContent), /Servit/);
  // plec din cameră în mijlocul jocului: se oprește singur
  await cam(p, "masa"); await p.click('[data-pas="1"]'); await p.selectOption('[data-d="tema"]', "bani"); await p.fill('[data-d="ce"]', "Al doilea bar?"); await p.click('[data-pas="2"]'); await p.fill("#cdCam [data-r]", "Nu știu"); await shot(p, "masa");
  for (const i of [3, 4, 5, 6, 7]) await p.click(`#cdCam [data-pas="${i}"]`);
  await p.fill('[data-d="aleg"]', "Nu încă"); await p.click("[data-copiaza]"); assert.match(await p.evaluate(() => navigator.clipboard.readText()), /Al doilea bar\?[\s\S]*Nu știu/);
  await p.click("[data-salv]"); await p.click("#cdCam [data-inchide]"); await p.fill("[data-lectie]", "Bine"); await p.click('[data-iesit="1"]'); await p.waitForSelector(".cd-cmp"); await shot(p, "jurnal");
  // anul care vine
  await cam(p, "viitor"); await p.fill('[data-p="tinta"]', "200000"); await p.fill('[data-p="profit"]', "2000"); await p.fill('[data-p="venit"]', "6000"); await p.waitForSelector("[data-rez] .cd-verdict"); await p.click("[data-z]"); await p.waitForTimeout(1800); await shot(p, "viitor");
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "nimic nu iese din ecran pe lat");
  const scrieri = await p.evaluate(n => window.__WRITES.slice(n).map(w => w.path), inainte);
  assert.ok(scrieri.some(x => x === S.B + "/privat/cadou")); assert.deepEqual(scrieri.filter(x => x !== S.B + "/privat/cadou" && !/\/oameni\/|\/privat\/rezumat$|\/config\/cereri$/.test(x)), []);
  // restul aplicației merge ca înainte
  await p.$eval('.grpnav [data-g="cal"]', b => b.click()); await p.waitForSelector("#calSezon"); await p.$eval('.grpnav [data-g="bani"]', b => b.click()); assert.ok(await p.isVisible("#v-bani"));
  assert.deepEqual(errors, []); await ctx.close();
});

test("se ascunde de pe dispozitiv și se întoarce; fără fișierele cadoului aplicația merge; barmanii și demo-ul nu îl au", async () => {
  const S = seed(), a = await open(S); a.p.on("dialog", d => d.accept());
  await a.p.$eval('.grpnav [data-g="cadou"]', b => b.click()); await a.p.click("[data-ascunde]"); assert.equal(await a.p.$('.grpnav [data-g="cadou"]'), null); assert.ok(await a.p.isVisible("#v-evenimente"));
  await a.p.reload(); await a.p.waitForSelector(".grpnav", { state: "attached" }); assert.equal(await a.p.$('.grpnav [data-g="cadou"]'), null);
  await a.p.goto(ORIGIN + "index.html?cadou#k=" + S.TEAM); await a.p.waitForSelector('.grpnav [data-g="cadou"]', { state: "attached" }); assert.deepEqual(a.errors, []); await a.ctx.close();
  const f = await open(seed(), { fara: true }); await f.p.$eval('.grpnav [data-g="cadou"]', b => b.click()); await f.p.waitForFunction(() => /nevoie de internet/.test(document.querySelector("#v-cadou").textContent)); await f.p.$eval('.grpnav [data-g="cal"]', b => b.click()); assert.ok(await f.p.isVisible("#v-evenimente")); assert.deepEqual(f.errors, []); await f.ctx.close();
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "demo.html"), "utf8"), /data-view="cadou"|cadou\/calcule|__cadouTab=\{/);
  assert.match(fs.readFileSync(path.join(ROOT, "src/cadou.js"), "utf8"), /if\(!V\|\|!F\|\|!F\.isAdmin\)return/);
});

test("pe calculator și în modul întunecat, fiecare cameră se deschide și încape", async () => {
  for (const o of [{ w: 1280 }, { w: 360, dark: true }]) {
    const { p, ctx, errors } = await open(seed(), { ...o, fonturi: !!SHOTS });
    await shot(p, "calendar-" + o.w);
    await p.$eval('.grpnav [data-g="cadou"]', b => b.click()); await p.waitForSelector(".cd-raft"); await shot(p, "raft-" + o.w);
    for (const k of ["stele", "seara", "laborator", "joc", "masa", "viitor"]) { await cam(p, k); await p.waitForTimeout(k === "stele" ? 3000 : 200); await shot(p, k + "-" + o.w);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, k + " la " + o.w); }
    assert.deepEqual(errors, []); await ctx.close();
  }
});
