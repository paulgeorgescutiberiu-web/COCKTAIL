/* Accesul barmanilor cu cod pe săptămână: fără cod doar Disponibilitatea; cu cod, aplicația întreagă; Paul dă și oprește coduri.
   Firebase simulat (fără reguli): aici verificăm ce face aplicația; regulile Firestore fac blocarea reală. */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { seed } = require("./date-test.js");

const ROOT = path.join(__dirname, "..");
const ORIGIN = "https://app.test/";
const FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
let browser;
const BARMAN = { uid: "uid-ana", email: null, emailVerified: false, isAnonymous: true, displayName: null };
const viitor = () => new Date(Date.now() + 3 * 864e5).toISOString();

async function open(user, extra = {}) {
  const S = seed();
  const docs = { ...S.docs, ...extra };
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 420, height: 860 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block" });
  await ctx.addInitScript(s => { window.__SEED = s; try { localStorage.setItem("cp-name", s.name); } catch (e) {} }, { docs, user, name: user ? "Ana" : "Paul" });
  await ctx.route("**/*", async route => {
    const url = route.request().url();
    if (url.startsWith(ORIGIN)) {
      const rel = decodeURIComponent(new URL(url).pathname.slice(1)) || "index.html";
      const f = path.join(ROOT, rel);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: "" });
      return route.fulfill({ status: 200, contentType: /\.html$/.test(f) ? "text/html; charset=utf-8" : "application/octet-stream", body: fs.readFileSync(f) });
    }
    if (/firebasejs\/[\d.]+\/firebase-app-compat\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebasejs\/[\d.]+\/firebase-[a-z-]+-compat\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: "" });
    if (/xlsx(\.full)?\.min\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: "window.XLSX={utils:{},read(){return{SheetNames:[],Sheets:{}}},writeFile(){}};" });
    if (/fonts\.(googleapis|gstatic)\.com/.test(url)) return route.fulfill({ contentType: "text/css", body: "" });
    return route.abort();
  });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  await page.goto(ORIGIN + "index.html#k=" + S.TEAM);
  await page.waitForFunction(() => window.CPFS && document.querySelector(".grpnav"), null, { timeout: 15000 });
  return { page, ctx, S, errors };
}
const grupuri = page => page.$$eval(".grpnav [data-g]", b => b.map(x => x.textContent.trim()));

before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });

