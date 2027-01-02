# Sursele aplicației Cocktail Philosophy

Aplicația publicată (`/index.html`) e un singur fișier, construit din sursele de aici.

## Cum se construiește

```bash
bash src/build.sh
```

`build.py` ia `aplicatie.html` și pune în locul fiecărui semn `/*@include fișier*/` conținutul fișierului respectiv
(și în fișierele incluse, la fel). Rezultatul e `/index.html`. Tot el copiază `detalii.js` în `portal.html`.
Nu mai există pași care caută și înlocuiesc text: o funcție nouă = un fișier nou + un rând `/*@include fișier.js*/`
în `app.js` (înainte de comentariul „After a save reloads the page”) și, dacă are stiluri, în `stil.css`.

(Până în dec. 2026, aplicația se construia din `base.html` + 22 de pași `*p.py` care peticeau textul unul peste altul.
I-am aplicat o singură dată, definitiv; aplicația rezultată a ieșit identică octet cu octet.)

## Ce e în fiecare fișier

| Fișier | Ce conține |
|---|---|
| `aplicatie.html` | Scheletul paginii: antetul, taburile, secțiunile, bibliotecile, scripturile mici și semnele `/*@include*/` |
| `app.js` | Rețetarul și evenimentele (baza aplicației: fișa săptămânii, bifele, returul, ziua evenimentului); include celelalte module |
| `acasa.js` | Acasă, primul ecran al administratorului (26 dec. 2026): căutarea în toată aplicația, evenimentul următor, restanțele, 5 momente ale lucrului (`MOM`), toate funcțiile pe subiecte (închise, jos) și bara de jos (Acasă · Calendar · Caută · Adaugă). **Funcție nouă = rând nou în lista `S`** și în `tests/acasa.test.js` |
| `cautare.js` | **Motorul căutării** de pe Acasă, fără ecran (`window.CPCauta`, teste în `tests/cautare.test.js`): început de cuvânt, terminații, o literă greșită, date și perioade, telefoane, ce alege Paul de obicei (`cp-cauta`, doar în telefon), „am dat 300 lei pe…”. Ce se caută (`date()`) și ecranul sunt în `acasa.js` |
| `navigatie.js` | Navigarea: Calendar · Cereri · Marfă · Bani · Restul, rând ascuns la administrator din 26 dec. 2026 (la barmani: Evenimentul · Rețetar · Disponibilitate · Mai mult), restanțele de deasupra Calendarului, drumul înapoi. Taburile vechi rămân ascunse în pagină; navigarea le apasă |
| `calendar.js` | **Calendarul** administratorului: evenimentele din fișă și contractele fără fișă, într-o singură listă pe date; „Mai târziu” și „Trecute” stau jos de tot (`#evTarziu`), sub De făcut și chat |
| `stil.css` | Toate stilurile aplicației (include `stoc.css`) |
| `boot.js` | Conectarea la Firebase, autentificarea, salvarea și arhiva săptămânilor |
| `sapt.js` | **Pașii** evenimentelor, bifele din Marfă, lista Metro, lista „De făcut” (`privat/sarcini`) și chatul, ultimele două în Calendar, sub evenimentele apropiate. „+ Adaugă pas” la fiecare etapă a dosarului (`todo` cu `et`), opțional și ca task în Google Calendar prin Google Tasks (`window.__gtask` din `contracte.js`; sensul e aplicație → Google). Fiecare bifă se scrie unde stă informația: avans/diferență/mulțumire în contract, transportul în fișă (`__ev.setMeta`), marfa din bifele de la Încărcare, returul din Retur. Codul de acces trimis (`w:cod` = codul, unul pe săptămână) e bifat la toate evenimentele și se redeschide dacă faci alt cod. Doar barul, printul, WhatsApp, codul trimis și marfa săptămânii se țin în `privat/sapt-<fișă>`. Separat: `index.html?sapt#k=…` |
| `sezon.js` | **Sezonul** (din Calendar): ce lipsește la fiecare eveniment viitor, barmanii necesari pe zi, comparația cu Google Calendar (`privat/sezon`). Calculul: `CPCore.sezon` |
| `recomandari.js` | **Recomandări** (la Cereri): mulțumiri pe WhatsApp, clasament, surse, completarea contractelor vechi. Câmpuri în contract: `sursa`, `recDe`, `recTel`; în cerere: `rec`, `recTel`. Calculul: `CPCore.recomandari` |
| `cadou.js` + dosarul `/cadou/` | **După program** (doar Paul, cadoul de Crăciun 2026): Anul tău, Seara simulată, Laboratorul, Ultima comandă, Masa filosofilor, Anul care vine. În aplicație e doar tabul; paginile din `/cadou/` se încarcă la prima deschidere (la modificări crește `VER`). Citește datele aplicației, scrie numai în `privat/cadou`. Calculele: `cadou/calcule.js`. Nu intră în demo. Cum se scoate: comentariul din `src/cadou.js` |
| `stoc.js`, `stoc.css` | **Stoc și comandă** (singurul ecran): evenimentele bifate din fișă dau necesarul, Paul numără depozitul („Am”, salvat în `privat/numarare`, cu „Tot depozitul” și „Numărătoare de la zero”), diferența devine comanda la furnizor (Excel/WhatsApp doar alcool, apă, sucuri). Stocul ținut din facturi/ieșiri (codul vechi `totals`, `viewList`) nu mai e folosit în interfață și nu se mai scrie automat. |
| `cons.js` | Consumația și Excelul de consum pe eveniment |
| `incarcare.js`, `incarcare.css` | **Încărcarea** unui eveniment: „Arată doar ce a rămas”, Anulează, ordinea din depozit (`config/ordine`, o pune Paul, o văd toți), ecranul aprins, vibrația, verificarea de final. Apar toate pozițiile: echipamentul și sculele cu rândul gol se numără (la un eveniment de azi încolo), marfa fără cantitate doar se vede, „nu” scoate articolul. „O pune Paul” e pe categorie (premixuri, soft, alcool) = rândul `PUNE PAUL` din fișă (`@PREMIX | @SOFT | @ALCOOL`). La Retur (`app.js`) apare doar marfa (fără echipament bar, fără scule și consumabile), toată, cu același rând: câmpul de retur și „Consumat integral”. Returul e în `items`; cât s-a luat fără să fie în fișă, în `extra.<k>={luat}` (câmpul „luat” de la Încărcare = „dus” de la Retur) |
| `evnou.js` | „Eveniment nou”, editarea fișei (inclusiv ora la depozit, rândul `PREZENTARE DEPOZIT`; gol = nu ne vedem la depozit), săptămâni anterioare |
| `contracte.js` | Contracte, portalul clientului, plăți, rentabilitate, notițe, postare Instagram + Facebook (acum sau programată, cu idei de postări; vezi `social/README.md`) |
| `oferte.js` | Ofertele și meniul pliant (PDF). Lista salvată are versiune (`v`): schimbările de listă se aplică o singură dată |
| `oferta-pers.js` | „Ofertă personalizată” (doar Paul): formular cu client, dată, locație, invitați, variante și reduceri → PDF făcut în telefon (pdf-lib) peste `oferte/sablon-pers.pdf` + paginile scurte. Deocamdată o singură grafică, cea de bază pe temă întunecată, `oferte/pers-inchis.pdf` (decizia lui Paul, 21 dec. 2026). Din 28 dec. 2026, paginile 2 și 3 nu mai au exemple de preț, calculator sau alte pachete de barmani: locul e liber în șablon, iar `caseta()` scrie acolo doar prețul clientului (`pretul:true`). Oprite cu `STILURI=false`, păstrate pentru mai târziu: nuntă/botez `oferte/pers-nunta.pdf`, corporate `oferte/pers-corporate.pdf`, petrecere = grafica de bază. Nu scrie în baza de date |
| `raport.js` | Raportul lunar și plata barmanilor |
| `disp.js` | Echipa: disponibilitatea barmanilor și confirmarea evenimentelor |
| `acces.js` | Accesul barmanilor: codul săptămânii (unul pentru toți, până luni seara); fără cod văd doar Disponibilitatea. Paul îl face/schimbă/oprește în Restul → Echipa; îl face și copiază mesajul și din dosarul evenimentului, la Pregătire |
| `proceduri.js`, `proceduri.css` | **Procedurile barmanului** (fișa postului): după codul săptămânii, barmanul le citește pas cu pas și confirmă (o dată la fiecare cod; la text schimbat crește `VER`). În ziua evenimentului, oricine are codul (numele nu trebuie să fie ca în fișă) bifează ce e făcut înainte și după eveniment. Se scrie în `oameni/{uid}.proc`, fără reguli noi; Paul vede totul în Restul → Echipa |
| Culorile aplicației | Negru, portocaliu, albastru (cerute de Paul pe 29 dec. 2026, în locul azurului Aqua Splash). Stau la începutul `stil.css`: `--leaf` = portocaliul (butoane, accente), `--leaf-t` = portocaliul pentru text, `--ok` = albastrul (activ, gata); nu verde și nu azur; roșul și galbenul rămân doar pentru avertismente |
| GDPR (29 dec. 2026) | Articolul 10 din contract (`gdprDoc` în `contracte.js`); contractele semnate înainte rămân fără el (`areGdpr`, câmpul `gdpr`). Portalul întreabă Da/Nu la poze (`resp.foto`), iar alegerea intră în contractul semnat. Politicile stau în `site-nou/legal.html`, nu în WordPress. Teste: `tests/gdpr.test.js` |
| `oferte/*.pdf`, gratuitatea | Din 29 dec. 2026, toate ofertele All you can drink spun: „**Copiii, staff-ul și cele două gazde ale petrecerii au gratuitate.**” (regula lui Paul, nu „nu se numără”). E scris în PDF-uri (scurte, complete, `pers-*`) și în `oferta-pers.js` |
| `oferte/*.pdf`, „Cum rezervați” | Din 29 dec. 2026 (GDPR, aprobat de Paul), punctul 1 cere **datele din buletin**, nu o copie, pentru contract și factura de avans. Textul e scris direct în PDF-urile scurte (`cp-*scurt*`) și în `pers-*.pdf`; ofertele complete nu au acești pași |
| `qr.js` | QR-ul de la bar, cererile de ofertă, pagina publică `bar.html` |
| `cereri.js` | **Ce a cerut clientul**: preferințele și detaliile din portal, afișate în fișa evenimentului (Paul le ia din contract, barmanii din `config/cereri`, fără preț și fără discuții) |
| `meniu-pers.js` | **Meniul personalizat** al evenimentului (în Fișa): deschide Claude, pe abonamentul lui Paul, cu cererea gata scrisă; poza cu tema se copiază (calculator) sau pleacă prin „Trimite către” (telefon), fiindcă linkul duce doar text; meniul gata (PDF/poze) se pune înapoi în fișă: paginile în `config/meniu-<cod>`, originalul în Drive |
| `meniu.js` | Aducerea rețetarului la Meniul 2026 de pe site, o singură dată (rețetele au și câmpurile pentru meniul clienților) |
| `cp-core.js` | Logica comună, fără ecran: regulile de urmărire a cererilor, șabloanele mesajelor, rezumatul săptămânii și emailul. O folosesc aplicația (`window.CPCore`), emailul de luni (`tools/rezumat/`) și testele |
| `rezumat.js` | Calculul săptămânii pentru restanțe; salvează în `privat/rezumat` fișa săptămânii și ce lipsește din stoc, pentru emailul de luni (oprit) |
| `reguli-firestore.txt` | Regulile de securitate Firebase (se pun manual în consolă) |

