/* Testul chatului din Săptămâna, cu Gemini simulat (fără rețea): bifează, adaugă pași, notează ce a intervenit.
   Rulare: npm test   (după bash src/build.sh) */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { seed } = require("./date-test.js");

const ROOT = path.join(__dirname, "..");
const ORIGIN = "https://app.test/";
const FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
let browser;

/* Recunoașterea vocală, vocea telefonului și Gemini, simulate în pagină */
function fakes() {
  window.__SAY = []; window.__SPOKEN = []; window.__REC = 0;
  class SR {
    start() { window.__REC++; const t = window.__SAY.shift();
      setTimeout(() => { if (t != null) this.onresult && this.onresult({ results: [Object.assign([{ transcript: t }], { isFinal: true })] }); setTimeout(() => this.stop(), 20); }, 30); }
    stop() { if (this.done) return; this.done = true; setTimeout(() => this.onend && this.onend(), 10); }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = SR;
  const synth = { speaking: false, pending: false, getVoices: () => [], cancel() {}, onvoiceschanged: null,
    speak(u) { if (u.text) window.__SPOKEN.push(u.text); setTimeout(() => u.onend && u.onend(), 20); } };
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };

  /* Gemini: window.__SCRIPT = listă de răspunsuri; fiecare e {calls:[…]} sau {chunks:[…]} */
  window.__SCRIPT = []; window.__SENT = [];
  const resp = r => ({ functionCalls: () => r.calls || [], text: () => (r.chunks || []).join("") });
  const chat = { async sendMessageStream(msg) { window.__SENT.push(msg); const r = window.__SCRIPT.shift() || { chunks: ["Gata."] };
    return { stream: (async function* () { for (const c of r.chunks || []) { await new Promise(z => setTimeout(z, 60)); yield { text: () => c }; } })(), response: Promise.resolve().then(async () => { await new Promise(z => setTimeout(z, 60 * ((r.chunks || []).length + 1))); return resp(r); }) }; } };
  /* Gemini Live: WebSocket simulat (doar pentru adresa Gemini). window.__LIVE.push(mesaj) trimite un mesaj de la server;
     __LIVE.reject = motiv face ca serverul să închidă conexiunea la pornire */
  const L = window.__LIVE = { q: [], audio: 0, texts: [], fr: [], closed: false, cfg: null, url: "", ws: null, reject: null,
    push(m) { const { type, ...rest } = m; if (this.ws) this.ws._msg(type === "toolCall" ? { toolCall: rest } : { serverContent: rest }); } };
  const RealWS = window.WebSocket;
  class FakeWS {
    constructor(url) {
      if (!/generativelanguage\.googleapis\.com/.test(url)) return new RealWS(url);
      this.url = url; this.readyState = 0; L.url = url; L.ws = this;
      setTimeout(() => { this.readyState = 1; this.onopen && this.onopen(); }, 10);
    }
    send(s) {
      const m = JSON.parse(s);
      if (m.setup) { L.cfg = m.setup; L.closed = false;
        const r = (L.rejects || []).shift(); if (r) { setTimeout(() => this._close(1008, r), 5); return; }
        setTimeout(() => this._msg({ setupComplete: {} }), 5); }
      else if (m.realtimeInput && m.realtimeInput.audio) { if (m.realtimeInput.audio.data) L.audio++; }
      else if (m.realtimeInput && m.realtimeInput.text) L.texts.push(m.realtimeInput.text);
      else if (m.toolResponse) L.fr.push(JSON.parse(JSON.stringify(m.toolResponse.functionResponses)));
    }
    _msg(o) { this.onmessage && this.onmessage({ data: new TextEncoder().encode(JSON.stringify(o)).buffer }); }
    close() { this._close(1000, ""); }
    _close(code, reason) { if (this.readyState === 3) return; this.readyState = 3; L.closed = true; setTimeout(() => this.onclose && this.onclose({ code, reason }), 0); }
  }
  FakeWS.OPEN = 1; window.WebSocket = FakeWS;
  const aiM = { getGenerativeModel: () => ({ startChat: () => chat }) };
  const acM = { getToken: async () => ({ token: "appcheck-test" }) };
  window.__fakeAI = { loadAI: async () => ({ aiM, ai: {}, acM, appCheck: {} }), models: ["m"], ready: () => true, err: e => String(e && e.message) };
}

