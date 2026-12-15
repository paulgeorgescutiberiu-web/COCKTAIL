/* Funcțiile Firebase ale aplicației. Instalare și publicare: functions/README.md */
const { defineSecret } = require("firebase-functions/params");
const { logger } = require("firebase-functions");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
initializeApp();

/* postariProgramate: la 10 minute publică pe Instagram + Facebook postările programate din aplicație (Postare → Programează).
   Le trimite la webhook-ul Make, ca butonul „Postează acum”. Logica: functions/social.js */
const { onSchedule } = require("firebase-functions/v2/scheduler");
const SOC = require("./social");
exports.postariProgramate = onSchedule({
  schedule: "every 10 minutes",
  timeZone: "Europe/Bucharest",
  region: "europe-west1",
  maxInstances: 1,
  memory: "256MiB",
  timeoutSeconds: 300,
  retryCount: 0,
}, async () => {
  const db = getFirestore(), acum = Date.now();
  const snap = await db.collection("socialCoada").where("cand", "<=", acum).get();
  const toate = snap.docs.map(d => ({ ...d.data(), id: d.id }));
  for (const d of SOC.blocate(toate, acum)) {
    await db.doc(`socialCoada/${d.id}`).update(SOC.BLOCAT).catch(e => logger.warn("postariProgramate: blocat", d.id, e));
    logger.warn("postariProgramate: rămasă pe trimit, marcată ca eroare", d.id);
  }
  const lista = SOC.deTrimis(toate, acum).slice(0, 10);
  for (const d of lista) {
    const ref = db.doc(`socialCoada/${d.id}`);
    // o iau doar dacă nu a luat-o altcineva între timp
    const luat = await db.runTransaction(async t => {
      const x = await t.get(ref);
      if (!x.exists || !["programat", "eroare"].includes(x.data().stare)) return false;
      t.update(ref, { stare: "trimit", trimitLa: Date.now() });
      return true;
    });
    if (!luat) continue;
    const poza = (await db.doc(`socialPoze/${d.id}`).get()).data();
    const rez = await SOC.trimite(d.id, d, poza);
    if (rez.ok) {
      const b = db.batch();
      b.set(db.doc(`socialPostate/${d.id}`), { cand: d.cand, caption: d.caption, mic: d.mic || "", postatLa: Date.now() });
      b.delete(ref);
      b.delete(db.doc(`socialPoze/${d.id}`));
      await b.commit();
      logger.info("postariProgramate: trimis", d.id);
    } else {
      await ref.update(SOC.dupaEroare(d, rez));
      logger.warn("postariProgramate: nu a mers", d.id, rez.err);
    }
  }
});

/* rezumatLuni: emailul „Săptămâna ta”, în fiecare luni la 07:20 (ora României). Logica: functions/rezumat.js
   Secrete: GMAIL_USER (adresa de pe care pleacă și la care vine) și GMAIL_APP_PASSWORD (parola de aplicație Gmail). */
const REZ = require("./rezumat");
const GMAIL_USER = defineSecret("GMAIL_USER");
const GMAIL_APP_PASSWORD = defineSecret("GMAIL_APP_PASSWORD");
/* OPRIT din decembrie 2026, la cererea lui Paul: rezumatul îl are în aplicație (Azi, Săptămâna), iar backup-ul stă în
   Firebase Storage + Drive (butonul din aplicație), fără parolă de Gmail. Ca să le repornești: EMAIL = true, pui
   parola de aplicație (Porneste-functiile.command) și publici funcțiile. */
const EMAIL = false;
if (EMAIL) exports.rezumatLuni = onSchedule({
  schedule: "20 7 * * 1",
  timeZone: "Europe/Bucharest",
  region: "europe-west1",
  maxInstances: 1,
  memory: "256MiB",
  timeoutSeconds: 120,
  retryCount: 1,
  secrets: [GMAIL_USER, GMAIL_APP_PASSWORD],
}, async () => {
  const db = getFirestore();
  const B = await REZ.gasesteEchipa(db);
  if (!B) { logger.warn("rezumatLuni: nu am găsit echipa"); return; }
  const m = REZ.mesaj(await REZ.dateEchipa(db, B), Date.now(), "https://paulgeorgescutiberiu-web.github.io/COCKTAIL/");
  const info = await REZ.trimiteEmail(GMAIL_USER.value().trim(), GMAIL_APP_PASSWORD.value(), "", m);
  logger.info("rezumatLuni: trimis", m.subiect, info.messageId);
});

/* backupSaptamanal: în fiecare duminică la 03:15 (ora României) salvează toată baza de date
   (email cu atașament + Firebase Storage) și, în prima duminică din lună, o arhivă a codului de pe GitHub.
   Logica: functions/backup.js. Secrete: aceleași ca la emailul de luni (GMAIL_USER, GMAIL_APP_PASSWORD). */