Serverul (Firebase Functions) e în `functions/`: funcția `postariProgramate` publică la 10 minute postările programate (logica în `functions/social.js`, testată de `tests/social.test.js`). Instalarea: `functions/README.md`.

Pagini separate, în rădăcină: `portal.html` (portalul clientului) și `bar.html` (pagina invitaților de la bar).

## Ce e comun cu site-ul (`site-nou/`)

- **Meniul**: rețetarul din aplicație e singura listă. Ajunge public în `bar/info` (Firestore), de unde îl citesc pagina Meniu de pe site, portalul clientului și pagina de la bar.
- **Prețurile**: `site-nou/preturi.js`. Îl citesc pagina Oferte, calculatorul vechi de pe WordPress și aplicația (pus în `index.html` la construire).
- **Aspectul**: paleta și fonturile site-ului (crem, auriu, verde; Anton + Barlow) în aplicație, `portal.html` și `bar.html`.
- **Portalul pe domeniu**: `site-nou/wp/snippet-portal.php` (WPCode) îl afișează la `cocktailphilosophy.ro/portal/`.
- Paginile site-ului (prima pagină, Nunți, Oferte, Corporate, Petreceri) afișează prețurile prin `site-nou/preturi-pagina.js`, care citește `site-nou/preturi.js`: exemplele de preț, Pachet barmani, Pachet Final de An (`finalDeAn`) și avansul. Un preț schimbat în `preturi.js` se schimbă peste tot (pe site în maxim ~10 minute).

