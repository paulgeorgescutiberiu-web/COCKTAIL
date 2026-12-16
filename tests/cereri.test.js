/* Cererile clientului din portal ajung în fișa evenimentului: din calendar, la zi, și la barmani (fără preț și discuții) */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { seed } = require("./date-test.js");
const ROOT = path.join(__dirname, ".."), ORIGIN = "https://app.test/";
const FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
let browser; const errors = [];
const OBS = "Doresc 2 cocktailuri noi:\nMunich Mule:\n* 5 cl Gin\n* 10 cl Ginger Beer <b>rece</b>\n\nSarti Spritz:\n90 ml Prosecco";
const TOK = "portaltokportaltokportaltok12";

async function open(S) {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block" });
  await ctx.addInitScript(s => { window.__SEED = s; try { localStorage.setItem("cp-name", "Test") } catch (e) {} }, { docs: S.docs, user: S.user });
  await ctx.route("**/*", r => { const u = r.request().url();
    if (u.startsWith(ORIGIN + "index.html")) return r.fulfill({ contentType: "text/html; charset=utf-8", body: fs.readFileSync(path.join(ROOT, "index.html")) });
    if (/firebase-app-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebase-[a-z-]+-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: "" });
    return r.abort() });
  const p = await ctx.newPage(); p.on("pageerror", e => errors.push(e.message));
  await p.goto(ORIGIN + "index.html#k=" + S.TEAM);
  await p.waitForFunction(() => window.CPFS && window.__cer, null, { timeout: 15000 });
  return p;
}
function date() {
  const S = seed(), azi = S.docs[`${S.B}/contracte/c1`].dataEv;
  S.docs[`${S.B}/contracte/c9`] = { nume: "FLORIAN RADU", locatie: "DOBRUN EVENTS", dataEv: azi, invitati: "", pret: "14,4", signedId: "z", calId: "cal9", portalTok: TOK,
    notes: [{ d: "2026-11-04", at: "2026-11-04T07:20:00Z", t: "aducem noi bere de ghimbir" }] };
  S.docs["portal/" + TOK] = { resp: { seenAt: "x", menu: ["Harmony", "Pornstar Cuban"], menuIds: ["harmony", "passiflora"], obs: OBS, det: { oraStart: "19:30", adulti: "80", by: "client", at: "2026-12-01T10:00:00Z" } } };
  return { S, azi };
}
before(async () => { browser = await chromium.launch() });
after(async () => { await browser.close() });

test("din calendar: ora, persoanele, meniul, contractul și cererile clientului ajung în fișă", async () => {
  const { S, azi } = date(), p = await open(S);
  await p.evaluate(() => document.querySelector('[role=tab][data-view="contracte"]').click());
  await p.waitForFunction(k => { const c = window.__STORE.get(k); return c.portalResp && c.portalResp.menuIds && c.portalResp.menuIds.length === 2 }, `${S.B}/contracte/c9`);
  const r = await p.evaluate(iso => { window.__gcal = { ...(window.__gcal || {}), ready: () => true,
    range: async () => [{ id: "cal9", summary: "Dobrun Events Florian", location: "Dobrun Events", description: "CLIENT: Florian\nPACHET: Cocktail Catering", start: { date: iso } }] };
    return window.__ciOpen(false) }, azi);
  assert.deepEqual([r.evenimente[0].persoane, r.evenimente[0].ora, r.evenimente[0].contract], [80, "19:30", true]);
  await p.click('[data-ci="make"]');
  await p.waitForFunction(k => /DOBRUN/.test(window.__STORE.get(k).json), `${S.B}/config/evenimente`);
  const aoa = JSON.parse(await p.evaluate(k => window.__STORE.get(k).json, `${S.B}/config/evenimente`)).aoa, rand = n => aoa.find(x => x && String(x[0]).startsWith(n));
  assert.equal(rand("COD CONTRACT")[3], "c9");
  assert.match(rand("MENIU SERII")[3], /^Harmony, Pasiflora$/);
  await p.click('.ev-trow:has-text("Dobrun")'); await p.click('#evView [data-mode="fisa"]');
  const t = await p.$eval("#evView .ev-hero", e => e.innerText);
  assert.match(t, /Ce a cerut clientul/); assert.match(t, /Munich Mule:\n\* 5 cl Gin\n/, "rândurile clientului se păstrează");
  assert.match(t, /<b>rece<\/b>/, "textul clientului nu e interpretat ca HTML");
  assert.match(t, /aducem noi bere de ghimbir/); assert.match(t, /adulți 80/);
  // clientul schimbă ceva: fișa arată varianta nouă, fără să fie refăcută
  await p.evaluate(k => firebase.firestore().doc(k).set({ portalResp: { obs: "Fără gin" } }, { merge: true }), `${S.B}/contracte/c9`);
  await p.waitForFunction(() => /Fără gin/.test(document.querySelector("#evView .ev-hero").innerText));
  // ce ajunge la barmani: fără preț și fără discuții
  const k = `${S.B}/config/cereri`;
  await p.waitForFunction(k => JSON.stringify(window.__STORE.get(k) || "").includes("Fără gin"), k, { timeout: 15000 });
  const pub = await p.evaluate(k => JSON.stringify(window.__STORE.get(k)), k);
  assert.doesNotMatch(pub, /ghimbir|14,4/);
  // și în „Modifică fișa”
  await p.click("[data-enedit]"); await p.waitForSelector("#evView .ev-cer");
  assert.deepEqual(errors, []);
});