test("barmanul fără cod vede doar Disponibilitatea și nu primește fișa", async () => {
  const { page, ctx, S, errors } = await open(BARMAN, { [`echipe/TESTTESTTESTTESTTEST1234/coduri/ABC234`]: { nume: "Ana", pana: viitor() } });
  assert.equal(await page.evaluate(() => window.CPFS.acces), false);
  assert.deepEqual(await grupuri(page), ["Disponibilitate"]);
  assert.equal(await page.evaluate(() => document.getElementById("events-data").textContent), "null");
  await page.waitForSelector("#acIn");
  assert.ok(await page.$(".disp-cal"), "calendarul de disponibilitate lipsește");
  assert.equal(await page.$('[data-dv="fb"]'), null, "feedbackul nu trebuie să apară fără cod");
  // își marchează o zi: se salvează doar la el
  await page.click(".disp-d:not([disabled]) >> nth=3");
  await page.waitForFunction(() => window.__WRITES.some(w => /\/disp\/uid-ana$/.test(w.path)));
  // scrie codul (cu litere mici și spațiu): îl ia pe telefonul lui și se leagă
  await page.fill("#acIn", "abc 234");
  // o actualizare a echipei redesenează ecranul: codul scris nu se pierde
  await page.evaluate(B => firebase.firestore().doc(B + "/disp/uid-alt").set({ name: "Alt", days: {} }), S.B); await page.waitForTimeout(150);
  await page.evaluate(() => { document.getElementById("accesCod").dataset.vechi = "1"; });
  await page.click('.disp-d:not([disabled]) >> nth=5'); await page.waitForFunction(() => !document.getElementById("accesCod").dataset.vechi);
  assert.equal(await page.inputValue("#acIn"), "abc 234");
  // pagina se reîncarcă la 0,6 s după salvare: scrierile se citesc în aceeași clipă în care apar
  const [scrieri] = await Promise.all([
    page.waitForFunction(() => window.__WRITES.some(w => /\/acces\/uid-ana$/.test(w.path)) && JSON.stringify(window.__WRITES)),
    page.click("#acF button")]);
  const W = JSON.parse(await scrieri.jsonValue());
  assert.ok(!W.some(w => /\/coduri\//.test(w.path)), "barmanul nu scrie în coduri");
  assert.equal(W.find(w => /\/acces\/uid-ana$/.test(w.path)).data.cod, "ABC234");
  assert.ok(!W.some(w => w.path.startsWith(S.B + "/config")), "barmanul nu scrie în fișă");
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("cu un cod valabil, barmanul vede aplicația întreagă până luni", async () => {
  const B = "echipe/TESTTESTTESTTESTTEST1234";
  const { page, ctx, errors } = await open(BARMAN, {
    [`${B}/coduri/ABC234`]: { pana: viitor() },
    [`${B}/acces/uid-ana`]: { cod: "ABC234", nume: "Ana" },
    [`${B}/oameni/uid-ana`]: { name: "Ana", proc: { ok: { cod: "ABC234", v: 1 } } },   // procedurile, deja confirmate
  });
  assert.equal(await page.evaluate(() => window.CPFS.acces), true);
  const g = await grupuri(page);
  assert.ok(g.includes("Evenimentul") && g.includes("Disponibilitate"), g.join(","));
  assert.notEqual(await page.evaluate(() => document.getElementById("events-data").textContent), "null");
  await page.$eval('.grpnav [data-g="echipa"]', b => b.click());
  await page.waitForSelector(".ac-ok");
  assert.match(await page.textContent(".ac-ok"), /Ai acces la aplicație până/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("codul expirat nu mai dă acces", async () => {
  const B = "echipe/TESTTESTTESTTESTTEST1234";
  const { page, ctx } = await open(BARMAN, {
    [`${B}/coduri/ABC234`]: { pana: new Date(Date.now() - 36e5).toISOString() },
    [`${B}/acces/uid-ana`]: { cod: "ABC234", nume: "Ana" },
  });
  assert.equal(await page.evaluate(() => window.CPFS.acces), false);
  assert.deepEqual(await grupuri(page), ["Disponibilitate"]);
  await ctx.close();
});

test("Paul face codul săptămânii, îl schimbă și îl oprește", async () => {
  const { page, ctx, S, errors } = await open({}, { [`echipe/TESTTESTTESTTESTTEST1234/acces/uid-ana`]: { cod: "X", nume: "Ana" } });
  const coduri = () => page.evaluate(B => [...window.__STORE.entries()].filter(([k]) => k.startsWith(B + "/coduri/")), S.B);
  await page.evaluate(() => window.__go("echipa"));
  await page.click('[data-acnou]');
  await page.waitForSelector(".ac-big");
  let c = await coduri();
  assert.equal(c.length, 1);
  const id1 = c[0][0].split("/").pop();
  assert.match(id1, /^[A-HJKMNP-Z2-9]{6}$/);
  const pana = new Date(c[0][1].pana);
  assert.equal(pana.getDay(), 1, "codul trebuie să meargă până luni");
  assert.equal(pana.getHours(), 23);
  assert.ok(pana > new Date() && pana - new Date() <= 22 * 864e5);
  assert.equal(await page.textContent(".ac-big"), id1);
  // același mesaj pentru toți; butoane de WhatsApp doar pentru cei cu telefon (aici nu are nimeni)
  assert.ok(await page.$("[data-accopy]"));
  // schimbă codul: rămâne unul singur, nou
  await page.click('[data-acnou]');
  await page.waitForFunction(id => document.querySelector(".ac-big") && document.querySelector(".ac-big").textContent !== id, id1);
  c = await coduri();
  assert.equal(c.length, 1);
  assert.notEqual(c[0][0].split("/").pop(), id1);
  await page.click("[data-acstop]");
  await page.click("[data-acstop]");
  await page.waitForFunction(B => ![...window.__STORE.keys()].some(k => k.startsWith(B + "/coduri/")), S.B);
  await page.waitForSelector('[data-acnou]');
  assert.deepEqual(errors, []);
  await ctx.close();
});
