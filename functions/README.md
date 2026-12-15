# Funcțiile Firebase

**Cel mai simplu:** dublu-clic pe `Porneste-functiile.command` (în folderul aplicației, pe Mac). Te conectează la Google, îți cere cele 3 chei (le lipești doar în Terminal) și publică tot. Proiectul trebuie să fie înainte pe planul Blaze.

Funcțiile:
- `meniuPersonalizat` – meniul unui eveniment pe tema lui, cu Claude Opus 5.5 (`meniu.js`); o poate chema doar Paul, din aplicație. Secret: `ANTHROPIC_API_KEY` (platform.claude.com → API keys; se plătește separat de abonamentul Claude);
- `postariProgramate` – la 10 minute trimite la Make postările programate din aplicație (`social.js`);
- `backupSaptamanal` – în fiecare duminică la 03:15: toată baza de date în Firebase Storage (emailul cu atașament e oprit cât timp `EMAIL = false`; copia din afara Firebase o face aplicația, „Backup în Google Drive”, amintit la Azi o dată pe săptămână) (`backup/firestore/`, ultimele 12); în prima duminică din lună și o arhivă a codului de pe GitHub (`backup/github/`, ultimele 6). Logica: `backup.js`. Restaurare: `tools/restaurare-firebase.js` (doar cu Claude alături). Ca să ruleze imediat, nu doar duminică: Google Cloud Console → Cloud Scheduler → `backupSaptamanal` → **Force run**. Pentru partea de Storage: Firebase Console → Storage → **Get started** (o singură dată); fără el, emailul tot vine.
- `rezumatLuni` – **OPRIT din dec. 2026** (`const EMAIL = false` în `index.js`; rezumatul e în aplicație, la Azi și Săptămâna). Era emailul „Săptămâna ta”, lunea la 07:20 (`rezumat.js`, cu același calcul ca aplicația din `cp-core.js`, copiat automat din `src/` la publicare). Secrete: `GMAIL_USER`, `GMAIL_APP_PASSWORD`.

## Publicarea, de pe Mac
Dublu-clic pe `Porneste-functiile.command` (prima dată: Node.js 22 și `npm install -g firebase-tools`).
Sau din Terminal, în folderul aplicației: `firebase deploy --only functions --force`
(`--force` șterge singur funcțiile scoase din cod, de exemplu `sofiaLive`).

Sofia (asistentul vocal) a fost scoasă în dec. 2026, împreună cu funcția `sofiaLive`. Secretul `GEMINI_API_KEY` nu mai e folosit;
îl poți șterge din Google Cloud → Secret Manager.

## Postările programate (Instagram + Facebook)

Funcția `postariProgramate` rulează singură la fiecare 10 minute. Ia postările programate din aplicație
(**Postare → Programează**) care au ajuns la ora lor și le trimite la scenariul din Make („Postare Instagram + Facebook”),
exact ca butonul „Postează acum”. Dacă Make nu răspunde, mai încearcă de două ori, la 10 minute; după aceea
postarea apare în aplicație cu **Nu a mers** și butonul **Reîncearcă**.

Se publică împreună cu celelalte funcții, cu aceeași comandă (`firebase deploy --only functions`). Prima dată, Firebase poate cere
să activeze **Cloud Scheduler**: răspunzi **y**.

Înainte, pune în Firebase Console → Firestore → **Rules** regulile noi din `src/reguli-firestore.txt`
(`socialCoada`, `socialPoze`, `socialPostate`); fără ele, aplicația nu poate salva postările programate.

Jurnalul:

```bash
firebase functions:log --only postariProgramate
```

Costul: cam 4.300 de rulări pe lună, în partea gratuită (Cloud Scheduler dă 3 programări gratuite pe cont).
