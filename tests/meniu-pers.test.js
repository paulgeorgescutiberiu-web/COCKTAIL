/* Meniul personalizat: din Fișa evenimentului, cu serverul Claude simulat, până la PDF. Rulare: npm test */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { seed } = require("./date-test.js");
const MEN = require("../functions/meniu.js");
const ROOT = path.join(__dirname, ".."), ORIGIN = "https://app.test/", FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
const PDFMAKE = process.env.PDFMAKE || "";   // folderul pdfmake/build, pentru verificarea PDF-ului pe calculator
const SPEC = { titlu: "Ana & Dan", subtitlu: "nuntă la malul mării", data: "15 decembrie · Sibiu", citat: "Dragostea se servește rece, cu multă gheață", nota: "Shot-uri? Întrebați la bar!", font: "greatvibes",
  culori: { fundal: "#F4FAFB", text: "#1F4E5F", accent: "#F2D98B", banda: "#12384A", signature: "#C2862D", zero: "#4E9CA8" },
  ilustratie_svg: `<svg viewBox="0 0 100 100"><script>window.__RAU=1</script><image href="https://rau.example/x.png"/><path onclick="window.__RAU=1" d="M50 18c18 0 34 14 36 38l-28 26h-16L14 56c2-24 18-38 36-38z" fill="#F2D98B" stroke="#C2862D" stroke-width="1.5"/><g fill="none" stroke="#C2862D" stroke-width="1.2" stroke-linecap="round"><path d="M50 18v62M50 80L34 22M50 80L66 22M48 80L20 36M52 80L80 36"/></g><path d="M8 92q7-6 14 0t14 0t14 0t14 0t14 0t14 0" fill="none" stroke="#4E9CA8" stroke-width="2" stroke-linecap="round"/></svg>`,
  ornament_svg: `<svg viewBox="0 0 60 60"><path d="M4 30q7-6 14 0t14 0t14 0" fill="none" stroke="#4E9CA8" stroke-width="2"/></svg>`, imagine: 1,
  cocktailuri: [{ id: "platon", nume: "Briza Mării", ingrediente: "gin, lămâie, aloe vera, grapefruit, cimbrișor" }], extra: [{ nume: "Münich Mule", ingrediente: "gin, lime, bere de ghimbir", alcool: true }], explicatie: "Temă marină." };
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });
async function open(S, server) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block", acceptDownloads: true });
  await ctx.addInitScript(s => { window.__SEED = s; try { localStorage.setItem("cp-name", "Test"); } catch (e) {} }, { docs: S.docs, user: S.user });
  await ctx.route("**/*", async r => { const u = r.request().url();
    if (u.startsWith(ORIGIN)) { const f = path.join(ROOT, decodeURIComponent(new URL(u).pathname.slice(1)) || "index.html");
      return fs.existsSync(f) ? r.fulfill({ contentType: /html$/.test(f) ? "text/html; charset=utf-8" : "application/octet-stream", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); }
    if (/firebase-app-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebase-[a-z-]+-compat\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: "" });
    if (/meniuPersonalizat$/.test(u)) return server ? server(r, p) : r.abort();
    if (PDFMAKE && /pdfmake@/.test(u)) return r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(PDFMAKE, path.basename(u))) });
    if (PDFMAKE && /qrcode\.min\.js/.test(u)) return r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(PDFMAKE, "../../qrcode-generator/qrcode.js")) });
    if (/fonts\./.test(u)) return r.fulfill({ contentType: "text/css", body: "" });
    return r.abort(); });
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(ORIGIN + "index.html#k=" + S.TEAM);
  await p.waitForFunction(() => window.CPFS && window.__ev && window.__cer && window.__qr, null, { timeout: 15000 });
  await p.waitForTimeout(500);
  return { p, ctx, errors };
}
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAFCAYAAAB8ZH1oAAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC", "base64");
/* serverul simulat: aceeași verificare ca functions/meniu.js, apoi scrie în baza de date, ca funcția adevărată */
const server = (S, cereri) => async (r, p) => {
  if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
  const c = MEN.cerere(r.request().postDataJSON().data); cereri.push(c); assert.equal(c.err, undefined);
  await p.evaluate(([k, v]) => firebase.firestore().doc(k).set(v, { merge: true }), [`${c.base}/config/meniu-${c.cod}`, { json: JSON.stringify(SPEC), stare: "gata", err: "", cere: c.cere, at: "2026-12-15", vers: cereri.length > 1 ? [{ json: JSON.stringify({ ...SPEC, titlu: "Vechi" }), at: "x" }] : [] }]);
  return r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ result: { ok: true } }) });
};

