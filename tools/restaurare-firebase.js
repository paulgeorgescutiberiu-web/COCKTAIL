#!/usr/bin/env node
/* Restaurarea datelor din Firebase dintr-un backup (fișierul backup-firebase-AAAA-LL-ZZ.json.gz din emailul de duminică).

   Folosește-l DOAR cu Claude alături: scrie peste datele din aplicație.

   1. Verificare (nu scrie nimic, doar spune ce ar reface):
        node tools/restaurare-firebase.js backup-firebase-2026-12-13.json.gz
        node tools/restaurare-firebase.js backup.json.gz --colectii contracte,echipe
   2. Scriere efectivă (după verificare), de pe Mac, cu contul Google al proiectului:
        gcloud auth application-default login
        node tools/restaurare-firebase.js backup.json.gz --colectii contracte --scrie
   Documentele din backup se scriu peste cele cu același ID; cele care nu sunt în backup rămân neatinse. */
const fs = require("fs");
const zlib = require("zlib");
const path = require("path");

function refa(v, F) {
  if (v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map(x => refa(x, F));
  if (v.__tip === "timestamp") return new F.Timestamp(v.s, v.ns || 0);
  if (v.__tip === "geo") return new F.GeoPoint(v.lat, v.lng);
  if (v.__tip === "ref") return F.ref(v.cale);
  if (v.__tip === "bytes") return Buffer.from(v.b64, "base64");
  const o = {};
  for (const k of Object.keys(v)) o[k] = refa(v[k], F);
  return o;
}

/* Lista plată de documente {cale, date} din backup, eventual doar pentru unele colecții de sus. */
function documente(backup, F, colectii) {
  const out = [];
  function mergi(cale, docs) {
    for (const id of Object.keys(docs).sort()) {
      const { __sub, ...campuri } = docs[id];
      out.push({ cale: cale + "/" + id, date: refa(campuri, F) });
      for (const s of Object.keys(__sub || {}).sort()) mergi(cale + "/" + id + "/" + s, __sub[s]);
    }
  }
  for (const c of Object.keys(backup.colectii || {}).sort()) {
    if (colectii && colectii.length && !colectii.includes(c)) continue;
    mergi(c, backup.colectii[c]);
  }
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  const fisier = args.find(a => !a.startsWith("--"));
  if (!fisier) { console.log("Folosire: node tools/restaurare-firebase.js <backup.json.gz> [--colectii a,b] [--scrie]"); process.exit(1); }
  const iCol = args.indexOf("--colectii");
  const colectii = iCol > -1 ? String(args[iCol + 1] || "").split(",").map(s => s.trim()).filter(Boolean) : null;
  const scrie = args.includes("--scrie");
  let buf = fs.readFileSync(fisier);
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = zlib.gunzipSync(buf);
  const backup = JSON.parse(buf.toString("utf8"));
  console.log(`Backup din ${backup.creat} (proiect ${backup.proiect || "?"})`);

  const admin = require(path.join(__dirname, "..", "functions", "node_modules", "firebase-admin"));
  const { Timestamp, GeoPoint, getFirestore } = require(path.join(__dirname, "..", "functions", "node_modules", "firebase-admin", "lib", "firestore"));
  let db = null;
  if (scrie) {
    admin.initializeApp({ projectId: backup.proiect || "cocktail-philosophy-dc34b" });
    db = getFirestore();
  }
  const F = { Timestamp, GeoPoint, ref: c => (db ? db.doc(c) : { cale: c }) };
  const docs = documente(backup, F, colectii);
  const pe = {};
  docs.forEach(d => { const c = d.cale.split("/")[0]; pe[c] = (pe[c] || 0) + 1; });
  console.table(pe);
  if (!scrie) { console.log(`Verificare: ${docs.length} documente. Nimic scris. Adaugă --scrie ca să le refaci.`); return; }
  for (let i = 0; i < docs.length; i += 400) {
    const b = db.batch();
    docs.slice(i, i + 400).forEach(d => b.set(db.doc(d.cale), d.date));
    await b.commit();
    console.log(`Scrise ${Math.min(i + 400, docs.length)} / ${docs.length}`);
  }
  console.log("Gata.");
}

module.exports = { documente, refa };
if (require.main === module) main().catch(e => { console.error(e.message || e); process.exit(1); });
