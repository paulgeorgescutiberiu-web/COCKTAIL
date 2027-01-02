/* Acasă (administrator): primul ecran, căutarea, toate funcțiile, bara de jos, butonul „înapoi”. Pe demo.html (date inventate). */
const { test, before, after } = require("node:test"), assert = require("node:assert/strict"), path = require("path"), { chromium } = require("playwright");
let b;
const DEMO = "file://" + path.join(__dirname, "..", "demo.html");
before(async () => { b = await chromium.launch(); }); after(async () => { if (b) await b.close(); });
async function open(w = 412) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, locale: "ro-RO" }), p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(DEMO); await p.waitForFunction(() => window.__acasa && window.__ev && window.__qr && window.__qr.data().CT.length && window.__qr.data().LEADS.length); await p.waitForTimeout(300);
  return { ctx, p, errors };
}
const caut = async (p, t) => { await p.fill("#hmQ", t); return p.$$eval("#hmRez [data-rz]", L => L.map(x => x.querySelector("b").textContent + " | " + x.querySelector("small").textContent)); };

test("Acasă: e primul ecran, arată evenimentul următor și restanțele; taburile de sus sunt ascunse", async () => {
  const { p, ctx, errors } = await open();
  assert.match(await p.$eval("h1", e => e.textContent), /^Acasă/); assert.equal(await p.isVisible(".grpnav"), false);
  await p.waitForFunction(() => /restanț/.test(document.querySelector('.hm-r[data-hm="rest"]').textContent));
  await p.click("[data-hmev]"); assert.ok(await p.isVisible("#evPasi .do-et")); assert.equal(await p.isVisible("#v-acasa"), false);
  await p.goBack(); assert.ok(await p.isVisible("#hmQ"), "înapoi pe telefon = Acasă");
  /* subsolul nu stă sub bara fixă */
  await p.evaluate(() => scrollTo(0, 1e6)); const j = await p.evaluate(() => [document.getElementById("fbUz").getBoundingClientRect().bottom, document.querySelector(".hm-bar").getBoundingClientRect().top]);
  assert.ok(j[0] <= j[1], j.join()); assert.deepEqual(errors, []); await ctx.close();
});
test("Acasă: căutarea găsește butoane, clienți, telefoane, produse și rețete, fără diacritice", async () => {
  const { p, ctx, errors } = await open();
  assert.ok((await caut(p, "factura")).some(x => /^Adaugă cheltuială/.test(x))); assert.ok((await caut(p, "facturi")).some(x => /^Adaugă încasare/.test(x)));
  assert.match((await caut(p, "gheata"))[0], /^Gheață: \d+/); const i = await caut(p, "IOANA"); assert.ok(i.some(x => /Contract/.test(x)) && i.some(x => /Eveniment/.test(x)));
  assert.ok((await caut(p, "meniu negru")).length); assert.ok((await caut(p, "backup")).length); assert.equal((await caut(p, "zzqq")).length, 0); assert.match(await p.textContent("#hmMsg"), /Nimic găsit/);
  const c = await p.evaluate(() => { const x = window.__qr.data().CT.find(c => c.tel); return { tel: x.tel, id: x.id }; });
  assert.ok((await caut(p, c.tel.replace(/\D/g, "").slice(-7))).some(x => /Contract/.test(x)), "după telefon"); assert.ok(await p.$('#hmRez a[href^="tel:"]'));
  const r = await p.evaluate(() => window.__ev.retete()[0].name); await caut(p, r); await p.click('#hmRez [data-rz]:has-text("Rețetă")'); assert.ok(await p.isVisible("#panel"));
  await p.click("#panel .close"); await p.fill("#hmQ", "cheltuiala"); await p.press("#hmQ", "Enter"); await p.waitForSelector(".bn-form.out");
  assert.deepEqual(errors, []); await ctx.close();
});
test("Acasă: sugestii din 2-3 litere, puține și cu cele potrivite sus; merge și cu o literă greșită", async () => {
  const { p, ctx, errors } = await open();
  for (const [t, r] of [["ret", /^Retur \|/], ["con", /^Contracte \|/], ["st", /^Stoc și comandă/], ["io", /^Ioan/], ["chel", /^Adaugă cheltuială/]]) { const L = await caut(p, t); assert.match(L[0], r, t); assert.ok(L.length <= 6, t + ": " + L.length); }
  await caut(p, "co"); assert.match(await p.textContent("#hmMsg"), /^Primele 6 din \d+/); await p.click("[data-tot]"); assert.ok(await p.$$eval("#hmRez [data-rz]", L => L.length) > 6);
  assert.ok((await caut(p, "con")).length <= 6, "se strânge la loc când scrii");
  await p.click('[data-gr="cl"]'); assert.ok(await p.$$eval("#hmRez [data-rz] small", L => L.length && L.every(x => /Contract|Cerere/.test(x.textContent)))); assert.equal(await p.getAttribute('[data-gr="cl"]', "aria-pressed"), "true");
  await caut(p, "oferta"); assert.equal(await p.$eval("#hmRez mark", e => e.textContent), "Ofertă");
  for (const [t, r] of [["retru", /^Retur/], ["contarct", /^Contract/], ["clendar", /^Calendar/]]) { assert.match((await caut(p, t))[0] || "", r, t); assert.match(await p.textContent("#hmMsg"), /Poate căutai/); }
  assert.deepEqual(errors, []); await ctx.close();
});
test("Căutarea: bani, săptămâni arhivate, notițe, starea contractului, de făcut; fiecare se deschide la locul lui", async () => {
  const { p, ctx, errors } = await open();
  await caut(p, "a"); await p.waitForTimeout(600);
  assert.ok((await caut(p, "nesemnat")).every(x => /Contract.*nesemnat/.test(x)));
  assert.match((await caut(p, "nuci")).join("\n"), /„.*[Nn]uci.*”/, "bucata din notiță");
  const scris = () => p.evaluate(() => window.__FAKE ? window.__FAKE.writes.length : JSON.stringify([...(window.__STORE || [])]).length), inainte = await scris();
  assert.match((await caut(p, "tudor trecut"))[0], /Eveniment trecut/); await p.click('#hmRez [data-rz="0"]'); await p.waitForSelector(".arh-i.hm-arata"); await p.click('[data-bar="acasa"]');
  await caut(p, "a"); await p.waitForTimeout(600); await caut(p, "lamai"); await p.click('#hmRez [data-rz]:has-text("Cheltuială"):last-of-type'); await p.waitForSelector(".bn-row.hm-arata"); await p.click('[data-bar="acasa"]');
  await caut(p, "spalat paharele"); await p.press("#hmQ", "Enter"); await p.waitForSelector("#aziSr .hm-arata"); await p.click('[data-bar="acasa"]');
  await caut(p, "retur ioana"); await p.press("#hmQ", "Enter"); await p.waitForSelector('[data-mode="retur"][aria-selected="true"]'); await p.click('[data-bar="acasa"]');
  await caut(p, "am dat 300 lei pe gheata la metro"); await p.press("#hmQ", "Enter"); await p.waitForSelector(".bn-form.out");
  assert.deepEqual(await p.evaluate(() => [document.querySelector("[data-bf=suma]").value, document.querySelector("[data-bf=nota]").value, document.querySelector('.bn-form [data-bn="cat"].on').textContent]), ["300", "Gheata la metro", "Fructe, gheață"]);
  assert.equal(await scris(), inainte, "căutarea nu salvează nimic singură");
  assert.deepEqual(errors, []); await ctx.close();
});
test("Căutarea: ține minte ce alegi, arată ultimele deschise; ⌘K și săgețile", async () => {
  const { p, ctx, errors } = await open(1200);
  await caut(p, "co"); const al = (await caut(p, "co"))[3]; await p.click('#hmRez [data-rz="3"]'); await p.keyboard.press("Control+k"); assert.equal(await p.evaluate(() => document.activeElement.id), "hmQ");
  assert.match(await p.textContent("#hmRec"), /Deschise recent/); assert.ok(al.startsWith(await p.textContent('[data-rec="0"]')));
  await caut(p, "co"); await p.click('#hmRez [data-rz]:has-text("' + al.split(" | ")[0] + '")'); await p.click('[data-bar="cauta"]'); assert.equal((await caut(p, "co"))[0], al, "ales de două ori = primul");
  await p.press("#hmQ", "ArrowDown"); await p.keyboard.press("ArrowDown"); assert.equal(await p.evaluate(() => document.activeElement.dataset.rz), "1"); await p.keyboard.press("ArrowUp"); await p.keyboard.press("ArrowUp"); assert.equal(await p.evaluate(() => document.activeElement.id), "hmQ");
  assert.deepEqual(errors, []); await ctx.close();
});
test("Acasă: cinci momente, unul deschis o dată; lista completă e închisă; ce e deschis rămâne la întoarcere", async () => {
  const { p, ctx, errors } = await open();
  assert.deepEqual(await p.$$eval("[data-mom] b", L => L.map(x => x.textContent)), ["M-a contactat un client", "Pregătesc evenimentul", "Sunt la eveniment", "S-a terminat evenimentul", "Bani"]);
  assert.equal(await p.$$eval("#hmCorp .hm-i", L => L.filter(x => x.checkVisibility()).length), 0, "nimic de citit până nu alegi");
  for (const [m, n] of [["client", 5], ["preg", 6], ["la", 4], ["gata", 4], ["bani", 4]]) { await p.click(`[data-mom="${m}"]`); assert.equal(await p.$$eval(".hm-ml", L => L.length), 1);
    assert.equal(await p.$$eval(".hm-ml [data-hm]", L => L.length), n); }
  await p.click('.hm-ml [data-hm="chelt"]'); await p.waitForSelector(".bn-form.out"); await p.click('[data-bar="acasa"]'); assert.ok(await p.isVisible('.hm-ml [data-hm="incas"]'));
  await p.click('[data-mom="bani"]'); assert.equal(await p.$(".hm-ml"), null);
  await p.click('[data-mom="gata"]'); await p.click('.hm-ml [data-hm="a-multumiri"]'); assert.ok(await p.isVisible("#v-contracte"));
  assert.deepEqual(errors, []); await ctx.close();
});
test("Acasă: fiecare buton din listă deschide ce spune", async () => {
  const { p, ctx, errors } = await open();
  const ID = await p.$$eval(".hm-toate [data-hm]", L => L.map(x => x.dataset.hm));
  const VAZ = { dosar: "#evPasi", fisa: '[data-mode="fisa"][aria-selected="true"]', incarcare: '[data-mode="incarcare"][aria-selected="true"]', retur: '[data-mode="retur"][aria-selected="true"]', meniupers: ".mp", cal: "#calRest", rest: "#calRest[open]",
    nou: '[data-en="nume"]', defacut: "#aziSr", sezon: "#v-sezon", preia: "[data-calgo], #evView", excel: "#calRest", arhiva: '#evView :text("De fiecare dată când")', chat: ".sp-chat-d[open]", cereri: ".qr-leads", cernou: ".qr-leads input", contracte: "#v-contracte", ctnou: "text=Câmpurile cu", ofpers: ".op-ov",
    oferte: ".of-card", domeniu: "text=Doar alegerea meniului", necesar: "text=Necesar pentru client", recom: "#v-recomandari", total: '[data-mf="total"][aria-selected="true"]', stoc: "#v-stoc", metro: "#v-sapt", premix: '[data-mf="prep"][aria-selected="true"]', consum: '[data-mf="consum"][aria-selected="true"]',
    preturi: '[data-mf="consum"][aria-selected="true"]', incas: ".bn-form.in", chelt: ".bn-form.out", luna: '[data-bn="v"][data-v="luna"][aria-selected="true"]', an: '[data-bn="v"][data-v="an"][aria-selected="true"]', plata: "#v-raport", tarife: "[data-rt]", echipa: "#v-echipa", cod: "[data-accopy],[data-acnou]", proc: "[data-prv]",
    retete: "#v-retete", retnoua: "#panel .editor", qr: "#v-evenimente", postari: "#v-postare", feedback: "#v-echipa", firma: "#v-contracte", backup: "#v-contracte [data-bk]", uz: "#uzBox" };
  assert.ok(ID.length >= 42, String(ID.length)); assert.equal(new Set(ID).size, ID.length);
  for (const id of ID) { assert.ok(VAZ[id], "fără verificare: " + id);
    await p.click(".hm-toate > summary"); await p.click(`.hm-toate [data-hm="${id}"]`);
    await p.waitForSelector(VAZ[id], { timeout: 6000 }).catch(() => assert.fail(id + " nu deschide " + VAZ[id]));
    await p.goto(DEMO); await p.waitForFunction(() => window.__acasa && window.__acasa.on() && window.__qr.data().CT.length); }
  assert.deepEqual(errors, []); await ctx.close();
});
test("Bara de jos: Caută pune cursorul în căutare, Adaugă deschide meniul de pe orice ecran", async () => {
  const { p, ctx, errors } = await open(1200);
  await p.click('[data-bar="cal"]'); assert.ok(await p.isVisible("#calRest")); assert.equal(await p.getAttribute('[data-bar="cal"]', "aria-current"), "page");
  await p.click('[data-bar="cauta"]'); assert.equal(await p.evaluate(() => document.activeElement.id), "hmQ");
  await p.click('[data-bar="cal"]'); await p.click('[data-bar="plus"]'); await p.click('.hm-m [data-hm="incas"]'); await p.waitForSelector(".bn-form.in"); assert.equal(await p.$(".hm-ov"), null);
  assert.deepEqual(errors, []); await ctx.close();
});
