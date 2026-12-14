# Ontwerpbronnen

Deze map bevat de ontwerpbron van de winkel en een paar oudere prototypes.

## Ontdekken, optie B (gekozen ontwerp, november 2026)

[ontdekken-optie-b.html](ontdekken-optie-b.html) is het gekozen ontwerp voor het shopscherm, overgenomen uit het Claude Design-canvas. Eén zelfstandig bestand, werkt offline. Dit is het uitgangspunt voor verder werk (ook in ChatGPT/Codex); verander de indeling niet zonder overleg met Martijn.

- **Indeling (van boven naar onder):** merknaam links met accounticoon rechts; grote omlijste foto; daaronder naam en prijs als twee subtiele knoppen van 44 px; onderaan in een zacht eigen vlak het vorige stuk (met terugpijltje), de drie volgende stukken en de menuknop.
- **Smalle schermen (akkoord Martijn):** onderste knoppen blijven minimaal 44 × 44 px met dezelfde verhouding 52:64. De tussenruimte mag van 8 naar 6 px; past de rij dan niet, blijven twee volgende stukken over. Op 390 px verandert niets. Deze regel geldt voor de referentie én de cloudpilot.
- **Foto:** opzij vegen of de pijltjes in de foto voor andere foto's van hetzelfde stuk; omhoog/omlaag vegen (of scrollen) voor een ander stuk; twee keer tikken om in te zoomen. Hartje en delen staan rechtsonder in de foto, de bolletjes onderin.
- **Naam:** opent een venster dat uit de knop groeit, met verkooptekst en platte maten (plaatshouders).
- **Prijs:** één tik legt het stuk in de winkelmand of haalt het eruit. Bevestiging: de knop kleurt donkerder en het mandje achter het bedrag krijgt een vinkje. Geen venster.
- **Menu:** Collectie, Mijn items, Winkelmand. De winkelmand toont de gekozen stukken met totaal; afrekenen doet nog niets.
- **Ontwerpregels:** geen tekst over foto's; knoppen minstens 44 px; universele iconen zonder woorden; alles op elk scherm op dezelfde plek; tekst minstens 16 px; geen verzonnen materiaal-, maat- of herkomstclaims.
- **Stijl:** lichte, warme basis (achtergrond `#FAF6F0`, tekst `#2E2420`, knoppen `#F3ECE3`), lettertype Newsreader met Georgia als terugval. Andere stijlen voor Nikki staan alleen in een privé-artifact.
- **Foto's:** de sfeerfoto's uit het ontwerp staan niet in Git (beeldrechten, herkenbare personen). Het bestand toont getekende jassen. Eigen foto's kunnen lokaal in `concept/fotos/` (genegeerd door Git) via het veld `foto` in de lijst met stukken.
- **Controle:** `node tests/ontdekken-optie-b.cjs` (Playwright) op 390 en 320 px, offline.
- **Cloudpilot:** de build in `app/` leest deze HTML/CSS rechtstreeks en vult hem via de bestaande NikkiStore met de publieke catalogus en beveiligde fotolinks. De menu-bestemmingen zijn daar alleen plaatshouders; het mandje bewaart lokaal stuk-ID's, zonder checkout. `npm run test:browser` vergelijkt de app met deze referentie op 390, 320 en 280 px. Zie [schermafbeeldingen](../docs/screenshots/README.md).

## Zoeken als gesprek (mock, november 2026)

[zoeken-gesprek.html](zoeken-gesprek.html): de zoekbalk uit bovenbalk B ("Wat zoek je?") als gesprek voor bezoekers. Martijn koos op 16 november 2026 voor een zoekbalk en voor variant B. De mock blijft de ontwerpbron met nagespeelde AI en voorbeeldstukken. De implementatie in de echte winkel staat beschreven in [het frontendplan](../docs/FRONTEND-PLAN.md#zoeken-als-gesprek).

- **Telefoon:** geen apart scherm. Het gesprek leeft in de zoekbalk: daaronder één zin en hooguit één rij knoppen. De gevonden stukken staan in de grote foto en de onderrij (vier vakjes, leeg en uit als er minder zijn). Wie gaat bladeren, ziet de strook inklappen tot één regel ("2 van 3"); "Verder vragen" opent hem weer. Het kruisje in de zoekbalk stopt het zoeken.
- **Laptop (vanaf 900 px):** het hele gesprek in een kolom naast de winkel, met de gevonden stukken als raster.
- **Hulp bij zoeken (17 november):** een knop rechtsboven (schuifjes, waar in optie B het accounticoon stond) met vier standen: *Uit* (geen AI; de zoekbalk zoekt op woorden zoals de Collectie-zoekfunctie, op de laptop verdwijnt de gesprekskolom), *Zakelijk* (korte antwoorden, alleen knoppen om te verfijnen), *Gewoon* (standaard) en *Meer uitleg* (zegt ook waarom, bijvoorbeeld wat "warm" betekent). De keuze wordt in de browser onthouden.
- **Uitvergroten:** op de telefoon opent in de echte winkel de hele strook (ook de zin zelf) het hele gesprek (alles wat gevraagd en geantwoord is); een tik op een stuk of het verkleinicoon sluit het weer. Op de laptop staat het hele gesprek al in de kolom.
- **Links:** een stuk dat het gesprek bij naam noemt, staat cursief in de zin en als knop eronder ("Lange wollen jas · € 180 →"); een tik toont het in de grote foto. Ook in het teruggekeken gesprek.
- **Terughoudend aanraden:** stukken alleen bij naam als er hooguit twee zijn (of één "dichtbij" als niets past); geen "perfect voor jou" of andere aanprijzing; bij veel uitkomsten blader je zelf.
- **Regels:** hooguit één vervolgvraag, en alleen als die helpt (bont, lengte, prijs). Maat alleen als de bezoeker erom vraagt: meet een jas die goed zit plat van oksel tot oksel; het antwoord zegt "past waarschijnlijk", nooit "jouw maat". Niets gevonden: eerlijk zeggen en iets dichtbij voorstellen. Alleen kenmerken uit de catalogus.
- **Controle:** `node tests/zoeken-gesprek.cjs` op 390, 320 × 568 en 1280 px, offline. Schermafbeeldingen in `docs/screenshots/zoeken-gesprek/`.

## Oudere prototypes

`site-skeleton.html`, `nikki-proefapp.html`, `start-hier-nikki.html`, `intake-prototype.html`, `invoer-gesprek.html` en `NIKKI-PROEFAPP-VOOR-GEMINI.txt` zijn eerdere proeven. Ze zijn geen uitgangspunt meer voor de winkel of de invoer. De invoer gaat verder met de [haakjes-intake](../docs/haakjes-intake/README.md) en de [AI-grondregels](../docs/AI-SAMENWERKING.md). Deze bestanden en hun tests worden in een aparte PR weggehaald.
