"""Lista de prețuri băuturi pentru clienți (PDF pe temă întunecată, de trimis pe WhatsApp).

Sursa: lista Pernod Ricard România primită de Paul („WHS Price List New Proposal.xlsx”, Drive,
15 dec. 2026, valabilă din 1 ian. 2027). Din ea se ia doar coloana cu prețul nou; prețul vechi și
procentul de creștere nu apar la client. Coloana „cu TVA” = prețul fără TVA × 1,21.

Rulare (din rădăcina repo-ului):
  python3 oferte/genereaza-lista-preturi.py LISTA.xlsx
Scrie oferte/cp-lista-preturi-bauturi.pdf și coperta .jpg (pdftoppm).
"""
import sys, os, subprocess
import openpyxl
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from svglib.svglib import svg2rlg
from reportlab.graphics import renderPDF

AICI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(AICI)
OUT = os.path.join(AICI, "cp-lista-preturi-bauturi.pdf")
TVA = 0.21
VALABIL = "1 ianuarie 2027"
# bazele noastre din cocktailuri (site: Jameson, Beefeater, Havana, Absolut), la sticla de 1 L
BAZE = [("Absolut Vodka 40%", 100), ("Havana Club Anejo 3yo 40%", 100),
        ("Jameson Irish Whiskey 40%", 100), ("Beefeater London Dry Gin 40%", 100)]

F = os.path.join(AICI, "fonturi")
pdfmetrics.registerFont(TTFont("Anton", os.path.join(F, "anton.ttf")))
pdfmetrics.registerFont(TTFont("B5", os.path.join(F, "barlow-500.ttf")))
pdfmetrics.registerFont(TTFont("B6", os.path.join(F, "barlow-600.ttf")))
pdfmetrics.registerFont(TTFont("BC6", os.path.join(F, "barlowc-600.ttf")))
pdfmetrics.registerFont(TTFont("BC7", os.path.join(F, "barlowc-700.ttf")))
NEGRU, CREM, AUR, AUR2, LINIE, GRI = (HexColor(c) for c in
    ("#1A1A18", "#FFFEF1", "#E3B25C", "#C2862D", "#3A3A35", "#B9B6A6"))


def num(v):
    if v is None or v == "":
        return None
    if isinstance(v, (int, float)):
        return float(v)
    return float(str(v).replace(",", "").strip())


def citeste(xlsx):
    ws = openpyxl.load_workbook(xlsx, data_only=True).worksheets[0]
    sectiuni, cur = [], ["SUPER PREMIUM & PRESTIGE BLENDED SCOTCH WHISKY", []]
    for r in ws.iter_rows(min_row=3, values_only=True):
        nume, vol, nou = r[0], r[1], r[3]
        if not nume:
            continue
        nume = " ".join(str(nume).split()).replace("\\", "")
        if vol in (None, "") and nou in (None, ""):
            if cur[1]:
                sectiuni.append(cur)
            cur = [nume.strip(" ,"), []]
            continue
        cur[1].append((nume, num(vol), num(nou)))
    if cur[1]:
        sectiuni.append(cur)
    return sectiuni


def lei(x):
    return f"{x:,.2f}".replace(",", " ").replace(".", ",")


def vol_txt(cl):
    return f"{cl/100:g} L".replace(".", ",") if cl >= 100 else f"{cl:g} cl".replace(".", ",")


W, H = A4
M = 16 * mm
COL_VOL, COL_F, COL_T = W - M - 62 * mm, W - M - 30 * mm, W - M


def fundal(c):
    c.setFillColor(NEGRU)
    c.rect(0, 0, W, H, stroke=0, fill=1)


def subsol(c, pag):
    c.setFillColor(GRI)
    c.setFont("B5", 8.5)
    c.drawString(M, 10 * mm, "Cocktail Philosophy · 0743 785 655 · cocktailphilosophy.ro")
    c.drawRightString(W - M, 10 * mm, f"pagina {pag}")


def antet_tabel(c, y):
    c.setFont("BC6", 8.5)
    c.setFillColor(GRI)
    c.drawString(M, y, "PRODUS")
    c.drawRightString(COL_VOL, y, "VOLUM")
    c.drawRightString(COL_F, y, "LEI FĂRĂ TVA")
    c.drawRightString(COL_T, y, "LEI CU TVA")
    return y - 5 * mm