const BK = require("./backup");
async function rulareBackup() {
  const acum = new Date();
  const zi = BK.dataScurta(acum);
  const proiect = process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT || "";
  const r = { zi, numar: { documente: 0, pe: {} } };
  let gz = null;
  try {
    const e = await BK.exportFirestore(getFirestore(), proiect);
    r.numar = e.numar;
    gz = BK.comprima(e.date);
    r.marime = gz.length;
  } catch (err) {
    r.eroareExport = String((err && err.message) || err).slice(0, 300);
    logger.error("backup: export", err);
  }
  let bucket = null;
  try {
    const { getStorage } = require("firebase-admin/storage");
    bucket = getStorage().bucket();
    if (gz) {
      await bucket.file(`backup/firestore/${zi}-firestore.json.gz`).save(gz, { contentType: "application/gzip", resumable: false });
      await BK.curataVechi(bucket, "backup/firestore/", 12);
      r.storageOk = true;
    }
  } catch (err) {
    r.eroareStorage = String((err && err.message) || err).slice(0, 200);
    logger.warn("backup: storage", err);
  }
  if (BK.primaDuminicaDinLuna(acum)) {
    try {
      if (!bucket) throw new Error("Storage nu e disponibil");
      const res = await fetch("https://codeload.github.com/paulgeorgescutiberiu-web/COCKTAIL/zip/refs/heads/main");
      if (!res.ok) throw new Error("GitHub a răspuns " + res.status);
      const zip = Buffer.from(await res.arrayBuffer());
      await bucket.file(`backup/github/${zi}-COCKTAIL.zip`).save(zip, { contentType: "application/zip", resumable: false });
      await BK.curataVechi(bucket, "backup/github/", 6);
      r.github = true;
    } catch (err) {
      r.github = String((err && err.message) || err).slice(0, 200);
      logger.warn("backup: github", err);
    }
  }
  if (!EMAIL) {
    if (!r.storageOk) throw new Error("backup: nu s-a salvat în Storage " + (r.eroareExport || r.eroareStorage || ""));
    logger.info("backup: gata (Storage)", r.zi, r.numar && r.numar.documente);
    return r;
  }
  r.atasat = !!gz && gz.length < 18 * 1048576;
  const m = BK.mesajBackup(r);
  const nodemailer = require("nodemailer");
  const user = GMAIL_USER.value().trim();
  const t = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass: String(GMAIL_APP_PASSWORD.value()).replace(/\s+/g, "") } });
  await t.sendMail({
    from: `"Cocktail Philosophy · Backup" <${user}>`, to: user, subject: m.subiect, html: m.html, text: m.text,
    attachments: r.atasat ? [{ filename: `backup-firebase-${zi}.json.gz`, content: gz, contentType: "application/gzip" }] : [],
  });
  logger.info("backup: gata", m.subiect);
  return r;
}
exports.backupSaptamanal = onSchedule({
  schedule: "15 3 * * 0",
  timeZone: "Europe/Bucharest",
  region: "europe-west1",
  maxInstances: 1,
  memory: "1GiB",
  timeoutSeconds: 540,
  retryCount: 1,
  ...(EMAIL ? { secrets: [GMAIL_USER, GMAIL_APP_PASSWORD] } : {}),
}, async () => { await rulareBackup(); });

/* meniuPersonalizat: tema + indicațiile → meniul evenimentului, cu Claude. Logica: functions/meniu.js
   Doar Paul o poate chema. Rezultatul se scrie în echipe/{T}/config/meniu-{cod}, deci ajunge în aplicație și dacă se închide telefonul.
   Secret: ANTHROPIC_API_KEY (platform.claude.com → API keys), pus cu Porneste-functiile.command. */
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const MEN = require("./meniu");
const ANTHROPIC_API_KEY = defineSecret("ANTHROPIC_API_KEY");
exports.meniuPersonalizat = onCall({
  region: "europe-west1", secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 540, memory: "512MiB", maxInstances: 2, cors: true,
}, async req => {
  const t = req.auth && req.auth.token;
  if (!t || t.email !== "paul.georgescu.tiberiu@gmail.com" || t.email_verified !== true) throw new HttpsError("permission-denied", "Doar administratorul poate face meniuri.");
  const c = MEN.cerere(req.data);
  if (c.err) throw new HttpsError("invalid-argument", c.err);
  const ref = getFirestore().doc(`${c.base}/config/meniu-${c.cod}`);
  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const spec = await MEN.genereaza(new Anthropic({ apiKey: ANTHROPIC_API_KEY.value(), maxRetries: 2 }), c);
    const vechi = (await ref.get()).data() || {};
    const vers = [...(vechi.json ? [{ json: vechi.json, at: vechi.at || "" }] : []), ...(vechi.vers || [])].slice(0, 4);
    const json = JSON.stringify(spec);
    if (json.length > 150000) throw new Error("Meniul a ieșit prea mare. Încearcă din nou, cu un desen mai simplu.");
    await ref.set({ json, vers, at: new Date().toISOString(), stare: "gata", err: "", cere: c.cere }, { merge: true });
    return { ok: true };
  } catch (e) {
    logger.warn("meniuPersonalizat", e && e.status, String(e && e.message).slice(0, 300));
    const err = MEN.eroare(e);
    await ref.set({ stare: "eroare", err, cere: c.cere }, { merge: true }).catch(() => {});
    return { ok: false, err };
  }
});