test("tema încărcată + indicațiile ajung la Claude, iar meniul apare în fișă, cu cocktailurile evenimentului", async () => {
  const S = seed(), cereri = []; const { p, ctx, errors } = await open(S, server(S, cereri));
  await p.evaluate(() => window.__go("ev:e1:fisa"));
  await p.setInputFiles("[data-mpfis]", { name: "logo.png", mimeType: "image/png", buffer: PNG });
  await p.waitForSelector(".mp-f .ev-chip");
  await p.fill("[data-mptxt]", "Tema mării, albastru și auriu");
  await p.click('[data-mpb="fa"]');
  await p.waitForSelector(".mp-pg svg");
  assert.equal(cereri.length, 1);
  assert.equal(cereri[0].indicatii, "Tema mării, albastru și auriu"); assert.equal(cereri[0].fisiere.length, 1); assert.equal(cereri[0].cocktailuri.length, 18);
  assert.match(cereri[0].eveniment, /ANA SI DAN/i);
  const t = await p.$eval(".mp-pg", e => e.textContent);
  for (const x of ["Ana & Dan", "BRIZA MĂRII", "NEGRONI", "MÜNICH MULE", "ZERO-PROOF", "TESLA"]) assert.ok(t.includes(x), x + " lipsește:\n" + t);
  assert.match(await p.$eval(".mp", e => e.innerText), /Briza Mării = Platon/);
  // desenul e curățat: nimic care rulează cod sau aduce ceva de pe internet
  assert.equal(await p.evaluate(() => window.__RAU), undefined);
  assert.equal(await p.$$eval(".mp-pg script, .mp-pg [onclick], .mp-pg image[href^=http]", L => L.length), 0);
  // logo-ul încărcat ajunge pe copertă
  await p.waitForSelector(".mp-pg image");
  // culoarea aleasă prea deschisă pentru fundal e corectată
  const acc = await p.evaluate(() => [...document.querySelectorAll(".mp-pg text")].find(x => x.textContent === "NEGRONI").getAttribute("fill"));
  assert.notEqual(acc, "#F2D98B");
  // nimic nu iese din pagină
  const afara = await p.evaluate(() => [...document.querySelectorAll(".mp-pg svg")].flatMap(s => { const b = s.getBoundingClientRect(); return [...s.querySelectorAll("text")].filter(t => { const r = t.getBoundingClientRect(); return r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1; }).map(t => t.textContent); }));
  assert.deepEqual(afara, []);
  // textele se schimbă și fără Claude
  await p.click('[data-mpb="ed"]'); await p.fill('[data-mpf="titlu"]', "Ana și Dan"); await p.click('[data-mpb="salv"]');
  await p.waitForFunction(() => document.querySelector(".mp-pg").textContent.includes("Ana și Dan"));
  assert.equal(cereri.length, 1);
  // a doua cerere pleacă de la varianta de acum; „Varianta dinainte” o aduce înapoi
  await p.fill("[data-mptxt]", "fundal mai deschis"); await p.click('[data-mpb="schimba"]');
  await p.waitForSelector('[data-mpb="inapoi"]');
  assert.match(cereri[1].anterior, /Ana și Dan/);
  await p.click('[data-mpb="inapoi"]'); await p.waitForFunction(() => document.querySelector(".mp-pg").textContent.includes("Vechi"));
  if (PDFMAKE) for (const tip of ["tipar", "client"]) {
    const [d] = await Promise.all([p.waitForEvent("download"), p.click(`[data-mpb="${tip}"]`)]); await d.saveAs(`/tmp/meniu-${tip}.pdf`); await p.waitForTimeout(300); }
  if (process.env.MP_SHOT) await p.locator(".mp").screenshot({ path: process.env.MP_SHOT });
  assert.deepEqual(errors, []); await ctx.close();
});

