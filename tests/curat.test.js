/* „Începe săptămâna curat”: fișa cu evenimente din săptămâna trecută + evenimente noi → fișa veche în arhivă, cea nouă doar cu ce urmează. */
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

const dmy = d => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

test("fișa cu evenimente trecute: „Începe săptămâna curat” le mută în arhivă și păstrează doar ce urmează", async () => {
  const B = "echipe/TESTTESTTESTTESTTEST1234";
  const fileName = "1_decembrie_2026.app";
  const aoa = [["", "EON SIBIU", "COLT"], ["DATA", dmy(plus(-12)), dmy(plus(3))], ["NR PERSOANE", 300, 80], ["ORA", "19:00", "18:00"], ["GHEATA", 50, 15], ["LIME", 10, 3]];
  const { page, ctx, errors } = await open({}, { [`${B}/config/evenimente`]: { json: JSON.stringify({ fileName, aoa }), at: new Date().toISOString() } });
  await page.evaluate(() => window.__go("evenimente"));
  await page.waitForSelector('[data-gol="curat"]');
  assert.match(await page.textContent(".ev-curat"), /1 eveniment de săptămâna trecută/);
  await page.click('[data-gol="curat"]');
  await page.click('[data-gol="curat"]');
  await page.waitForFunction(B => { const d = window.__STORE.get(B + "/config/evenimente"); return d && JSON.parse(d.json).fileName !== "1_decembrie_2026.app"; }, B);
  const st = await page.evaluate(B => ({ ev: JSON.parse(window.__STORE.get(B + "/config/evenimente").json), arh: window.__STORE.get(B + "/config/arhiva") }), B);
  assert.deepEqual(st.ev.aoa[0], ["", "COLT"]);
  assert.deepEqual(st.ev.aoa.find(r => r[0] === "GHEATA"), ["GHEATA", 15]);
  assert.ok(st.arh && st.arh.list.some(x => x.fileName === fileName), "fișa veche trebuie să fie în Săptămâni anterioare");
  await page.waitForFunction(() => !document.querySelector('[data-gol="curat"]'));
  assert.match(await page.textContent("#evView"), /Colt/i);
  assert.doesNotMatch(await page.textContent("#evView"), /Eon Sibiu/i);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("eveniment nou peste o fișă de săptămâna trecută: implicit începe o săptămână nouă", async () => {
  const B = "echipe/TESTTESTTESTTESTTEST1234";
  const aoa = [["", "EON SIBIU"], ["DATA", dmy(plus(-12))], ["NR PERSOANE", 300], ["GHEATA", 50]];
  const { page, ctx } = await open({}, { [`${B}/config/evenimente`]: { json: JSON.stringify({ fileName: "1_decembrie_2026.app", aoa }), at: new Date().toISOString() } });
  await page.evaluate(() => window.__go("evenimente"));
  await page.waitForSelector('[data-gol="nou"]');
  await page.click('[data-gol="nou"]');
  await page.waitForSelector('input[name=enT]');
  assert.equal(await page.$eval('input[name=enT]:checked', e => e.value), "new");
  await ctx.close();
});
