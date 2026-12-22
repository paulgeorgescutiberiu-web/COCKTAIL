# Construiește demo.html: aplicația din index.html, cu date inventate, bază de date simulată și fără legătură cu datele reale.
# Se rulează singur la sfârșitul lui build.sh, deci demo-ul e mereu la zi cu aplicația.
# Dacă o înlocuire de mai jos nu-și mai găsește locul (s-a schimbat codul aplicației), construirea se oprește: mai bine fără demo decât cu date reale în el.
import os, re, json
AICI = os.path.dirname(os.path.abspath(__file__))
def citeste(p): return open(os.path.join(AICI, p), encoding="utf-8").read()
h = citeste("../../index.html")

def unul(a, b, n=1):
    global h
    assert h.count(a) == n, f"demo: „{a[:70]}” apare de {h.count(a)} ori, nu de {n}"
    h = h.replace(a, b)
def reg(p, b, minim=1):
    global h
    h, n = re.subn(p, b if callable(b) else (lambda m: b), h, flags=re.S)
    assert n >= minim, f"demo: nu am găsit {p[:70]}"

# ---------- conectarea ----------
reg(r'<script src="https://www\.gstatic\.com/firebasejs/[^"]+"></script>\n?', "", 3)
reg(r'<script>if\("serviceWorker" in navigator.*?</script>', "")
reg(r'<link rel="manifest"[^>]*>\n?', "")
reg(r'const CFG=\{.*?\n\};', 'const CFG={projectId:"demo"};')
reg(r'const RECAPTCHA_SITE_KEY="[^"]*"', 'const RECAPTCHA_SITE_KEY=""')      # fără AI în demo
reg(r'const ADMIN_EMAIL="[^"]*"', 'const ADMIN_EMAIL="demo@exemplu.ro"')
unul('location.href="claude://claude.ai/new?q="+q', 'window.open("claude://claude.ai/new?q="+q)')

# ---------- firma, prețurile de achiziție, rețetele ----------
reg(r'const FIRMA_DEF=\{.*?\};', 'const FIRMA_DEF={nume:"S.C. FIRMA DEMO S.R.L",scurt:"SC Firma Demo SRL",sediu:"SIBIU, str. EXEMPLU, nr. 1, județul SIBIU",orc:"SIBIU",reg:"J00/000/2020",cui:"00000000",iban:"RO00DEMO0000000000000000",banca:"BANCA DEMO",repr:"ALEX DEMO",functie:"ADMINISTRATOR",gClient:"",gCal:""};')
reg(r'if\(/slimnic/i\.test.*?firma\.cui=FIRMA_DEF\.cui;', '')
reg(r'const FIRME=\[[^\]]*\]', 'const FIRME=["Firma Demo SRL","A doua firmă SRL"]')
reg(r'(cxR\((?:"[^"]*",){4})(\d+(?:\.\d+)?)', lambda m: m.group(1) + str(max(1, round(float(m.group(2)) * (0.8 + len(m.group(1)) % 7 * 0.07)))), 30)
reg(r'discPct:\d+', 'discPct:5')
# prețurile reale din lista furnizorului (cons.js) nu au ce căuta în demo
reg(r'/\* Lista Pernod Ricard.*?\*/\nconst CX_PR27=\[.*?\];\n', 'const CX_PR27=[];\n')
reg(r'    <p class="ev-file">Absolut, Havana, Jameson și Beefeater au prețurile din lista Pernod.*?</p>\n', '')
reg(r'\n  /\* 22 dec\. 2026: lista de prețuri a furnizorului.*?\{id:"lista-preturi".*?\},', '')   # lista reală a furnizorului nu intră în demo
reg(r'(?i)beta ?plus( srl)?', 'FURNIZOR DEMO')
# migrările rețetarului (meniu.js) conțin rețete reale și aici nu au ce face
m = citeste("../meniu.js"); unul(m, "")
# „După program” e al lui Paul: nu intră în demo
unul(citeste("../cadou.js"), "")
unul('    <button role="tab" aria-selected="false" aria-controls="v-cadou" data-view="cadou" class="edit-only">După program</button>\n', '')
reg(r'(<script id="recipes-data" type="application/json">).*?(</script>)', lambda m: m.group(1) + json.dumps(json.loads(citeste("retete.json")), ensure_ascii=False).replace("</", "<\\/") + m.group(2))
NUME = {"Erasmus": "Zefir", "Harmony": "Briza", "Platon": "Aurora", "Pasiflora": "Caraibe", "Passiflora": "Caraibe", "Villalobos": "Mirador", "Socrate": "Luna", "Symphony": "Castelul", "Montana": "Castelul", "Andra": "Mara"}
for a, b in NUME.items():
    for f in (str, str.upper, str.lower): h = h.replace(f(a), f(b))

