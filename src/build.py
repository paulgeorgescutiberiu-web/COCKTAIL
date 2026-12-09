# Construiește aplicația: src/aplicatie.html + fișierele pe care le include (/*@include fișier*/) → index.html în rădăcina repo-ului.
# Fiecare parte a aplicației e în fișierul ei (vezi README.md); nu se mai peticește text, doar se lipesc fișierele la locul lor.
import os, re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
INC = re.compile(r"/\*@include ([^*\s]+)\*/")
def citeste(p):
    return open(p, encoding="utf-8").read()
def extinde(text, lant=()):
    def pune(m):
        p = m.group(1)
        assert p not in lant, "includere circulară: " + " → ".join(lant + (p,))
        assert os.path.exists(p), "lipsește fișierul inclus: " + p
        return extinde(citeste(p), lant + (p,))
    return INC.sub(pune, text)
FOLOSITE = set()
_c = citeste
def citeste(p):
    FOLOSITE.add(os.path.normpath(p)); return _c(p)
h = extinde(citeste("aplicatie.html"))
neincluse = sorted(f for f in os.listdir(".") if f.endswith((".js", ".css")) and f not in FOLOSITE and f != "build.py")
if neincluse: print("Atenție: fișiere care nu sunt incluse nicăieri (lipsește /*@include …*/):", ", ".join(neincluse))
assert "/*@include" not in h
open("../index.html", "w", encoding="utf-8").write(h)
# portalul clientului are aceeași copie a întrebărilor de la detaliile evenimentului (între DETALII-START și DETALII-END)
det = citeste("detalii.js")
p = "../portal.html"
if os.path.exists(p):
    s = citeste(p)
    n = re.subn(r"/\*DETALII-START\*/.*?/\*DETALII-END\*/", lambda m: "/*DETALII-START*/\n" + det + "/*DETALII-END*/", s, flags=re.S)
    assert n[1] == 1, "portal.html: lipsesc semnele DETALII-START / DETALII-END"
    if n[0] != s:
        open(p, "w", encoding="utf-8").write(n[0])
print("Gata: index.html actualizat în rădăcina repo-ului (" + str(len(h)) + " caractere).")
