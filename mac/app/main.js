/* Cocktail Philosophy pentru Mac.
   Fereastra încarcă aplicația publicată pe GitHub Pages, deci are mereu ultima versiune și aceleași date (Firebase) ca telefonul.
   Aici stau doar părțile de Mac: meniul, scurtăturile, descărcările, linkurile externe și conectarea Google.
   Google nu permite conectarea în ferestre încorporate; ea se face în browserul obișnuit (pagina mac.html) și se întoarce pe 127.0.0.1. */
const { app, BrowserWindow, Menu, shell, ipcMain, session, dialog } = require("electron");
const path = require("path"), fs = require("fs"), http = require("http"), crypto = require("crypto");

const ORIGIN = "https://paulgeorgescutiberiu-web.github.io";
const BASE = ORIGIN + "/COCKTAIL/";
const HOME = BASE + "index.html";
const SCOPES = ["https://www.googleapis.com/auth/drive", "https://www.googleapis.com/auth/calendar.events", "https://www.googleapis.com/auth/tasks"];
let win = null, pendingCred = null;

const inApp = u => { try { const x = new URL(u); return x.origin === ORIGIN && x.pathname.startsWith("/COCKTAIL/"); } catch (e) { return false; } };
const external = u => { if (/^(https?|mailto|tel|sms|whatsapp):/i.test(u)) shell.openExternal(u).catch(() => {}); };
const trusted = e => !!e.senderFrame && !e.senderFrame.parent && inApp(e.senderFrame.url);
const teamOf = s => (/(?:^|[#&?]|\s)k=([A-Za-z0-9]{20,})/.exec(String(s || "")) || [])[1] || "";

/* ---------- Fereastra ---------- */
const stateFile = () => path.join(app.getPath("userData"), "fereastra.json");
function readState() { try { return JSON.parse(fs.readFileSync(stateFile(), "utf8")); } catch (e) { return {}; } }
const PREFS = { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true, nodeIntegration: false, plugins: true, spellcheck: false };

function createWindow() {
  const s = readState();
  win = new BrowserWindow({ width: s.width || 1240, height: s.height || 860, x: s.x, y: s.y, minWidth: 420, minHeight: 560,
    backgroundColor: "#0C2C1F", title: "Cocktail Philosophy", webPreferences: PREFS });
  if (s.max) win.maximize();
  win.on("close", () => { try { fs.writeFileSync(stateFile(), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })); } catch (e) {} });
  win.on("closed", () => { win = null; });
  win.webContents.on("did-fail-load", (e, code, desc, url, main) => { if (main && code !== -3 && inApp(url)) win.loadFile(path.join(__dirname, "offline.html")); });
  win.webContents.on("render-process-gone", (e, d) => { if (d.reason !== "clean-exit" && win) win.loadURL(HOME); });
  win.loadURL(HOME);
}
function show() { if (!win) createWindow(); if (win.isMinimized()) win.restore(); win.show(); win.focus(); }

app.on("web-contents-created", (e, wc) => {
  wc.on("will-attach-webview", ev => ev.preventDefault());
  const guard = (ev, url) => {
    if (inApp(url) || url.startsWith("blob:" + ORIGIN) || url === "about:blank") return;
    ev.preventDefault(); external(url);
    const w = BrowserWindow.fromWebContents(wc); if (w && w !== win) setImmediate(() => { if (!w.isDestroyed()) w.close(); });   // fereastra goală pregătită pentru WhatsApp
  };
  wc.on("will-navigate", guard);
  wc.on("will-redirect", (ev, url, inPlace, isMain) => { if (isMain) guard(ev, url); });
  wc.setWindowOpenHandler(({ url }) => {
    if (!url || url === "about:blank" || url.startsWith("blob:" + ORIGIN) || inApp(url))
      return { action: "allow", overrideBrowserWindowOptions: { width: 900, height: 820, title: "Cocktail Philosophy", webPreferences: PREFS } };
    external(url); return { action: "deny" };
  });
});

/* ---------- Descărcări: direct în Descărcări, cu „Arată în Finder” ---------- */
let lastFile = "";
function freePath(name) {
  const dir = app.getPath("downloads"), p = path.parse(path.basename(name || "fisier"));
  let f = path.join(dir, p.base), i = 2; while (fs.existsSync(f)) f = path.join(dir, `${p.name} (${i++})${p.ext}`); return f;
}
function onDownload(e, item) {
  const f = freePath(item.getFilename()); item.setSavePath(f);
  item.once("done", (x, st) => {
    if (st === "completed") { lastFile = f; if (app.dock) app.dock.downloadFinished(f); }
    if (win) win.webContents.send("cp-descarcat", { name: path.basename(f), ok: st === "completed" });
  });
}
ipcMain.on("cp-finder", e => { if (trusted(e) && lastFile) shell.showItemInFolder(lastFile); });

/* ---------- Fereastra mică de întrebare (aplicația folosește prompt(), pe care Electron nu îl are) ---------- */
function ask({ mode, title, text, value }, parent) {
  return new Promise(res => {
    const w = new BrowserWindow({ parent: parent || undefined, modal: !!parent, width: 460, height: mode === "team" ? 330 : 230, resizable: false, minimizable: false, maximizable: false,
      title: title || "Cocktail Philosophy", backgroundColor: "#F6F1E4", show: false, webPreferences: { preload: path.join(__dirname, "ask-preload.js"), contextIsolation: true, sandbox: true } });
    let out = null; const id = w.webContents.id;
    const on = (e, m) => { if (e.sender.id !== id) return; if (m.get) { e.returnValue = { mode, text, value: value || "" }; return; } e.returnValue = null; out = m.value; w.close(); };
    ipcMain.on("cp-ask", on);
    w.once("ready-to-show", () => w.show());
    w.on("closed", () => { ipcMain.removeListener("cp-ask", on); res(out); });
    w.loadFile(path.join(__dirname, "ask.html"));
  });
}
ipcMain.on("cp-prompt", (e, m) => {
  if (!trusted(e)) { e.returnValue = null; return; }
  ask({ mode: "text", text: String(m.text || ""), value: String(m.value || "") }, BrowserWindow.fromWebContents(e.sender)).then(v => { e.returnValue = v; });
});

/* ---------- Conectarea Google, prin browserul obișnuit ---------- */
let flow = null; const tokens = new Map();
function google({ kind, scope, hint, cid }) {
  if (flow) flow.stop("popup_closed");
  return new Promise((res, rej) => {
    const state = crypto.randomBytes(24).toString("hex"); let timer;
    const srv = http.createServer((q, r) => {
      const no = c => { r.writeHead(c); r.end(); };
      if (q.method !== "POST" || q.url !== "/gata") return no(404);
      if (q.headers.origin !== ORIGIN && q.headers.origin !== "null") return no(403);   // dovada adevărată e „state”
      let b = ""; q.on("data", d => { b += d; if (b.length > 65536) q.destroy(); });
      q.on("end", () => {
        const p = new URLSearchParams(b), s = Buffer.from(p.get("state") || "");
        if (s.length !== state.length || !crypto.timingSafeEqual(s, Buffer.from(state))) return no(403);
        r.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", Connection: "close" });
        r.end(`<!doctype html><meta charset="utf-8"><title>Gata</title><body style="font:18px -apple-system,sans-serif;background:#0C2C1F;color:#F6F1E4;display:grid;place-content:center;height:100vh;margin:0;text-align:center"><h1 style="color:#E2B64A">${p.get("error") ? "Conectarea nu a reușit" : "Gata, ești conectat"}</h1><p>Poți închide pagina și te poți întoarce în aplicație.</p>`);
        const out = Object.fromEntries(p); delete out.state; stop(); show(); app.focus({ steal: true });
        out.error ? rej(new Error(out.error)) : res(out);
      });
    });
    const stop = err => { clearTimeout(timer); srv.close(); if (flow && flow.stop === stop) flow = null; if (err) rej(new Error(err)); };
    flow = { stop }; timer = setTimeout(() => stop("popup_closed"), 5 * 60000);
    srv.on("error", () => stop("popup_failed_to_open"));
    srv.listen(0, "127.0.0.1", () => {
      const h = new URLSearchParams({ port: srv.address().port, state, kind, scope: scope || "", hint: hint || "", cid: cid || "" });
      shell.openExternal(BASE + "mac.html#" + h).catch(() => stop("popup_failed_to_open"));
    });
  });
}
ipcMain.handle("cp-google-token", async (e, m) => {
  if (!trusted(e)) return { error: "refuz" };
  const sc = String(m.scope || "").split(/\s+/).filter(Boolean).sort();
  if (!sc.length || sc.some(x => !SCOPES.includes(x)) || !/^[\w-]+\.apps\.googleusercontent\.com$/.test(m.cid || "")) return { error: "refuz" };
  const key = sc.join(" ") + "|" + (m.hint || ""), t = tokens.get(key);
  if (t && !m.fresh && t.exp - Date.now() > 120000) return { access_token: t.tok, expires_in: Math.floor((t.exp - Date.now()) / 1000) };
  tokens.delete(key);
  try {
    const r = await google({ kind: "token", scope: sc.join(" "), hint: String(m.hint || ""), cid: m.cid }), sec = +r.expires_in || 3600;
    if (!r.access_token) return { error: "unknown" };
    tokens.set(key, { tok: r.access_token, exp: Date.now() + sec * 1000 });   // doar în memorie, dispare la închidere
    return { access_token: r.access_token, expires_in: sec };
  } catch (x) { return { error: x.message }; }
});
ipcMain.handle("cp-google-auth", async e => {
  if (!trusted(e)) return { error: "refuz" };
  try { const r = await google({ kind: "auth" }); return { idToken: r.id_token, accessToken: r.access_token }; } catch (x) { return { error: x.message }; }
});
ipcMain.handle("cp-cred", e => { if (!trusted(e)) return null; const c = pendingCred; pendingCred = null; return c; });

/* ---------- Prima pornire: codul echipei ---------- */
let asking = false;
async function team() {
  if (asking) return; asking = true;
  try {
    show();
    const v = await ask({ mode: "team", title: "Conectare" }, win);
    if (v === null) return;
    if (v === "google") {
      const r = await google({ kind: "auth" });
      if (!teamOf("k=" + r.team)) { dialog.showMessageBox(win, { message: "Ești conectat, dar browserul nu știe codul echipei.", detail: "Lipește linkul echipei în fereastra care urmează." }).then(() => { asking = false; team(); }); pendingCred = { idToken: r.id_token, accessToken: r.access_token }; return; }
      pendingCred = { idToken: r.id_token, accessToken: r.access_token }; openTeam(r.team);
    } else if (teamOf(v)) openTeam(teamOf(v));
    else { await dialog.showMessageBox(win, { type: "warning", message: "Linkul nu conține codul echipei.", detail: "Linkul bun se termină cu #k= urmat de un cod lung." }); asking = false; team(); }
  } catch (x) { if (win) dialog.showMessageBox(win, { type: "warning", message: "Conectarea nu s-a terminat.", detail: "Încearcă din nou din meniul Cocktail Philosophy → Conectează echipa…" }); }
  finally { asking = false; }
}
function openTeam(k) { show(); win.loadURL(HOME + "?mac=" + Date.now() + "#k=" + k); }
ipcMain.on("cp-need-team", e => { if (trusted(e) && win && e.sender === win.webContents) team(); });
ipcMain.on("cp-badge", (e, n) => { if (trusted(e)) app.setBadgeCount(Math.max(0, n | 0)); });
ipcMain.on("cp-reload", e => { if (win && e.sender === win.webContents) win.loadURL(HOME); });

/* ---------- Meniul ---------- */
const run = js => { show(); win.webContents.executeJavaScript(js, true).catch(() => {}); };
const goTo = k => run(k === "acasa" ? `window.__acasa&&window.__acasa.arata()` : k === "cauta" ? `window.__acasa&&window.__acasa.caut("")` : `window.CPFS&&CPFS.isAdmin&&window.__go&&window.__go(${JSON.stringify(k)})`);
function menu() {
  const sep = { type: "separator" };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: "Cocktail Philosophy", submenu: [{ role: "about", label: "Despre aplicație" }, sep, { label: "Conectează echipa…", click: team }, sep,
      { role: "hide", label: "Ascunde" }, { role: "hideOthers", label: "Ascunde celelalte" }, { role: "unhide", label: "Arată tot" }, sep, { role: "quit", label: "Închide aplicația" }] },
    { label: "Fișier", submenu: [
      { label: "Eveniment nou", accelerator: "CmdOrCtrl+N", click: () => run(`(()=>{const b=document.getElementById("evNou");if(b&&window.CPFS&&CPFS.isAdmin){window.__go&&__go("cal");b.click()}})()`) },
      { label: "Tipărește…", accelerator: "CmdOrCtrl+P", click: () => { const w = BrowserWindow.getFocusedWindow() || win; if (w) w.webContents.print(); } }, sep, { role: "close", label: "Închide fereastra" }] },
    { label: "Editare", submenu: [{ role: "undo", label: "Anulează" }, { role: "redo", label: "Refă" }, sep, { role: "cut", label: "Decupează" }, { role: "copy", label: "Copiază" }, { role: "paste", label: "Lipește" }, { role: "selectAll", label: "Selectează tot" }] },
    { label: "Mergi la", submenu: [["Acasă", "acasa"], ["Calendar", "cal"], ["Cereri", "contracte"], ["Marfă", "marfa"], ["Bani", "bani"]].map(([t, k], i) => ({ label: t, accelerator: "CmdOrCtrl+" + (i + 1), click: () => goTo(k) }))
      .concat(sep, { label: "Caută în aplicație", accelerator: "CmdOrCtrl+F", click: () => goTo("cauta") }) },
    { label: "Vizualizare", submenu: [{ label: "Reîncarcă", accelerator: "CmdOrCtrl+R", click: () => { show(); inApp(win.webContents.getURL()) ? win.webContents.reload() : win.loadURL(HOME); } }, sep,
      { role: "resetZoom", label: "Mărime normală" }, { role: "zoomIn", label: "Mărește" }, { role: "zoomOut", label: "Micșorează" }, sep, { role: "togglefullscreen", label: "Ecran complet" }] },
    { role: "windowMenu", label: "Fereastră" }]));
}

/* ---------- Pornirea ---------- */
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", show);
  app.whenReady().then(() => {
    const ses = session.defaultSession, OK = ["clipboard-read", "clipboard-sanitized-write", "fullscreen", "screen-wake-lock", "notifications", "persistent-storage"];
    ses.setPermissionRequestHandler((wc, p, cb, d) => cb(OK.includes(p) && inApp(d.requestingUrl || wc.getURL())));
    ses.setPermissionCheckHandler((wc, p, origin) => OK.includes(p) && String(origin).replace(/\/$/, "") === ORIGIN);
    ses.on("will-download", onDownload);
    menu(); createWindow();
  });
  app.on("activate", show);
  app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
}
