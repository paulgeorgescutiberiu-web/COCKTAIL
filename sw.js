/* Aplicația se deschide și fără semnal (la evenimente, în locații fără internet).
   Paginile aplicației: întâi de pe internet (ca să ai mereu ultima versiune), iar fără internet din memoria telefonului.
   Bibliotecile (Firebase, fonturi, Excel): din memoria telefonului, fiindcă au versiunea în adresă și nu se schimbă.
   Datele (Firestore) nu trec pe aici: le ține Firebase în memoria lui. */
const V = "cp-v1";  // la schimbarea modului de lucru al acestui fișier nu e nevoie de versiune nouă: paginile vin întâi de pe internet
const LIBS = /^https:\/\/(www\.gstatic\.com\/firebasejs\/|cdnjs\.cloudflare\.com\/ajax\/libs\/|cdn\.jsdelivr\.net\/npm\/|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/;
self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === self.location.origin) {
    /* Semnal slab (la evenimente): dacă internetul nu răspunde în 4 secunde și am o copie salvată, o deschid pe aceea;
       răspunsul de pe internet tot se salvează când vine, pentru data viitoare */
    const net = fetch(r).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); }
      return res;
    });
    const fallback = () => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match("./index.html"));
    e.respondWith(new Promise(resolve => {
      let done = false;
      const t = setTimeout(() => fallback().then(m => { if (m && !done) { done = true; resolve(m); } }), 4000);
      net.then(res => { clearTimeout(t); if (!done) { done = true; resolve(res); } })
         .catch(() => { clearTimeout(t); fallback().then(m => { if (!done) { done = true; resolve(m || Response.error()); } }); });
    }));
    return;
  }
  if (LIBS.test(r.url)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok || res.type === "opaque") { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); }
      return res;
    })));
  }
});