test("fișă veche, cu cererile lipite în mențiuni și fără cod de contract: se văd o singură dată, și la barman", async () => {
  const { S } = date(), k = `${S.B}/config/evenimente`, o = JSON.parse(S.docs[k].json);
  o.aoa[0].push("DOBRUN EVENTS"); o.aoa[1].push(o.aoa[1][1]);
  o.aoa.push(["MENTIUNI SPECIALE", null, null, ("Pachet: Cocktail Catering. Meniu: Harmony, Pornstar Cuban. " + OBS).replace(/\s*\n+\s*/g, " ")]);
  S.docs[k].json = JSON.stringify(o);
  S.docs[`${S.B}/contracte/c9`].portalResp = S.docs["portal/" + TOK].resp;
  const verifica = async p => {
    await p.evaluate(() => document.querySelector('[role=tab][data-view="evenimente"]').click());
    assert.match(await p.$eval('.ev-trow:has-text("Dobrun")', e => e.innerText), /cereri de la client/);
    await p.click('.ev-trow:has-text("Dobrun")'); await p.click('#evView [data-mode="fisa"]');
    const t = await p.$eval("#evView .ev-hero", e => e.innerText);
    assert.equal(t.split("Munich Mule").length - 1, 1, t);
    assert.match(t, /Meniul serii · 2 cocktailuri/); assert.match(t, /Pachet: Cocktail Catering/);
    return t };
  const p = await open(S);
  await p.waitForFunction(k => window.__STORE.get(k), `${S.B}/config/cereri`, { timeout: 15000 });
  assert.match(await verifica(p), /bere de ghimbir/);
  await p.screenshot({ path: "/tmp/fisa.png" });
  const pub = await p.evaluate(k => window.__STORE.get(k), `${S.B}/config/cereri`);
  // barmanul, cu codul săptămânii
  S.user = { uid: "uid-b", email: null, isAnonymous: true };
  S.docs[`${S.B}/config/cereri`] = pub;
  Object.keys(S.docs).filter(x => x.includes("/contracte/") || x.startsWith("portal/")).forEach(x => delete S.docs[x]);
  S.docs[`${S.B}/acces/uid-b`] = { cod: "1234" }; S.docs[`${S.B}/oameni/uid-b`] = { name: "Ana", proc: { ok: { cod: "1234", v: 1 } } }; S.docs[`${S.B}/coduri/1234`] = { pana: new Date(Date.now() + 864e5).toISOString() };
  const b = await open(S); await b.waitForTimeout(500);
  assert.doesNotMatch(await verifica(b), /bere de ghimbir|Discuții/);
  assert.deepEqual(errors, []);
});
