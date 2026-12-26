const { _electron, chromium } = require("playwright"), fs = require("fs"), assert = require("assert"), os = require("os"), path = require("path");
const TEAM = require("../../tests/date-test.js").seed().TEAM;
const start = async env => { const UD = fs.mkdtempSync(os.tmpdir() + "/ud"); const a = await _electron.launch({ executablePath: "node_modules/electron/dist/electron", args: ["--no-sandbox", "test/main.js"], env: { ...process.env, UD, ...env } }); return { a, UD }; };
const wait = async (f, t = 15000) => { const e = Date.now() + t; for (;;) { const v = await f(); if (v) return v; if (Date.now() > e) throw Error("timeout " + f); await new Promise(r => setTimeout(r, 150)); } };
const opened = a => a.evaluate(() => global.opened);
async function browserFlow(url, seen) { // pagina mac.html într-un Chromium adevărat, cu Google simulat
  const b = await chromium.launch(), p = await b.newPage(); await p.addInitScript(k => { try { localStorage.setItem("cp-team", k) } catch (e) {} }, TEAM);
  await p.route(/^https:/, r => { const u = r.request().url();
    if (/mac\.html/.test(u)) return r.fulfill({ contentType: "text/html", body: fs.readFileSync("../mac.html") });
    if (/app-compat/.test(u)) return r.fulfill({ contentType: "text/javascript", body: `(()=>{const auth=()=>({setPersistence:async()=>{},signInWithPopup:async()=>({credential:{idToken:"IDT",accessToken:"ACT"}})});const f={initializeApp:()=>({auth}),auth:{Auth:{Persistence:{NONE:"none"}},GoogleAuthProvider:function(){this.setCustomParameters=()=>{}}}};window.firebase=f})()` });
    if (/gsi/.test(u)) return r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{oauth2:{initTokenClient:c=>({requestAccessToken(){setTimeout(()=>c.callback({access_token:"TOK",expires_in:3599}),10)}})}}}` });
    return r.fulfill({ contentType: "text/javascript", body: "" }); });
  await p.goto(url); await p.click("#b"); await p.waitForURL(/127\.0\.0\.1/); const t = await p.textContent("h1"); await b.close(); return t; }
(async () => {
  const { a, UD } = await start(); const w = await a.firstWindow(); const errs = []; w.on("pageerror", e => errs.push(e.message));
  // prima pornire → fereastra de conectare → browser → înapoi cu codul echipei
  const askw = await wait(() => a.windows().find(x => /ask\.html/.test(x.url()))); await askw.screenshot({ path: "test/s1.png" });
  await askw.click("#g").catch(() => {}); let u = (await wait(async () => (await opened(a)).slice(-1)[0]));
  console.log("handoff:", await browserFlow(u));
  await w.waitForFunction(() => window.CPFS && window.__qr && document.querySelector("nav.grpnav"), null, { timeout: 20000 }); console.log("app loaded", w.url().replace(/k=.*/, "k=…"));
  await wait(() => w.evaluate(k => localStorage.getItem("cp-team") === k, TEAM)); await w.waitForTimeout(1500);
  await w.screenshot({ path: "test/s2.png" });
  const tabs = await w.$$eval("nav.grpnav [data-g]", x => x.map(y => y.textContent)); console.log(tabs);
  const click = l => a.evaluate(({ Menu }, l) => { for (const m of Menu.getApplicationMenu().items) for (const i of (m.submenu ? m.submenu.items : [])) if (i.label === l) return i.click(); }, l);
  for (const [l, sel] of [["Cereri", "#v-contracte"], ["Marfă", ".marfa-n"], ["Bani", "#v-bani"], ["Calendar", "#calRest"], ["Acasă", "#hmQ"]]) { await click(l); await w.waitForSelector(sel, { state: "visible", timeout: 5000 }); } await click("Calendar"); await click("Caută în aplicație"); await w.waitForTimeout(300); assert.equal(await w.evaluate(() => document.activeElement.id), "hmQ"); console.log("meniu ok");
  await click("Eveniment nou"); await w.waitForTimeout(500); console.log("ev nou ruta:", await w.evaluate(() => window.__ev.ruta()));
  // prompt
  const pr = w.evaluate(() => prompt("Numele tău:", "Paul")); const pw = await wait(() => a.windows().find(x => /ask\.html/.test(x.url()))); await pw.fill("#i", "Ana"); await pw.click("#ok").catch(() => {}); assert.equal(await pr, "Ana"); console.log("prompt ok");
  // token Google
  const cid = "924422421135-vt8hpctl4v8fh9tqbc5mp8g8jch5jeln.apps.googleusercontent.com";
  await w.evaluate(cid => { window.R = []; const t = google.accounts.oauth2.initTokenClient({ client_id: cid, scope: "https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/calendar.events", callback: r => R.push(r), error_callback: e => R.push(e) }); const b = document.createElement("button"); b.id = "zz"; b.style = "position:fixed;top:0;left:0;z-index:999999"; b.textContent = "zz"; b.onclick = () => t.requestAccessToken({}); document.body.append(b); }, cid);
  let n = (await opened(a)).length; await w.click("#zz"); u = await wait(async () => { const o = await opened(a); return o.length > n && o.slice(-1)[0]; }); await browserFlow(u); console.log("token:", JSON.stringify(await wait(() => w.evaluate(() => R[0]))));
  // linkuri
  await w.evaluate(() => { window.open("https://wa.me/40700", "_blank"); const W = window.open("", "_blank"); W.document.write("x"); setTimeout(() => { W.location = "https://wa.me/123?text=a"; }, 300); }); await wait(async () => (await opened(a)).some(x => /wa\.me\/123/.test(x))); await w.waitForTimeout(500); console.log("externe ok, ferestre:", a.windows().length);
  // descărcare
  await w.evaluate(() => { const l = document.createElement("a"); l.href = URL.createObjectURL(new Blob(["abc"])); l.download = "comanda.txt"; l.click(); }); await wait(() => fs.existsSync(UD + "/comanda.txt")); await w.waitForTimeout(500); await w.screenshot({ path: "test/s3.png" }); console.log("descarcare ok");
  // fără internet
  await a.evaluate(({ session }) => { global.off = true; return session.defaultSession.clearStorageData({ storages: ["serviceworkers", "cachestorage"] }); }); await click("Reîncarcă"); await wait(() => w.url().includes("offline.html")); await a.evaluate(() => { global.off = false; }); await w.click("button"); await w.waitForFunction(() => window.CPFS, null, { timeout: 15000 }); console.log("offline ok; erori:", errs); await a.close();
  // Firebase adevărat (biblioteca), rețeaua simulată: signInWithPopup trece prin browser
  const r = await start({ REAL: "1" }); const q = await r.a.firstWindow(); const as2 = await wait(() => r.a.windows().find(x => /ask\.html/.test(x.url()))); await as2.fill("#i", "https://paulgeorgescutiberiu-web.github.io/COCKTAIL/#k=" + TEAM); await as2.click("#ok").catch(() => {});
  await wait(() => q.evaluate(() => window.firebase && firebase.apps.length && document.readyState === "complete").catch(() => 0));
  await q.evaluate(() => { window.E = ""; const b = document.createElement("button"); b.id = "zz"; b.style = "position:fixed;top:0;left:0;z-index:2147483647"; b.onclick = () => firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(e => { E = e.code || String(e); }); document.body.append(b); b.click(); });
  u = await wait(async () => (await opened(r.a))[0]); await browserFlow(u); await wait(() => q.evaluate(() => E)); console.log("firebase real:", await q.evaluate(() => E), (await r.a.evaluate(() => global.idt)).filter(x => /signInWithIdp/.test(x)).map(x => x.slice(0, 130))); await r.a.close();
})().catch(e => { console.error("FAIL", e); process.exit(1); });
