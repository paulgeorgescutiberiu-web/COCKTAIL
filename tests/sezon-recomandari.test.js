/* Sezonul (semaforul evenimentelor viitoare) și Recomandările: calculul din cp-core.js și drumul prin aplicație.
   Rulare: npm test   (după bash src/build.sh) */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const C = require("../src/cp-core.js");
const { seed } = require("./date-test.js");
const ROOT = path.join(__dirname, ".."), ORIGIN = "https://app.test/", FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });
async function open(S) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block" });
  await ctx.addInitScript(s => { window.__SEED = s; }, { docs: S.docs, user: S.user });
  await ctx.route("**/*", r => { const u = r.request().url();
    if (u.startsWith(ORIGIN)) { const f = path.join(ROOT, decodeURIComponent(new URL(u).pathname.slice(1)) || "index.html");
      return fs.existsSync(f) ? r.fulfill({ contentType: /html$/.test(f) ? "text/html; charset=utf-8" : "application/octet-stream", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); }
    if (/firebase-app-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebase-[a-z-]+-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: "" });
    if (/fonts\./.test(u)) return r.fulfill({ contentType: "text/css", body: "" });
    return r.abort(); });
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(ORIGIN + "index.html#k=" + S.TEAM);
  await p.waitForFunction(() => window.CPFS && window.__sezon && window.__rec && window.__go && window.__qr.data().CT.length, null, { timeout: 15000 });
  await p.waitForTimeout(500);
  return { p, ctx, errors };
}
const doc = (p, k) => p.evaluate(k => JSON.parse(JSON.stringify(window.__STORE.get(k) || null)), k);

test("luminile: contract, avans, oră, meniu; meniul devine galben abia cu 30 de zile înainte", () => {
  const st = (c, azi) => Object.fromEntries(C.lumini(c, azi).map(l => [l.k, l.st])), c = { dataEv: "2027-06-19", signedId: "x", avansPlatit: true, oraEv: "18:00", invitati: "150" };
  assert.deepEqual(st(c, "2027-01-10"), { contract: "ok", avans: "ok", ora: "ok", invitati: "ok", meniu: "tarziu" });
  assert.equal(st(c, "2027-06-01").meniu, "atent");
  assert.deepEqual(st({ dataEv: "2027-06-19" }, "2027-01-10"), { contract: "rau", avans: "rau", ora: "atent", invitati: "atent", meniu: "tarziu" });
  assert.equal(st({ dataEv: "2027-06-19", doarMeniu: true }, "2027-01-10").contract, undefined);
});

test("sezonul: barmanii necesari pe zi, față de câți ai", () => {
  const ct = [["a", 200], ["b", 260], ["c", 80]].map(([id, n]) => ({ id, nume: id, locatie: id, dataEv: "2027-07-17", invitati: String(n), signedId: "1", avansPlatit: true, oraEv: "18:00" }));
  const S = C.sezon(ct, { azi: "2027-01-01", oameni: 4 });
  assert.equal(S.zile[0].nec, 2 + 3 + 1); assert.equal(S.zile[0].lipsa, 2); assert.equal(S.zilePline, 1); assert.equal(S.ok, 3);
  assert.equal(C.sezon(ct, { azi: "2027-01-01" }).zilePline, 0, "fără numărul de barmani nu inventez o lipsă");
  assert.equal(C.sezon([{ ...ct[2], pachetTip: "Barmani + consumație", barmani: "3" }], { azi: "2027-01-01" }).zile[0].nec, 3);
  assert.equal(C.sezon(ct, { azi: "2027-08-01" }).total, 0, "evenimentele trecute nu intră");
});

test("calendarul: evenimentele cu contract nu se dublează; același fișier la două evenimente e semnalat", () => {
  const ct = [{ id: "a", nume: "ANA POPESCU", locatie: "NUNTA LA SALA MARE", dataEv: "2027-07-17" }, { id: "b", nume: "X", locatie: "Y", dataEv: "2027-07-18", calId: "g2" }];
  const f = [{ id: "F", t: "contract.pdf" }], ev = [{ id: "g1", n: "Nunta Popescu 200", d: "2027-07-17" }, { id: "g2", n: "Altceva", d: "2027-07-18" },
    { id: "g3", n: "Saliste 180", d: "2027-07-17", att: f }, { id: "g4", n: "Royal 2 barmani", d: "2027-09-04", att: f }, { id: "g5", n: "Dentist", d: "2027-09-05" }];
  const R = C.faraContract(ev, ct, { g5: true });
  assert.deepEqual(R.map(e => e.id), ["g3", "g4"]);
  assert.deepEqual(R[0].acelasiFisier, ["Royal 2 barmani"]); assert.deepEqual([R[0].inv, R[0].barmani.n], [180, 2]);
  assert.deepEqual([R[1].inv, R[1].barmani.n], [0, 2], "„2 barmani” nu e număr de invitați");
});

