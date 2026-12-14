# Opvolging van testfeedback (review_notes)

## Ronde 4: acht opmerkingen van 27 november 2026

Gelezen uit `public.review_notes` (records 38–45, alleen lezen), telefoon 384 × 693, rond 11:00. Geen mail van Nikki. Logboek: twee analyses in Nieuw stuk (10:53 en 10:59 UTC) en één `begrijp` en één `personalise`, allemaal geslaagd; geen "analyse failed" of "analyse retry". Niets klein genoeg om zelf te repareren: alles raakt de winkel, de Gemini-functie of is een nieuwe functie.

| # | Opmerking (scherm) | Afhandeling |
|---|---|---|
| 38, 44 | Hele foto tonen zonder te hoeven tikken (winkel) | Ligt al bij Martijn als voorstel (#32, foto niet goed in beeld). Nu drie keer genoemd. |
| 45 | Klein fotootje toont de mouw in plaats van de hele jas (winkel) | **Voorstel Martijn**: oorzaak is de goedgekeurde "hoofdfoto per bezoeker"; Gemini mag nu elke foto kiezen, ook een close-up. Aanbeveling: alleen voor- of achterkant als hoofdfoto toestaan (functie `personalise`). |
| 39, 40 | "Zakken" ontbreekt bij "Wat staat er op foto …" (Nieuw stuk) | **Voorstel Martijn**: de lijst staat ook in de Gemini-functie `analyse`, dus de functie moet opnieuw uitgerold worden. Aanbeveling: toevoegen, met een gerichte vraag over de zakken. |
| 41 | Analyse gaat niet door als ze ondertussen iets anders op de telefoon doet (Nieuw stuk) | **Voorstel Martijn**: de telefoon pauzeert de pagina op de achtergrond; de server gaf wel antwoord (10:59, geslaagd). Aanbeveling: het antwoord kort op de server bewaren en bij terugkeer ophalen, zodat er niet opnieuw betaald hoeft te worden. |
| 42 | Maatsuggestie (Nieuw stuk) | **Voorstel Martijn** (nieuwe functie): maten uit foto's zijn onbetrouwbaar zonder meetlint in beeld; aanbeveling voorlopig niet, hooguit later met een meetlint op de foto. |
| 43 | Prijssuggestie (Nieuw stuk) | Ligt al bij Martijn (#23). |

## Ronde 3: 25 opmerkingen en één mail van 24 november 2026

Gelezen uit `public.review_notes` (records 13–37, alleen lezen) en één mailantwoord op het voorstelmailtje. Telefoon 384 × 693. Klein opgelost en zelf gemerged volgens "Dagelijkse controle"; groot voorgelegd aan Martijn.

| # | Opmerking (scherm) | Afhandeling |
|---|---|---|
| 13 | Helemaal naar beneden scrollen zonder dat de foto blijft staan (Nieuw stuk) | Opgelost: het hele scherm scrolt, de foto scrolt mee omhoog; de kop met terugpijl blijft staan. |
| 14 | Haas en konijn als aparte keuze | Opgelost (PR #69): Haas bij de bontsoorten. |
| 15 | Aangeven waar je wat ziet (kale plek) | **Voorstel Martijn**: per voorstel van Gemini de foto en een korte reden tonen. |
| 16 | Wat bedoel je met reparatie? | **Voorstel Martijn**, samen met 15. |
| 17 | Bontmanchetten bij een jas die helemaal van bont is | Opgelost (PR #69): bij volledig bont geen Bontkraag/Bontmanchetten, ook niet als voorstel. |
| 18 | Zakken, niet per se opgestikt | Opgelost (PR #69): keuze "Zakken". |
| 19, 22 | Getypte tekst verdwijnt bij een andere foto | Opgelost: wat Nikki typt blijft staan tot ze bevestigt. |
| 20 | Bontsoort in de titel | Opgelost (PR #69): tweede titelknop uit haar antwoorden, bijvoorbeeld "Heuplange nertsjas". |
| 21 | Geen omgeslagen boorden (tekst van Gemini klopt niet) | Nikki kan de tekst aanpassen; meegenomen in het voorstel over de kwaliteit van Gemini. |
| 23 | Graag een prijsvoorstel | **Voorstel Martijn**: er zijn nog te weinig verkopen met prijs om te vergelijken. |
| 24 | Waar is de titel? | Opgelost: "Nog geen titel – tik om er een te kiezen". |
| 25 | Prijs met twee cijfers achter de komma | Opgelost (PR #69): € 147,50. |
| 26 | Tekst past niet op de pagina (lange titel in het overzicht) | Opgelost: de titel loopt niet meer buiten de kaart. |
| 27 | "Volledig bont" in plaats van "Ja, helemaal" | Opgelost (PR #69). |
| 28, 29 | Niet kort; waarom een jack bij een bontjas | Opgelost (PR #69): "Kort jack" uit de modellen (lengte heeft een eigen vraag). |
| 30 | Bijzonderheden: standaardkenmerken apart, en ruimte voor het verhaal (herkomst, tijd) | **Voorstel Martijn**: indeling van de vragen. |
| 31 | Tekst onder elkaar (overzicht) | Opgelost: lange tekst staat onder zijn kopje. |
| 32 | Foto staat niet goed in beeld (winkel) | **Voorstel Martijn** (winkel voor bezoekers). |
| 33 | Op de foto klikken om in te zoomen (winkel) | Opgelost (PR #71, akkoord Martijn 25 november): één tik opent de foto schermvullend met inzoomen. |
| 34 | Titel niet goed zichtbaar (winkel) | Stijlkeuze bij Nikki: vijf varianten als plaatjes gemaild op 25 november; wacht op haar antwoord. |
| 35 | "Nog geen voorkeuren…" onduidelijk (Mijn smaak) | In PR (Martijn, 25–26 november): geen uitlegtekst meer; voorkeuren als kaartjes met duimpje, toevoegen via een vaste keuzelijst uit de collectie. Gebouwd door Codex (issue #72), aangevuld door Claude. |
| 36 | Tekst gaat door elkaar heen (informatievenster winkel) | Opgelost (PR #71): een lange titel blijft boven de tekst. |
| 37 | Winkelmandje ontbreekt op deze pagina (winkel) | **Voorstel Martijn** (winkel). |
| mail | Standaard lettertype in de mail | Opgelost in de instellingen van de dagelijkse controle (geen code). |

Tests: `tests/intake-steps.test.mjs` (keuzes, titel), `tests/feedback-browser.cjs` (€ 147,50) en nieuw `tests/nikki-24-november-browser.cjs` (scrollen, getypte tekst, overzicht) op 390 × 693 en 320 × 568.

## Ronde 2: zes opmerkingen van 19 november 2026


Gelezen uit `public.review_notes` (records 7–12, alleen lezen, niet gewijzigd), allemaal op een telefoon van 384 × 693. Nagespeeld in Chromium op 384/390 en 320 px. Logboek van de functie `analyse` gelezen via de Supabase Management API (alleen-lezen-sleutel van Martijn). Besluiten van Martijn op 21 en 22 november 2026.

| # | Feedback (scherm) | Oorzaak | Afhandeling |
|---|---|---|---|
| 1 | "Gemini wilt niet met mij werken" (Nieuw stuk) | **Zeker** (logboek): op 19 november twee keer `HTTP_503 UNAVAILABLE` en één keer `TIMEOUT`, model `gemini-3.8-flash`, 8 foto's. Google was overbelast; geen 429 (limiet), geen codefout. | Functie `analyse`: bij overbelasting na 2 s nog één poging, daarna een sneller reservemodel (`ANALYSE_FALLBACK_MODEL`, anders `PERSONALISE_MODEL`); bij een time-out direct het reservemodel. Samen < 150 s. Overzichtsfoto's gaan op 1024 px naar Gemini. Martijn zet betaling aan op een eigen Google-project voor de winkel (privacy, eigen limiet) en meldt het. |
| 2 | "Concept foetsie" (Jouw collectie, Bewerken) | **Zeker**: Bewerken op een opgeslagen stuk wiste het enige concept op het toestel (na een "Doorgaan?"-vraag). Concepten waren in Jouw collectie niet te zien. Nikki's concept van 19 november is niet terug te halen: het stond alleen op haar telefoon. | Meerdere concepten op het toestel, elk onder een eigen sleutel. Een ander stuk openen of Nieuw stuk bewaart het huidige eerst. Elk onaf nieuw stuk staat als kaart met een **rode rand** vooraan in Jouw collectie, met onder de foto hoeveel stappen de boetiek nog nodig heeft ("Nog 3 stappen"; Martijn, 22 november); één tik en ze gaat verder. Alleen opslaan of bewust weggooien (prullenbak, met vraag) wist een concept. Uitloggen vraagt of de concepten bewaard blijven. Verder werken op een ander apparaat: idee in [PLAN.md](PLAN.md). |
| 3 | "Foto galerij niet zichtbaar" (lege fototegel) | **Bevestigd door Martijn** (Samsung S24): het fotoveld vroeg om drie bestandstypen; Chrome op Android opent dan een bestandsbeheerder in plaats van de fotokiezer. | Fotoveld vraagt `image/*`: Android toont de gewone fotokiezer (met Google Foto's). Een foto die de app niet kan lezen (zoals HEIC) wordt nog steeds geweigerd met uitleg. **Niet getest op een echte S24**: Nikki probeert het na uitrol. |
| 4 | "8 foto's zijn te weinig" | Vaste grens van 8 in scherm, database en Gemini-functie. | **16 foto's** per stuk (Martijn). Migratie `20261122090000_more_photos_brand.sql`. Gemini krijgt alles: overzichtsfoto's op 1024 px, close-ups (Label, Kraag, Sluiting, Detail, Gebrek, Voering, alleen voor controle) scherp op 1600 px. |
| 5 | "Foto is heel klein" (vraag in Nieuw stuk) | **Zeker**: vraag en knoppen namen de ruimte; de foto werd 66 px hoog (384 px) en verdween op 320 px, waarbij de fotoknoppen over de tekst schoven. | De foto houdt een vast deel van het scherm (55% van het invoerscherm bij vragen, 62% op het fotoscherm); vraag en antwoorden scrollen samen eronder. Tik = schermvullend, vegen of pijlen voor de volgende foto, ook vegen op de grote foto. |
| 6 | "Terug knop werkt niet" (Stuk bewerken, overzicht) | **Zeker**: in het overzicht sprong het pijltje naar de laatste vraag en terug naar het overzicht, eindeloos. | Zoals Gmail en vergelijkbare apps: tussen de vragen één vraag terug; op het fotoscherm en in het overzicht terug naar Jouw collectie, met de invoer als concept bewaard. |

## Ronde 1: zes opmerkingen van 15 november 2026


Zes opmerkingen uit `public.review_notes` (CSV-export van Martijn, 16 november 2026). De export bevatte scherm, gemarkeerd element, rechthoek en viewport, maar geen schermafbeeldingen of buildversie. De oorspronkelijke records zijn niet gewijzigd en niet als afgehandeld gemarkeerd.

| # | Feedback | Afhandeling |
|---|----------|-------------|
| 1 | Onleesbare tekst bij Bewerken | Vermoedelijke testtekst. Behouden; geen reparatie afgeleid. |
| 2 | "Eigenlijk moet hier een searchbar, wat zoek je?" | Voorstel: zoekbalk boven de foto, gekoppeld aan de bestaande Collectie-zoekfunctie (zie ontwerpvoorstellen). Nog niet in de winkel. |
| 3 | Beheericoon ontbreekt; misschien GSF-logo en missie | Het icoon is bewust naar Shop → Beheer verplaatst. De vrijgekomen ruimte is meegenomen in het merkvoorstel. Geen missietekst verzonnen. |
| 4 | Merknaam en logo niet mooi/passend | Twee beperkte bovenbalkvarianten (A/B) binnen de bestaande winkelstijl. Keuze ligt bij Martijn; aanbeveling A. |
| 5 | Verkoopprijs automatisch invullen, automatisch verkocht na afrekenen | De vraagprijs werd al vooraf ingevuld. Nu één tik: **Verkocht voor € [vraagprijs]**. Echte betaling is afzonderlijk werk (zie hieronder). |
| 6 | Knopje doet niets | Betreft Jouw collectie: op dat scherm opende het hetzelfde scherm. Het knopje is nu uitgeschakeld en gemarkeerd als huidige pagina; vanuit Nieuw stuk blijft het de terugroute. |
