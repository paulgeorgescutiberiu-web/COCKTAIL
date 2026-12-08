/* Testul backup-ului Firebase (functions/backup.js) și al restaurării (tools/restaurare-firebase.js).
   Rulare: npm test */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const zlib = require("zlib");
const BK = require("../functions/backup.js");
const R = require("../tools/restaurare-firebase.js");

/* o bază Firestore falsă, cu forma din firebase-admin (listCollections, get, ref, subcolecții) */
function fakeDb(arbore) {
  function col(cale, docs) {
    return {
      id: cale.split("/").pop(),
      get: async () => ({ docs: Object.entries(docs).map(([id, d]) => doc(cale + "/" + id, d)) }),
    };
  }
  function doc(cale, d) {
    const { __sub, ...campuri } = d;
    return {
      id: cale.split("/").pop(),
      data: () => campuri,
      ref: { listCollections: async () => Object.entries(__sub || {}).map(([k, v]) => col(cale + "/" + k, v)) },
    };
  }
  return { listCollections: async () => Object.entries(arbore).map(([k, v]) => col(k, v)) };
}
const ts = { seconds: 1765152000, nanoseconds: 5, toDate() { return new Date(this.seconds * 1000); } };

test("exportul ia toate colecțiile și subcolecțiile, cu valorile speciale păstrate", async () => {
  const db = fakeDb({
    contracte: { a1: { client: "Ana", suma: 1200, data: ts, loc: { latitude: 45.8, longitude: 24.15 } } },
    echipe: { e1: { nume: "CP", __sub: { oameni: { u1: { nume: "Ion" } }, config: { retete: { lista: [1, 2] } } } } },
  });
  const { date, numar } = await BK.exportFirestore(db, "proiect-test");
  assert.equal(numar.documente, 4);
  assert.deepEqual(numar.pe, { contracte: 1, echipe: 3 });
  assert.equal(date.proiect, "proiect-test");
  assert.deepEqual(date.colectii.contracte.a1.data, { __tip: "timestamp", s: 1765152000, ns: 5, iso: "2025-12-08T00:00:00.000Z" });
  assert.deepEqual(date.colectii.contracte.a1.loc, { __tip: "geo", lat: 45.8, lng: 24.15 });
  assert.equal(date.colectii.echipe.e1.__sub.oameni.u1.nume, "Ion");
  const inapoi = JSON.parse(zlib.gunzipSync(BK.comprima(date)).toString());
  assert.deepEqual(inapoi, date);
});

test("restaurarea: din fișier înapoi în documente, cu căile corecte și valorile refăcute", () => {
  const date = { colectii: {
    contracte: { a1: { client: "Ana", data: { __tip: "timestamp", s: 10, ns: 0, iso: "x" } } },
    echipe: { e1: { nume: "CP", __sub: { oameni: { u1: { nume: "Ion" } } } } },
  } };
  const ref = { Timestamp: class { constructor(s, ns) { this.s = s; this.ns = ns; } }, GeoPoint: class {}, ref: c => ({ ref: c }) };
  const docs = R.documente(date, ref);
  assert.deepEqual(docs.map(d => d.cale), ["contracte/a1", "echipe/e1", "echipe/e1/oameni/u1"]);
  assert.equal(docs[0].date.data.s, 10);
  assert.equal(docs[1].date.__sub, undefined);
  assert.deepEqual(R.documente(date, ref, ["echipe"]).map(d => d.cale), ["echipe/e1", "echipe/e1/oameni/u1"]);
});

test("emailul de backup spune clar ce a mers și ce nu", () => {
  const ok = BK.mesajBackup({ zi: "2026-12-13", numar: { documente: 120, pe: { contracte: 80, echipe: 40 } }, marime: 50000, atasat: true, storageOk: true });
  assert.match(ok.subiect, /Backup Firebase 2026-12-13 — 120 documente/);
  assert.match(ok.html, /atașat/);
  const rau = BK.mesajBackup({ zi: "2026-12-13", numar: { documente: 0, pe: {} }, eroareExport: "permisiune", atasat: false, storageOk: false, eroareStorage: "nu există" });
  assert.match(rau.subiect, /EROARE/);
  assert.match(rau.html, /permisiune/);
});

test("prima duminică din lună (pentru arhiva GitHub)", () => {
  assert.equal(BK.primaDuminicaDinLuna(new Date("2026-12-06T02:00:00Z")), true);
  assert.equal(BK.primaDuminicaDinLuna(new Date("2026-12-13T02:00:00Z")), false);
});
