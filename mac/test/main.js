// pornește aplicația cu site-ul servit din repo și Firebase simulat; nu atinge datele reale
const { app, protocol, shell } = require("electron"), fs = require("fs"), path = require("path");
app.setPath("userData", process.env.UD); app.setPath("downloads", process.env.UD);
const R = require("path").join(__dirname, "../.."), REAL = process.env.REAL;
global.opened = []; shell.openExternal = async u => { global.opened.push(u); };
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".png": "image/png", ".pdf": "application/pdf" };
app.whenReady().then(() => protocol.handle("https", q => {
  const u = new URL(q.url); const r = (b, t) => new Response(b, { headers: { "content-type": t } });
  if (global.off) return Response.error();
  if (u.host === "paulgeorgescutiberiu-web.github.io") { let p = decodeURIComponent(u.pathname.replace("/COCKTAIL/", "")) || "index.html"; const f = path.join(R, p); return fs.existsSync(f) ? r(fs.readFileSync(f), T[path.extname(f)] || "application/octet-stream") : new Response("", { status: 404 }); }
  const m = /firebasejs\/[\d.]+\/(firebase-[a-z-]+-compat\.js)/.exec(q.url);
  if (m) { if (REAL) return r(fs.readFileSync(__dirname + "/../node_modules/firebase/" + m[1]), "text/javascript");
    if (/app-compat/.test(m[1])) { const S = require(R + "/tests/date-test.js").seed(); return r(`window.__SEED=${JSON.stringify({ docs: S.docs, user: S.user })};` + fs.readFileSync(R + "/tests/fake-firebase.js", "utf8"), "text/javascript"); } return r("", "text/javascript"); }
  if (/identitytoolkit/.test(u.host)) { return q.text().then(b => { (global.idt ||= []).push(u.pathname + " " + b); return new Response('{"error":{"code":400,"message":"INVALID_IDP_RESPONSE"}}', { status: 400, headers: { "content-type": "application/json", "access-control-allow-origin": "*" } }); }); }
  return r("", "text/javascript");
}));
require("../app/main.js");
