/* Backup-ul datelor din Firebase (Firestore) și al codului de pe GitHub.
   Folosit de funcția programată `backupSaptamanal` din index.js.

   Ce face, în fiecare duminică noaptea:
   1. citește TOATE colecțiile din Firestore (cu subcolecțiile lor) și le pune într-un singur fișier JSON, comprimat (.json.gz);
   2. îl trimite pe email (atașament), la adresa din GMAIL_USER: îl găsești în Gmail căutând „Backup Firebase”;
   3. îl salvează și în Firebase Storage, în folderul backup/firestore/ (se păstrează ultimele 12);
   4. în prima duminică din lună: descarcă tot codul de pe GitHub (arhivă .zip) în Storage, în backup/github/ (se păstrează ultimele 6).
   Un pas care nu merge nu le oprește pe celelalte; emailul spune ce a mers și ce nu.

   Formatul JSON: { creat, proiect, colectii: { "<cale>": { "<id>": { ...câmpuri, "__sub": { "<subcolecție>": {...} } } } } }
   Valorile speciale Firestore se scriu ca obiecte cu "__tip": timestamp, ref, geo, bytes (ca să poată fi refăcute exact). */

const zlib = require("zlib");

function serializeaza(v) {
  if (v === null || v === undefined) return v === undefined ? null : v;
  if (Array.isArray(v)) return v.map(serializeaza);
  if (typeof v !== "object") return v;
  if (typeof v.toDate === "function" && typeof v.seconds === "number") {
    return { __tip: "timestamp", s: v.seconds, ns: v.nanoseconds || 0, iso: v.toDate().toISOString() };
  }
  if (typeof v.path === "string" && v.firestore && typeof v.collection === "function") {
    return { __tip: "ref", cale: v.path };
  }
  if (typeof v.latitude === "number" && typeof v.longitude === "number" && Object.keys(v).length <= 2) {
    return { __tip: "geo", lat: v.latitude, lng: v.longitude };
  }
  if (Buffer.isBuffer(v) || v instanceof Uint8Array) {
    return { __tip: "bytes", b64: Buffer.from(v).toString("base64") };
  }
  const o = {};
  for (const k of Object.keys(v)) o[k] = serializeaza(v[k]);
  return o;
}

/* Citește o colecție (și subcolecțiile fiecărui document), recursiv. */
async function exportColectie(col, numar) {
  const out = {};
  const snap = await col.get();
  for (const d of snap.docs) {
    const date = serializeaza(d.data());
    numar.documente++;
    const subs = await d.ref.listCollections();
    if (subs.length) {
      date.__sub = {};
      for (const s of subs) date.__sub[s.id] = await exportColectie(s, numar);
    }
    out[d.id] = date;
  }
  return out;
}

/* Toată baza de date → obiect + numărători pe colecții. */
async function exportFirestore(db, proiect) {
  const colectii = {};
  const numar = { documente: 0, pe: {} };
  for (const c of await db.listCollections()) {
    const inainte = numar.documente;
    colectii[c.id] = await exportColectie(c, numar);
    numar.pe[c.id] = numar.documente - inainte;
  }
  return { date: { creat: new Date().toISOString(), proiect: proiect || "", colectii }, numar };
}

function comprima(obj) {
  return zlib.gzipSync(Buffer.from(JSON.stringify(obj)), { level: 9 });
}

/* Prima duminică din lună (ora României): ziua lunii ≤ 7. */
function primaDuminicaDinLuna(d) {
  const zi = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Bucharest", day: "numeric" }).format(d));
  return zi <= 7;
}

function dataScurta(d) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Bucharest" }).format(d); // AAAA-LL-ZZ
}

function marime(octeti) {
  return octeti > 1048576 ? (octeti / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(octeti / 1024)) + " KB";
}

/* Șterge fișierele vechi dintr-un folder din Storage, păstrând ultimele `pastreaza`. */
async function curataVechi(bucket, prefix, pastreaza) {
  const [files] = await bucket.getFiles({ prefix });
  files.sort((a, b) => (a.name < b.name ? 1 : -1)); // numele încep cu data → cele mai noi primele
  for (const f of files.slice(pastreaza)) await f.delete().catch(() => {});
}

/* Emailul de confirmare: ce a mers, ce nu, câte documente pe colecție. */
function mesajBackup(r) {
  const rand = (ok, txt) => `<li>${ok ? "✅" : "⚠️"} ${txt}</li>`;
  const col = Object.entries(r.numar.pe || {}).sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `<tr><td style="padding:2px 12px 2px 0">${k}</td><td style="text-align:right">${n}</td></tr>`).join("");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5">
<h2 style="margin:0 0 8px">Backup Firebase · ${r.zi}</h2>
<ul style="padding-left:18px">
${rand(!r.eroareExport, r.eroareExport ? "Exportul datelor NU a mers: " + r.eroareExport : `Date exportate: ${r.numar.documente} documente, ${marime(r.marime || 0)} comprimat`)}
${r.atasat ? rand(true, "Fișierul e atașat la acest email") : rand(false, "Fișierul e prea mare pentru email; e doar în Storage")}
${rand(r.storageOk, r.storageOk ? "Salvat și în Firebase Storage (backup/firestore/, ultimele 12)" : "Storage: " + (r.eroareStorage || "nu a mers"))}
${r.github === undefined ? "" : rand(r.github === true, r.github === true ? "Arhiva codului de pe GitHub salvată în Storage (backup/github/, ultimele 6)" : "Arhiva GitHub: " + r.github)}
</ul>
${col ? `<p style="margin:12px 0 4px"><b>Documente pe colecții</b></p><table style="font-size:14px">${col}</table>` : ""}
<p style="color:#666;font-size:13px;margin-top:16px">Păstrează emailurile acestea. Dacă se pierd date din aplicație, din fișierul atașat se pot reface exact (cu ajutorul lui Claude, din tools/restaurare-firebase.js).</p>
</div>`;
  const subiect = `Backup Firebase ${r.zi}` + (r.eroareExport ? " — EROARE" : ` — ${r.numar.documente} documente`);
  return { subiect, html, text: html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() };
}

module.exports = { serializeaza, exportFirestore, exportColectie, comprima, primaDuminicaDinLuna, dataScurta, marime, curataVechi, mesajBackup };