## Cererile de ofertă: urmărirea

La Contracte → Cereri de ofertă, blocul **De făcut** arată cine așteaptă după tine, în ordinea importanței:

| Pas | Când apare | Ce faci |
|---|---|---|
| Fără răspuns | o cerere nouă, fără contact (întârziată după 24 h) | WhatsApp cu primul mesaj gata scris, Sună sau „Am vorbit deja” |
| Oferta nu e trimisă | ai vorbit cu clientul acum 2 zile, dar n-ai trimis oferta | Fă oferta |
| Revenirea 1 | la 3 zile după ofertă, fără răspuns | WhatsApp cu mesajul de revenire (cu „data e încă liberă”, dacă e liberă) |
| Revenirea 2 | la încă 4 zile, fără răspuns | Ultimul mesaj, politicos |
| Închide | la 7 zile după ultima revenire | Marchează pierdută („Nu a mai răspuns”) |

Orice pas se poate amâna, iar orice acțiune se poate anula imediat. „A răspuns” pornește revenirile de la zero.
Pe cerere se salvează: `contactAt`, `fu` (revenirile), `clientAt`, `amanat`. Regulile (zilele) sunt în `cp-core.js` → `REGULI`.
Mesajele se schimbă din aplicație: **Mesajele de WhatsApp**, jos în cardul cererilor. Se salvează în `privat/sabloane`.
Numărul de cereri care așteaptă apare pe tabul Contracte și pe iconița aplicației instalate pe telefon.