# ---------- datele de contact ----------
reg(r"https://paulgeorgescutiberiu-web\.github\.io/COCKTAIL/", "./")
h = h.replace("+40743785655", "+40700000000").replace("0743785655", "0700000000").replace("0743 785 655", "0700 000 000")
h = h.replace("Str. Tractorului 4, Sibiu", "Str. Exemplu 1, Sibiu").replace("cocktailphilosophy@gmail.com", "demo@exemplu.ro")
h = h.replace("BRANGA VLAD ALEXANDRU", "POPESCU ION")

# ---------- paza, baza de date simulată, banda de sus ----------
CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src data: https://fonts.gstatic.com https://cdn.jsdelivr.net; img-src 'self' data: blob:; media-src blob: data:; connect-src 'self' data: blob: https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; worker-src blob:; form-action 'none'; base-uri 'none'"
unul('<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>Cocktail Philosophy · Rețetar și evenimente</title>\n<link rel="icon"',
  f'<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="{CSP}">\n<meta name="robots" content="noindex">\n<script>\n{citeste("paza.js")}</script>\n<script>\n{citeste("date.js")}</script>\n<script>\n{citeste("baza.js")}</script>\n'
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>Demo · Cocktail Philosophy</title>\n<link rel="icon"')
unul('</head>\n<body>', '''<style>#demoBar{display:flex;gap:6px 14px;align-items:center;justify-content:center;flex-wrap:wrap;background:#1A1A18;color:#FFFEF1;font:600 14px/1.35 Barlow,sans-serif;padding:9px 14px;text-align:center}
#demoBar b{color:#E3B25C}#demoBar button{font:inherit;color:inherit;background:none;border:0;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:4px}
#demoMsg{position:fixed;left:50%;bottom:26px;transform:translate(-50%,20px);max-width:min(440px,calc(100vw - 32px));background:#1A1A18;color:#FFFEF1;border:1px solid #E3B25C;border-radius:14px;padding:12px 18px;font:600 15px/1.4 Barlow,sans-serif;text-align:center;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;z-index:9999}
#demoMsg.on{opacity:1;transform:translate(-50%,0)}@media print{#demoBar{display:none}}</style>
</head>
<body>
<div id="demoBar"><span><b>Demo</b> cu date inventate. Apasă orice.</span><button type="button" onclick="location.reload()">Ia-o de la capăt</button></div>''')

# ---------- verificarea finală: nimic real nu a rămas ----------
for x in ["AIzaSy", "firebaseapp.com", "RO62REVO", "34409957", "J2015000379326", "J32/379", "georgescu.tiberiu", "GEORGESCU", "924422421135", "743 785", "743785", "Tractorului", "DANIEL RENARD", "Slimnic", "Erasmus", "Harmony", "Platon", "asiflora", "Villalobos", "Socrate", "BETA PLUS", "Bar Philosophy", "Pernod", "89.43", "112.78"]:
    assert x.lower() not in h.lower(), "demo: a rămas „" + x + "” în pagină: " + h[max(0,h.lower().index(x.lower())-80):][:200]
open(os.path.join(AICI, "../../demo.html"), "w", encoding="utf-8").write(h)
print("Gata: demo.html (" + str(len(h)) + " caractere).")