async function open(mode, fn) {
  const tickets = [];
  const S = seed();
  const ctx = await browser.newContext({ viewport: { width: 420, height: 860 }, locale: "ro-RO", timezoneId: "Europe/Bucharest", serviceWorkers: "block", permissions: ["microphone"] });
  await ctx.addInitScript(s => { window.__SEED = s; }, { docs: S.docs, user: S.user });
  await ctx.addInitScript(fakes);
  await ctx.route("**/*", async route => {
    const url = route.request().url();
    if (url.startsWith(ORIGIN)) {
      const rel = decodeURIComponent(new URL(url).pathname.slice(1)) || "index.html";
      const f = path.join(ROOT, rel);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: "" });
      return route.fulfill({ status: 200, contentType: /\.html$/.test(f) ? "text/html; charset=utf-8" : "application/octet-stream", body: fs.readFileSync(f) });
    }
    if (/firebasejs\/[\d.]+\/firebase-app-compat\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: FAKE });
    if (/firebasejs\/[\d.]+\/firebase-[a-z-]+-compat\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: "" });
    if (/xlsx(\.full)?\.min\.js/.test(url)) return route.fulfill({ contentType: "text/javascript", body: "window.XLSX={utils:{},read(){return{SheetNames:[],Sheets:{}}},writeFile(){}};" });
    if (/fonts\.(googleapis|gstatic)\.com/.test(url)) return route.fulfill({ contentType: "text/css", body: "" });
    return route.abort();
  });
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  await page.goto(ORIGIN + "index.html#k=" + S.TEAM);
  await page.waitForFunction(() => window.CPFS && window.__cpAI && document.getElementById("v-sapt"), null, { timeout: 15000 });
  await page.evaluate(() => { window.__cpAI = window.__fakeAI; });
  return { page, errors, ctx, tickets };
}

before(async () => { browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] }); });
after(async () => { if (browser) await browser.close(); });

test("Calendar: chatul bifează, adaugă de făcut și notează ce a intervenit", async () => {
  const { page, errors, ctx } = await open("telefon");
  await page.evaluate(() => window.__go("cal")); await page.waitForSelector(".sp-chat-d");
  await page.click(".sp-chat-d > summary");
  const evId = "e1";
  await page.evaluate(id => { window.__SCRIPT = [
    { calls: [{ name: "stare", args: {} }] },
    { calls: [{ name: "bifeaza", args: { pasi: ["w:metro", id + ":wa"] } },
              { name: "adauga_de_facut", args: { text: "Sună furnizorul de gheață", eveniment_id: id } },
              { name: "noteaza", args: { text: "Clientul vrea 20 de invitați în plus", eveniment_id: id } }] },
    { chunks: ["Am bifat Metro și grupul de WhatsApp, ", "am pus gheața pe listă și am notat schimbarea."] }]; }, evId);
  await page.fill("#spIn", "Am fost la Metro și am făcut grupul; clientul vrea 20 în plus, trebuie să sun pentru gheață");
  await page.click("#spGo");
  await page.waitForFunction(() => /am notat schimbarea/.test(document.getElementById("spLog").innerText), null, { timeout: 8000 });
  await page.evaluate(id => window.__go("ev:" + id + ":pasi"), evId);
  await page.waitForSelector("#evPasi .do-et"); await page.$$eval("#evPasi details", L => L.forEach(d => { d.open = true; }));
  const t = await page.$eval("#evPasi", e => e.textContent);
  assert.match(t, /Sună furnizorul de gheață/);
  assert.match(t, /Clientul vrea 20 de invitați în plus/);
  await page.waitForFunction(id => { const k = [...window.__STORE.keys()].find(k => k.includes("/privat/sapt-")); const d = k && window.__STORE.get(k);
    return d && d.checks["w:metro"] && d.checks[id + ":wa"] && (d.todo || []).length === 1 && (d.note || []).length === 1 && (d.chat || []).length === 2; }, evId, { timeout: 5000 });
  // a doua oară: Gemini primește în sistem conversația de până acum; pașii adăugați se pot bifa de mână
  await page.click('#evPasi [data-sk^="t:"]');
  await page.waitForFunction(() => { const k = [...window.__STORE.keys()].find(k => k.includes("/privat/sapt-")); const d = window.__STORE.get(k);
    return Object.keys(d.checks).some(c => c.startsWith("t:") && d.checks[c]); });
  assert.deepEqual(errors, []);
  await ctx.close();
});