test("calendarul: două nunți în aceeași zi nu se confundă; dacă nu e sigur, întreabă", () => {
  const c = { id: "a", nume: "ANA POPESCU", locatie: "NUNTA LA SALA MARE", dataEv: "2027-07-17" };
  const R = C.faraContract([{ id: "g1", n: "Nunta Ionescu 200 sala", d: "2027-07-17" }, { id: "g2", n: "Nunta Popescu", d: "2027-07-17" }], [c], {});
  assert.deepEqual(R.map(e => [e.id, e.poate]), [["g1", ""]]);
  const Q = C.sezon([c], { azi: "2027-01-01", calendar: [{ id: "g1", n: "Nunta Ionescu 200", d: "2027-07-17" }] });
  assert.match(Q.zile[0].ev.find(x => x.e).L[0].t, /poate e contractul/);
});

test("recomandările: același om scris diferit se adună; mulțumirea doar pentru contracte confirmate și recente", () => {
  const b = { signedId: "1", dataContract: "2027-01-05", dataEv: "2027-06-01" };
  const R = C.recomandari([{ ...b, id: "1", sursa: "Organizator", recDe: "Agenția Demo", recTel: "0722" }, { ...b, id: "2", sursa: "Organizator", recDe: "agentia  demo", recMultAt: "x" },
    { ...b, id: "3", sursa: "Online", recDe: "Google" }, { ...b, id: "4", sursa: "Locație", recDe: "Sala", signedId: "", avansPlatit: false }, { ...b, id: "5", sursa: "Locație", recDe: "Sala", dataContract: "2026-01-01" }, { ...b, id: "6" }],
    [{ rec: "Sala" }, { rec: "Sala", st: "pierduta" }], "2027-01-10");
  assert.deepEqual(R.oameni.map(p => [p.n, p.cereri]), [[2, 1], [2, 0], [1, 0]]);
  assert.deepEqual(R.multumiri.map(x => [x.c.id, x.tel]), [["1", "0722"]]);
  assert.deepEqual(R.fara.map(c => c.id), ["6"]);
  assert.deepEqual(C.sursaCerere({ ev: "nunta-ana", evn: "Nunta Ana" }), { sursa: "Invitat la alt eveniment", recDe: "Nunta Ana", recTel: "" });
  assert.equal(C.sursaCerere({ ev: "sursa-whatsapp", evn: "WhatsApp" }).sursa, "", "WhatsApp e canalul, nu sursa");
});

