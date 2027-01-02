/* Motorul căutării (src/cautare.js), fără ecran. */
const { test } = require("node:test"), assert = require("node:assert/strict"), Q = require("../src/cautare.js");
const AZI = "2027-01-02";   // sâmbătă
const ok = (t, z) => { const p = Q.perioada(t, AZI); return !!p && p.ok(z); };
test("datele și perioadele", () => {
  for (const [t, da, nu] of [["13 feb", "2027-02-13", "2027-02-14"], ["corona 13.02", "2026-02-13", "2027-03-13"], ["13.02.2027", "2027-02-13", "2026-02-13"], ["13 februarie 2026", "2026-02-13", "2027-02-13"], ["azi", AZI, "2027-01-03"], ["mâine", "2027-01-03", AZI], ["ieri", "2027-01-01", AZI],
    ["weekend", "2027-01-03", "2027-01-08"], ["weekendul viitor", "2027-01-08", "2027-01-02"], ["săptămâna viitoare", "2027-01-04", "2027-01-03"], ["luna trecută", "2026-12-31", "2027-01-01"], ["luna viitoare", "2027-02-28", "2027-03-01"], ["anul trecut", "2026-05-05", "2027-05-05"], ["nunti iunie", "2027-06-12", "2027-07-01"], ["mai", "2027-05-01", "2027-03-01"]])
    { assert.ok(ok(t, da), t + " = " + da); assert.ok(!ok(t, nu), t + " nu e " + nu); }
  for (const t of ["marti", "mar verde", "32.15", "ioana", "150 persoane"]) assert.equal(Q.perioada(t, AZI), null, t);
  assert.equal(Q.perioada("corona 13 feb", AZI).rest, "corona");
});
test("o literă greșită, nu orice", () => {
  for (const [w, c] of [["retru", "retur"], ["contarct", "contracte"], ["clendar", "calendar"], ["cheltuilala", "cheltuiala"], ["popecsu", "popescu"]]) assert.ok(Q.aproape(w, c), w);
  for (const [w, c] of [["ret", "rat"], ["stoc", "metro"], ["2026", "2027"], ["nunta", "botez"]]) assert.ok(!Q.aproape(w, c), w);
});
test("sumele: doar cu lei sau euro și cu „am dat” / „încasat”", () => {
  assert.deepEqual(Q.suma("am dat 300 lei pe gheață la Metro"), { tip: "out", suma: "300", moneda: "RON", nota: "Gheață la Metro" });
  assert.deepEqual(Q.suma("încasat 1500,50 euro avans Ioana"), { tip: "in", suma: "1500,50", moneda: "EUR", nota: "Avans Ioana" });
  for (const t of ["cheltuieli 2026", "300 lei", "nunta 150 persoane", "am dat 5 leini"]) assert.equal(Q.suma(t), null, t);
});
const L = [{ id: "contracte", key: "f:c", t: "Contracte", k: "client semnat" }, { key: "1", t: "Ioana Popescu", tip: "Contract", s: "Nunta Ioana", z: "2027-02-13", tel: "0722 111 222", n: "Vor trandafiri pe bar" }, { key: "2", t: "Corona", tip: "Eveniment", s: "", z: "2027-02-13" },
  { key: "3", t: "Corona", tip: "Eveniment", s: "", z: "2026-03-01" }, { key: "4", t: "Corona", tip: "Eveniment", s: "", z: "2026-11-01" }, { key: "5", t: "Zefir", tip: "Rețetă", s: "Gin", k: "castravete" }];
const g = (t, ales) => Q.cauta(Q.index(L), t, { azi: AZI, ales }).R.map(x => x.key);
test("ordinea, terminațiile, telefonul, notițele, datele", () => {
  assert.deepEqual(g("cor"), ["2", "4", "3"], "viitorul întâi, apoi cel mai recent"); assert.equal(g("unde e contractul ioanei")[0], "1"); assert.equal(g("contractul lui Popescu")[0], "1");
  for (const t of ["0722111222", "+40 722 111", "1112"]) assert.deepEqual(g(t), ["1"], t);
  assert.deepEqual(g("trandafiri"), ["1"]); assert.deepEqual(g("13 feb").sort(), ["1", "2"]); assert.deepEqual(g("corona 13.02"), ["2"]); assert.deepEqual(g("castravete"), ["5"]); assert.deepEqual(g("zzqq"), []); assert.deepEqual(g("  "), []);
  assert.equal(g("co")[0], "f:c"); assert.equal(g("co", [{ q: "cor", k: "4", n: 2 }])[0], "4", "ce alege de obicei urcă");
});
test("rămâne rapidă la 10.000 de lucruri", () => {
  const M = Array.from({ length: 10000 }, (_, i) => ({ key: "k" + i, t: "Nunta Maria si Andrei " + i, tip: "Contract", s: "sâmbătă, 12 iunie", k: "0722 telefon numar", n: "Vor un bar vesel, muzică live și montaj de la ora 14", z: "2026-06-12" })), I = Q.index(M);
  for (const t of ["nun", "maria andrei 99", "anderi"]) { const a = performance.now(); Q.cauta(I, t, { azi: AZI }); const d = performance.now() - a; console.log(`   ${t}: ${Math.round(d)} ms`); assert.ok(d < 400, t + ": " + d); }
});
