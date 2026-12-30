/* Protecția datelor (GDPR, 29 dec. 2026): articolul din contract, alegerea despre poze din portal, formularele, pagina de la bar, politicile. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), vm = require("node:vm");
const R = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

/* contractDoc, scos din sursă, fără aplicație */
const src = R("src/contracte.js"), a = src.indexOf("const areGdpr="), b = src.indexOf("async function downloadPDF(");
const S = { bigDate: x => x || "", clauses31: () => [], on: v => v !== false && v !== "false", tvaTxt: c => c.tva === "nu se menționează" ? "" : c.tva || "", PACH_BAR: "Barmani + consumație", sig: null };
vm.createContext(S); vm.runInContext(src.slice(a, b) + ";this.contractDoc=contractDoc", S);
const text = c => JSON.stringify(S.contractDoc(c, { sediu: "", scurt: "" }));

test("contract nou: articolul 10 e protecția datelor, clauzele finale devin 11, poze nealese", () => {
  const t = text({ nume: "TEST", gdpr: true });
  assert.ok(t.includes("10. PROTECȚIA DATELOR") && t.includes("11. CLAUZE FINALE") && t.includes("11.3. Prezentul"));
  assert.ok(!t.includes("[ X ]"));
});
test("contract semnat înainte de GDPR: rămâne ca la semnare", () => {
  for (const c of [{ signedId: "x" }, { portalResp: { signedAt: "2026-11-01" } }, { gdpr: true, faraGdpr: true }]) {
    const t = text(c); assert.ok(!t.includes("PROTECȚIA DATELOR") && t.includes("10. CLAUZE FINALE"));
  }
});
test("alegerea clientului despre poze ajunge în contractul semnat", () => {
  assert.ok(text({ gdpr: true, clientSig: { img: "data:x", foto: "Da" } }).includes("[ X ]  DA            [    ]  NU"));
  assert.ok(text({ gdpr: true, clientSig: { img: "data:x", foto: "Nu" } }).includes("[    ]  DA            [ X ]  NU"));
});
test("portalul nu bifează nimic în locul clientului", () => {
  const p = R("portal.html"); assert.equal((p.match(/name="foto" value="(Da|Nu)"/g) || []).length, 2); assert.ok(!/name="foto"[^>]*checked/.test(p));
});
test("fiecare formular de pe site are nota despre date", () => {
  for (const f of ["index", "corporate", "nunti", "petreceri", "sticlute"]) { const h = R(`site-nou/${f}.html`);
    assert.equal((h.match(/form-gdpr/g) || []).length, (h.match(/<form[^>]*data-lead/g) || []).length, f); }
});
test("pagina de la bar: Analytics pornește pe „refuzat”, înainte de tag, și are bannerul", () => {
  const h = R("bar.html"); assert.ok(h.indexOf('"consent","default"') > 0 && h.indexOf('"consent","default"') < h.indexOf("googletagmanager.com/gtag"));
  assert.ok(h.includes("consimtamant.js") && h.includes("data-cookies"));
});
test("politicile: fără resturi din textul vechi, cu datele firmei la zi", () => {
  const h = R("site-nou/legal.html"); assert.ok(!/studio|Slimnic|J32\/379|\{\{CONTINUT/.test(h)); assert.ok(h.includes("J2015000379326") && h.includes("ANSPDCP"));
});
test("rândurile opționale: TVA, invitații și CNP-ul lipsesc de tot când nu se vor în contract", () => {
  const vechi = text({ nume: "TEST", tva: "fără TVA", pret: "9", moneda: "EURO" });
  assert.ok(vechi.includes("(fără TVA)") && vechi.includes("avans (cu TVA inclus)") && vechi.includes("Număr de invitați minim") && vechi.includes("Cod Numeric Personal"));
  const nou = text({ nume: "TEST", tva: "nu se menționează", c7: false, c8: false, pret: "2500", moneda: "RON", unitate: "TOTAL" });
  assert.ok(nou.includes("2500 RON (TOTAL)") && !/TVA|menționează|invitați minim|Cod Numeric/.test(nou));
});
