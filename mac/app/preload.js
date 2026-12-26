/* Legătura dintre aplicația web și Mac. Rulează doar pe paginile aplicației. */
const { contextBridge, ipcRenderer } = require("electron");
if (location.origin === "https://paulgeorgescutiberiu-web.github.io" && location.pathname.startsWith("/COCKTAIL/") && window.top === window) {
  contextBridge.exposeInMainWorld("__cpMac", {
    prompt: (text, value) => ipcRenderer.sendSync("cp-prompt", { text, value }),
    token: m => ipcRenderer.invoke("cp-google-token", m),
    auth: () => ipcRenderer.invoke("cp-google-auth"),
    cred: () => ipcRenderer.invoke("cp-cred"),
    badge: n => ipcRenderer.send("cp-badge", n)
  });
  contextBridge.executeInMainWorld({ func: () => {
    const M = window.__cpMac;
    window.prompt = (t, v) => M.prompt(String(t ?? ""), String(v ?? ""));
    /* dictarea din Chrome nu există aici: butonul de microfon se ascunde (merge dictarea din macOS) */
    try { delete window.webkitSpeechRecognition; delete window.SpeechRecognition; } catch (e) {}
    try {
      Object.defineProperty(navigator, "setAppBadge", { configurable: true, value: async n => M.badge(n || 1) });
      Object.defineProperty(navigator, "clearAppBadge", { configurable: true, value: async () => M.badge(0) });
    } catch (e) {}
    /* Google Drive / Calendar / Tasks: aceeași interfață ca biblioteca Google, dar fereastra se deschide în browser */
    const given = {};
    window.google = { accounts: { oauth2: { initTokenClient: cfg => ({ requestAccessToken(o) {
      if (!navigator.userActivation.isActive) { setTimeout(() => cfg.error_callback && cfg.error_callback({ type: "popup_failed_to_open" }), 0); return; }
      const m = { scope: cfg.scope, cid: cfg.client_id, hint: (o && o.login_hint) || cfg.login_hint || cfg.hint || "" }, k = m.scope + m.hint;
      m.fresh = !!given[k]; given[k] = true;   // cerut a doua oară pe aceeași pagină = cel vechi nu mai e bun
      M.token(m).then(r => {
        if (r && r.access_token) return cfg.callback({ ...r, scope: cfg.scope, token_type: "Bearer" });
        const t = (r && r.error) || "unknown"; delete given[k];
        if (/^popup_|^unknown$/.test(t)) cfg.error_callback && cfg.error_callback({ type: t }); else cfg.callback({ error: t });
      });
    } }) } } };
    /* contul de administrator (Firebase) */
    addEventListener("DOMContentLoaded", async () => {
      const fb = window.firebase; if (!fb || !fb.apps || !fb.apps.length) return;
      const auth = fb.auth(), enter = c => auth.signInWithCredential(fb.auth.GoogleAuthProvider.credential(c.idToken, c.accessToken));
      auth.signInWithPopup = async () => {
        const r = await M.auth();
        if (!r || r.error || !r.idToken) throw { code: r && /^popup_closed/.test(r.error) ? "auth/popup-closed-by-user" : "auth/" + ((r && r.error) || "unknown") };
        return enter(r);
      };
      const c = await M.cred(); if (!c) return;
      for (let i = 0; i < 80 && !auth.currentUser; i++) await new Promise(r => setTimeout(r, 200));   // după conectarea anonimă, ca să nu se calce
      try { await enter(c); location.reload(); } catch (e) { alert("Intrarea nu a reușit: " + (e.code || e.message)); }
    });
  } });
  addEventListener("DOMContentLoaded", () => {
    let k = ""; try { k = localStorage.getItem("cp-team") || ""; } catch (e) {}
    if (!k && /\/(index\.html)?$/.test(location.pathname) && !/k=/.test(location.hash)) ipcRenderer.send("cp-need-team");
  });
  let box = null, tm;
  ipcRenderer.on("cp-descarcat", (e, d) => {
    if (box) box.remove(); clearTimeout(tm);
    box = document.createElement("div"); const r = box.attachShadow({ mode: "closed" });
    r.innerHTML = `<style>div{position:fixed;right:20px;bottom:20px;z-index:2147483647;max-width:380px;background:#0C2C1F;color:#F6F1E4;border:1px solid #E2B64A;border-radius:12px;padding:12px 14px;font:14px -apple-system,system-ui,sans-serif;box-shadow:0 8px 30px #0006}b{display:block;margin-bottom:8px;overflow-wrap:anywhere}button{font:inherit;font-weight:600;border:0;border-radius:8px;padding:6px 12px;background:#E2B64A;color:#0C2C1F;cursor:pointer}</style><div role="status"><b></b><button>Arată în Finder</button></div>`;
    r.querySelector("b").textContent = d.ok ? `Salvat în Descărcări: ${d.name}` : `Descărcarea nu a reușit: ${d.name}`;
    const b = r.querySelector("button"); if (d.ok) b.onclick = () => ipcRenderer.send("cp-finder"); else b.remove();
    document.body.appendChild(box); tm = setTimeout(() => { box && box.remove(); box = null; }, 9000);
  });
} else if (location.protocol === "file:") contextBridge.exposeInMainWorld("reincarca", () => ipcRenderer.send("cp-reload"));