test("Recomandări: cerere nouă → contract → mulțumire → clasament", async () => {
  const S = seed(), { p, ctx, errors } = await open(S);
  await p.$eval('.grpnav [data-g="cereri"]', b => b.click());
  await p.click("[data-ladd]"); await p.fill('[data-la="nume"]', "Test Nou"); await p.fill('[data-la="tel"]', "0744999888");
  await p.fill('[data-la="rec"]', "Maria Pop"); await p.fill('[data-la="recTel"]', "0722333444"); await p.click("[data-laddsave]");
  await p.waitForFunction(() => [...window.__STORE.values()].some(d => d.nume === "Test Nou" && d.rec === "Maria Pop"));
  // la creare trimit doar câmpurile pe care le acceptă regulile Firebase
  const w = await p.evaluate(() => window.__WRITES.find(w => w.data && w.data.nume === "Test Nou").data);
  assert.deepEqual(Object.keys(w).filter(k => !["nume", "tel", "data", "inv", "loc", "msg", "ev", "evn", "at"].includes(k)), []);
  await p.waitForFunction(() => window.__qr.data().LEADS.some(x => x.rec === "Maria Pop"));
  await p.evaluate(() => { const x = window.__qr.data().LEADS.find(x => x.rec === "Maria Pop"); window.__ctNew({ nume: x.nume, tel: x.tel, ...window.CPCore.sursaCerere(x) }); });
  assert.equal(await p.$eval('[data-f="recDe"]', e => e.value), "Maria Pop");
  await p.evaluate(k => firebase.firestore().doc(k).set({ sursa: "Prieten sau coleg", recDe: "Maria Pop", recTel: "0722333444" }, { merge: true }), S.B + "/contracte/c1");
  await p.$eval('.grpnav [data-g="cereri"]', b => b.click()); await p.evaluate(() => window.__go("recomandari"));
  await p.waitForSelector("[data-rmu]");
  const href = await p.$eval("[data-rmu]", a => a.href);
  assert.match(href, /wa\.me\/40722333444/); assert.match(decodeURIComponent(href), /Maria/); assert.doesNotMatch(decodeURIComponent(href), /Popescu/i);
  await p.$eval("[data-rmu]", a => a.addEventListener("click", e => e.preventDefault())); await p.click("[data-rmu]");
  await p.waitForFunction(k => !!window.__STORE.get(k).recMultAt, S.B + "/contracte/c1"); await p.waitForFunction(() => !document.querySelector("[data-rmu]"));
  assert.match(await p.$eval(".rec-l", e => e.textContent), /Maria Pop.*1 eveniment/s);
  // completarea rapidă a unui contract vechi
  await p.selectOption('[data-rf="c2"] [data-rs]', "Locație"); await p.fill('[data-rf="c2"] [data-rn]', "Sala Test"); await p.click('[data-rsv="c2"]');
  await p.waitForFunction(k => window.__STORE.get(k).recDe === "Sala Test", S.B + "/contracte/c2");
  await p.waitForFunction(() => /Sala Test/.test(document.querySelector(".rec-l").textContent));
  // salvarea contractului din formular nu șterge mulțumirea notată
  assert.ok((await doc(p, S.B + "/contracte/c1")).recMultAt);
  assert.deepEqual(errors, []); await ctx.close();
});

test("Sezonul: se deschide din Calendar, compară cu Google Calendar, ține minte ce ascunzi și face contractul", async () => {
  const S = seed(); S.docs[S.B + "/privat/firma"].capPpl = "2";
  const { p, ctx, errors } = await open(S), zi = C.iso(C.addDays(new Date(), 60));
  await p.$eval('.grpnav [data-g="cal"]', b => b.click()); await p.waitForSelector("#calSezon:not([hidden])");
  assert.match(await p.$eval("#calSezon", e => e.textContent), /de rezolvat/);
  await p.click("#calSezon"); await p.waitForSelector("#v-sezon:not([hidden]) .sez-n");
  assert.match(await p.$eval("#v-sezon", e => e.textContent), /avans neîncasat/); assert.match(await p.$eval("h1", e => e.textContent), /^Sezonul/);
  await p.evaluate(zi => { window.__gcal.range = async (a, b) => zi >= a && zi <= b ? [{ id: "g1", summary: "✔️ Nunta Salina 260", start: { dateTime: zi + "T17:00:00+02:00" } }, { id: "g2", summary: "Zi liberă", start: { date: zi } }, { id: "g3", summary: "🏋️ Sală", start: { date: zi } }] : []; }, zi);
  await p.click("[data-szcal]"); await p.waitForSelector('[data-sznou="g1"]');
  assert.equal(await p.$('[data-sznou="g3"]'), null, "antrenamentele nu sunt evenimente");
  await p.click('[data-szign="g2"]'); await p.waitForFunction(k => (window.__STORE.get(k).ign || {}).g2, S.B + "/privat/sezon");
  assert.equal(await p.$('[data-sznou="g2"]'), null);
  assert.match(await p.$eval("#v-sezon", e => e.textContent), /îți lipsesc/);   // 260 de invitați + majorat, cu 2 barmani
  await p.click(".nav-ina"); await p.waitForSelector("#calSezon"); await p.click("#calSezon");
  await p.click('[data-sznou="g1"]'); await p.waitForSelector('[data-f="dataEv"]');
  assert.deepEqual(await p.evaluate(() => ["dataEv", "oraEv", "invitati"].map(k => document.querySelector(`[data-f="${k}"]`).value)), [zi, "17:00", "260"]);
  assert.deepEqual(errors, []); await ctx.close();
});