## Teste

```bash
npm ci
```

```bash
npm test
```

`tests/app.test.js` pornește `index.html` cu un Firebase simulat (`tests/fake-firebase.js`, date în `tests/date-test.js`),
deschide toate taburile și verifică cererile și restanțele; `tests/pasi.test.js` verifică pașii și navigarea. `tests/core.test.js` verifică regulile, `tests/site.test.js` verifică site-ul,
`tests/salvare.test.js` verifică să nu se piardă ce scrii (fără internet, la erori, la un contract început), `tests/asistent.test.js` verifică chatul din Săptămâna (cu Gemini simulat), iar `tests/build.test.js` verifică dacă `index.html` e construit din sursele actuale. Pe GitHub rulează singure la fiecare modificare
(`.github/workflows/verificare.yml`). Cu `CP_SHOTS=capturi npm test` se salvează și o captură de ecran.

## Demo (`demo.html`)
Aceeași aplicație, cu date inventate, pentru arătat altora. `build.sh` o reface singur la fiecare construire (`demo/demo.py`), deci e mereu la zi.
- `demo/paza.js`: memoria browserului separată de a aplicației adevărate, ieșirile (WhatsApp, telefon, Drive, portal) blocate. Regula de securitate a paginii închide internetul, în afară de bibliotecile publice.
- `demo/baza.js`: Firebase simulat, în memorie; la reîncărcare totul revine la început. `demo/date.js`: clienți, evenimente, bani, calculate față de ziua de azi. `demo/retete.json`: rețete inventate.
- Dacă `demo.py` se oprește cu „demo: …”, s-a schimbat în aplicație o bucată pe care o înlocuiește: actualizează înlocuirea, nu o scoate.
- Un modul nou cu nume, sume sau rețete reale scrise în cod: adaugă înlocuirea și cuvântul în lista de verificare de la finalul lui `demo.py`.