test("serverul nepornit: mesaj clar, indicațiile rămân scrise", async () => {
  const S = seed(), { p, ctx, errors } = await open(S);
  await p.evaluate(() => window.__go("ev:e1:fisa"));
  await p.click('[data-mpb="fa"]'); await p.waitForFunction(() => /câteva cuvinte despre temă/.test(document.querySelector(".mp").innerText));
  await p.fill("[data-mptxt]", "retro"); await p.click('[data-mpb="fa"]');
  await p.waitForFunction(() => /Porneste-functiile/.test(document.querySelector(".mp").innerText));
  assert.equal(await p.$eval("[data-mptxt]", e => e.value), "retro");
  assert.deepEqual(errors, []); await ctx.close();
});

test("barmanul vede meniul, dar nu îl poate schimba", async () => {
  const S = seed(); S.user = { uid: "uid-b", email: null, isAnonymous: true };
  S.docs[`${S.B}/acces/uid-b`] = { cod: "1234" }; S.docs[`${S.B}/coduri/1234`] = { pana: new Date(Date.now() + 864e5).toISOString() };
  const { p, ctx, errors } = await open(S);
  const cod = await p.evaluate(() => { const e = window.__cp.evd(), D = window.__cp.parseAOA(e.aoa, e.fileName); return window.__qr.code(D.events[0], D); });
  await p.evaluate(([k, v]) => firebase.firestore().doc(k).set(v), [`${S.B}/config/meniu-${cod}`, { json: JSON.stringify({ ...SPEC, imagine: 0 }), stare: "gata" }]);
  await p.click('.ev-trow[data-r="e1"]');
  await p.waitForSelector(".mp-pg svg");
  assert.deepEqual(await p.$$eval("[data-mpb]", b => b.map(x => x.dataset.mpb)), ["client"]);
  assert.equal(await p.$("[data-mptxt]"), null);
  assert.deepEqual(errors, []); await ctx.close();
});

test("serverul: cere modelul și forma potrivită, refuză cererile greșite, erorile sunt pe înțeles", async () => {
  let dat; const client = { messages: { stream: o => { dat = o; return { finalMessage: async () => ({ stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" }, { type: "text", text: JSON.stringify(SPEC) }] }) }; } } };
  const c = MEN.cerere({ base: "echipe/TESTTESTTESTTESTTEST1234", cod: "ct-c1", cere: "1", indicatii: "retro", cocktailuri: [{ id: "platon", nume: "Platon" }], fisiere: [{ tip: "application/pdf", data: "QQ==" }, { tip: "text/html", data: "QQ==" }] });
  assert.equal(c.fisiere.length, 1);
  assert.equal((await MEN.genereaza(client, c)).titlu, "Ana & Dan");
  assert.equal(dat.model, "claude-opus-5-5"); assert.equal(dat.output_config.format.type, "json_schema"); assert.equal(dat.messages[0].content[0].type, "document");
  assert.ok(MEN.cerere({ base: "echipe/../x", cod: "a" }).err); assert.ok(MEN.cerere({ base: c.base, cod: "a/b" }).err);
  assert.match(MEN.eroare({ status: 401 }), /Cheia/); assert.match(MEN.eroare({ status: 400, message: "Your credit balance is too low" }), /credit/);
  await assert.rejects(MEN.genereaza({ messages: { stream: () => ({ finalMessage: async () => ({ stop_reason: "max_tokens", content: [] }) }) } }, c), /prea lung/);
});