def rand(c, y, nume, vol, p, mare=False):
    c.setFillColor(CREM)
    c.setFont("B6" if mare else "B5", 11 if mare else 9.3)
    maxw = COL_VOL - 16 * mm - M
    while pdfmetrics.stringWidth(nume, c._fontname, c._fontsize) > maxw:
        nume = nume[:-2]
    c.drawString(M, y, nume)
    c.setFillColor(GRI)
    c.drawRightString(COL_VOL, y, vol_txt(vol))
    c.setFillColor(CREM)
    c.drawRightString(COL_F, y, lei(p))
    c.setFillColor(AUR)
    c.setFont("B6", 11 if mare else 9.3)
    c.drawRightString(COL_T, y, lei(p * (1 + TVA)))
    c.setStrokeColor(LINIE)
    c.setLineWidth(0.4)
    c.line(M, y - 2.2 * mm, W - M, y - 2.2 * mm)


def genereaza(xlsx):
    sect = citeste(xlsx)
    toate = {(n, v): p for _, L in sect for n, v, p in L}
    c = canvas.Canvas(OUT, pagesize=A4)
    c.setTitle("Lista de prețuri băuturi 2027 · Cocktail Philosophy")
    c.setAuthor("Cocktail Philosophy")
    fundal(c)
    logo = svg2rlg(os.path.join(REPO, "site-nou", "img", "logo-negativ.svg"))
    s = (W - 2 * M) * 0.55 / logo.width
    logo.width, logo.height = logo.width * s, logo.height * s
    logo.scale(s, s)
    renderPDF.draw(logo, c, M, H - M - logo.height)
    y = H - M - logo.height - 14 * mm
    c.setFillColor(CREM)
    c.setFont("Anton", 30)
    c.drawString(M, y, "LISTA DE PREȚURI BĂUTURI")
    y -= 8 * mm
    c.setFillColor(AUR)
    c.setFont("BC7", 14)
    c.drawString(M, y, f"VALABILĂ DIN {VALABIL.upper()}")
    y -= 8 * mm
    c.setFillColor(GRI)
    c.setFont("B5", 10)
    for t in ("Prețurile de listă Pernod Ricard România, în lei, pe sticlă.",
              "La varianta barmani + consumație plătiți băutura exact cât se consumă."):
        c.drawString(M, y, t)
        y -= 5 * mm
    y -= 5 * mm
    # bazele noastre, sus, mai mari
    c.setFillColor(AUR)
    c.setFont("BC7", 13)
    c.drawString(M, y, "BAZELE COCKTAILURILOR NOASTRE")
    y -= 7 * mm
    y = antet_tabel(c, y)
    for n, v in BAZE:
        p = toate.get((n, v))
        if p is None:
            raise SystemExit(f"Lipsește din listă: {n} {v}")
        rand(c, y, n.replace(" 40%", ""), v, p, mare=True)
        y -= 7.5 * mm
    y -= 6 * mm
    pag, LH = 1, 5.6 * mm
    for titlu, L in sect:
        if y < 30 * mm + 3 * LH:
            subsol(c, pag)
            c.showPage()
            pag += 1
            fundal(c)
            y = H - M - 4 * mm
        c.setFillColor(AUR)
        c.setFont("BC7", 12)
        c.drawString(M, y, titlu.upper())
        y -= 6 * mm
        y = antet_tabel(c, y)
        for n, v, p in L:
            if y < 22 * mm:
                subsol(c, pag)
                c.showPage()
                pag += 1
                fundal(c)
                y = H - M - 4 * mm
                c.setFillColor(AUR)
                c.setFont("BC7", 12)
                c.drawString(M, y, titlu.upper() + " (continuare)")
                y -= 6 * mm
                y = antet_tabel(c, y)
            rand(c, y, n, v, p)
            y -= LH
        y -= 5 * mm
    subsol(c, pag)
    c.save()
    jpg = OUT[:-4]
    subprocess.run(["pdftoppm", "-jpeg", "-r", "60", "-f", "1", "-l", "1", "-singlefile", OUT, jpg], check=True)
    print(OUT, pag, "pagini,", sum(len(L) for _, L in sect), "produse")


if __name__ == "__main__":
    genereaza(sys.argv[1])
