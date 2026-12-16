# Voortgang

Korte logboekregels, nieuwste bovenaan. Alleen gecontroleerde feiten; plannen staan in [PLAN.md](PLAN.md). Geen privéveldwaarden, klantgegevens of secrets. Details van oudere stappen staan in de Git-geschiedenis.

## Huidige stand

- Winkel live op Cloudflare Workers, met Supabase voor gegevens, foto's en login. Nog geen winkelplatform of echte betaling.
- Invoer: de haakjes-intake staat live sinds 14 december 2026 (migratie en functies `regisseur` en `haakje` uitgerold, op Gemini). Sinds 15 december ook de kennisbank en het meegeven van Nikki's eigen Gemini-gesprek (plakken; een deellink wacht op de Cloudflare-sleutel). Nog niet getest met een echte inlog en foto's. Het oude Nieuw stuk werkt als terugval.
- AI: Gemini voor fotoanalyse, smaakvolgorde en zoeken (betaald, maandlimiet € 10). Grondregels sinds 14 december 2026: [AI-SAMENWERKING.md](AI-SAMENWERKING.md).
- Feedback: Nikki via het potlood en per mail; de dagelijkse controle draait om 15:00.

## Logboek

### 16 december 2026 — Gemini-gesprek per haakje (PR, wacht op akkoord Martijn)
- Op verzoek van Martijn: de regisseur geeft per haakje één zin uit Nikki's Gemini-gesprek ("Uit je Gemini-gesprek: …") en het stukje gesprek over dat onderdeel; de specialist van dat haakje krijgt dat stukje mee. Geen migratie; functies `regisseur` en `haakje` gewijzigd. Details: [GEMINI-GESPREK.md](haakjes-intake/GEMINI-GESPREK.md).
- Gecontroleerd lokaal (Node 22, niet 24): `npm test` 159/159, volledige `npm run test:browser`, `npm run check`. Niet uitgerold; echte Gemini niet getest.

### 16 december 2026 — haakjes in elk stuk live
- Na akkoord van Martijn: migratie `add_ai_hooks` uitgevoerd via `scripts/apply-migration.mjs` (functie bestaat; alleen ingelogde gebruikers mogen hem aanroepen, anoniem niet) en PR #90 gemerged. Live gecontroleerd: de knop Haakjes is weg en de nieuwe code staat in `views.js`. De ronde voor de 3 oude stukken start zodra Nikki Jouw collectie opent; nog niet gezien met een echte inlog.

### 15 december 2026 — haakjes in elk stuk (PR #90)
- Op verzoek van Martijn: Nieuw stuk opent het haakjesscherm, de knop Haakjes is weg, en een opgeslagen stuk opent met zijn bewaarde haakjes en gesprekken. Oude stukken krijgen in één ronde haakjes van de regisseur (Martijns keuze), via de nieuwe functie `add_ai_hooks` (migratie `20261216090000_add_ai_hooks.sql`, alleen toevoegend). Details: [haakjes-intake/README.md](haakjes-intake/README.md#haakjes-in-elk-stuk-15-december-2026).
- Live gecontroleerd (alleen lezen): 3 stukken (2 in de boetiek, 1 verkocht), geen van drieën heeft haakjes.
- Gecontroleerd lokaal (Node 22, niet 24): `npm run build`, `npm test` 156/156, volledige `npm run test:browser` inclusief `tests/haakjes-elk-stuk-browser.cjs`, `npm run check`. Echte Gemini en een echte inlog niet getest.

### 15 december 2026 — kennisbank en Gemini-gesprek uitgerold
- Op verzoek van Martijn vanuit de agentomgeving uitgerold (PR #87 en #88 stonden al op `main`). Migratie `part_knowledge` via `scripts/apply-migration.mjs`; tabel `part_notes` bestaat (leeg). Functies `haakje`, `regisseur` en `gesprek` uitgerold; zonder inlog antwoorden alle drie `LOGIN_REQUIRED`.
- Cloudflare-secrets `CLOUDFLARE_ACCOUNT_ID` en `CLOUDFLARE_BROWSER_TOKEN` nog niet gezet: plakken van een gesprek werkt, een deellink nog niet. Nog niet getest met een echte inlog, foto's of een gesprek.

### 15 december 2026 — eigen Gemini-gesprek meegeven op Haakjes (PR #88)
- Op verzoek van Martijn: Nikki kan op het scherm Haakjes een deellink of de tekst van haar eigen Gemini-gesprek meegeven; de regisseur gebruikt het om velden en haakjes in te vullen, met per gegeven één zin uitleg. Nieuwe functie `gesprek` (link lezen via Cloudflare Browser Run), regisseur uitgebreid; geen migratie. Details: [GEMINI-GESPREK.md](haakjes-intake/GEMINI-GESPREK.md).
- Gecontroleerd lokaal (Node 22, niet 24): `npm run build`, `npm test` 147/147, volledige `npm run test:browser` inclusief `tests/gemini-gesprek-browser.cjs`, `npm run check`. Niet uitgerold; echte Gemini, Cloudflare en een echte deellink niet getest.

### 15 december 2026 — kennisbank voor de specialisten (PR #87)
- Op verzoek van Martijn nu al gebouwd, vóór Nikki's test, zodat haar eerste correcties meteen meetellen. Stap 2 van [SPECIALISTEN-PLAN.md](SPECIALISTEN-PLAN.md): een specialist krijgt bij elk gesprek wat Nikki eerder bij hetzelfde onderdeel vaststelde (haakjes met herkomst `mens`, verbeterde en weggehaalde AI-voorstellen) en haar notities. "Onthoud: …" in een gesprek bewaart haar eigen woorden bij dat onderdeel.
- Migratie `20261215130000_part_knowledge.sql` (alleen toevoegend: tabel `part_notes`, functies `add_part_note` en `part_knowledge`, alleen voor de server). Functie `haakje` gewijzigd. Het scherm verandert niet; een weggehaald AI-voorstel bewaart nu ook zijn onderdeel.
- Gecontroleerd lokaal (Node 22, niet 24): `npm test` 145/145, `npm run test:browser`, `npm run build`, `npm run check`. **Niet uitgerold**: deze omgeving heeft geen Supabase-sleutel. Uitrollen: [LIVEGANG.md](LIVEGANG.md#haakjes-intake-uitrollen).

### 14 december 2026 — specialisten per onderdeel (PR #84, uitgerold)
- Elk haakje krijgt een open onderdeel (knopen, ritsen, voering, …), bewaard in `garment_hooks.part` (migratie `20261215090000_hook_parts.sql`, alleen toevoegend). Acht kernonderdelen hebben een eigen specialist met vakkennis; elk antwoord legt ook kort uit waaraan je iets herkent. Specialisten draaien standaard op het model van de regisseur.
- Het feedbackpotlood op Haakjes staat linksboven in de foto, zoals in de winkel; rechtsonder bedekte het de knoppen van de gegevens.
- Uitgerold op 14 december 2026: migratie `hook_parts` via `scripts/apply-migration.mjs`, functies `regisseur` en `haakje`. Gecontroleerd: kolom `part` bestaat, beide functies antwoorden `LOGIN_REQUIRED` zonder inlog. Nog niet getest met een echte inlog en foto's.

### 14 december 2026 — haakjes-intake uitgerold
- Op verzoek van Martijn vanuit de agentomgeving uitgerold met de Supabase-beheersleutel van deze omgeving. Migratie `garment_hooks` via de migratie-API (de gewone SQL-route is alleen-lezen); de drie tabellen bestaan. Functies `regisseur` en `haakje` uitgerold; zonder geldige inlog antwoorden ze `LOGIN_REQUIRED`, net als `analyse`.
- Geen Claude-sleutel gezet: beide functies gebruiken Gemini. Nog niet getest met een echte inlog en foto's.
- Let op: de migratie-API legt de migratie vast onder een eigen versienummer, niet `20261213090000`. Controleer bij een volgende `db push` eerst `migration list` (zoals bij `more_photos_brand`).

### 14 december 2026 — oude prototypes weggehaald (PR)

De oude HTML-proeven in `concept/` (site-skelet, proefapp, invoerprototype, invoergesprek), de verbonden demo in `demo/`, het bouwscript ervan en drie losse tests zijn verwijderd. De winkel (optie B) en het zoekgesprek blijven. De bouw van de website gebruikte ze niet; de bouwtest is ingekort tot de bronnen die wel worden gebruikt. Build, tests, browsertests en check slagen.

### 14 december 2026 — maten in elke eenheid, met marge (PR, niet uitgerold)
- Haakjes-intake: inches worden omgerekend naar cm. De functie `haakje` geeft per maat marge, zekerheid en bron. Een schatting van de AI blijft `ai` en toont "±". Marge en zekerheid staan in het AI-verslag (alleen beheer). Geen migratie.
- Gecontroleerd: `npm test` 140/140 (3 nieuwe of aangepaste tests falen op de oude code), `npm run test:browser`, `npm run check`.

### 14 december 2026 — melding bij beschermde soorten (PR, niet uitgerold)
- Haakjes-intake: de regisseur geeft `soortmelding` (`geen`, `honden-kattenbont` of `cites`). Het scherm toont een vaste tekst met de mogelijke gevolgen. Die blokkeert niets en wordt bij opslaan vastgelegd in het AI-verslag (alleen beheer). Geen migratie.
- Gecontroleerd: `npm test` 138/138, `tests/haakjes-browser.cjs` op 390 en 320 px.

### 14 december 2026 — twijfel als "vermoedelijk" in de winkel (PR)
- Review van Codex op de gemergede PR #78: een bontsoort met twijfel kwam als feit in de winkel. Nu wordt een bontsoort, merk of periode met twijfel "Vermoedelijk …". Een titel van de AI met zo'n soort wordt opnieuw samengesteld, zonder de soort. De regisseur noemt in titel en beschrijving geen soort of periode waarover hij twijfelt.

### 14 december 2026 — bontsoort als gewoon voorstel (PR, niet uitgerold)
- Haakjes-intake: de regisseur vult de bontsoort in zoals de andere velden en geeft een lijst `twijfel`; die velden krijgen een vraagteken. Merk mag hij invullen zonder leesbaar label, met twijfel. `supabase/functions/regisseur` gewijzigd, nog niet uitgerold (de haakjesfuncties staan nog niet live).
- Gecontroleerd: `npm test` 137/137 (3 nieuwe of aangepaste tests falen op de oude code), `tests/haakjes-browser.cjs` op 390 en 320 px.

### 14 december 2026 — nieuwe AI-grondregels en documenten opgeschoond
- Martijn: de AI doet het werk, Nikki houdt de regie. Eén tik "Klaar voor de winkel", geen controle per veld. Een melding (geen blokkade) bij beschermde soorten. "Vermoedelijk …" mag in de winkeltekst. Maten in elke eenheid, met marge en zekerheid. Airtable vervalt.
- Documenten samengevoegd en ingekort. Verwijderd: ACCESS, COLLABORATION, PROJECT, FUNCTIONALITEIT, LEREN-VAN-NIKKI, BEHEER-PLAN, BEHEER-ONTWERPBRIEF, BEHEER-PR-REEKS en de twee verwerkte reviews. Nieuw: [AI-SAMENWERKING.md](AI-SAMENWERKING.md) en [BEHEER.md](BEHEER.md).

### 13 december 2026 — haakjes-intake gebouwd (niet uitgerold)
- Nieuw invoerscherm **Haakjes** (knop naast de titel in Jouw collectie), naast Nieuw stuk: zie [haakjes-intake/README.md](haakjes-intake/README.md) voor wat het doet, de regels en schermafbeeldingen op 390, 320 en 1000 px. Het oude Nieuw stuk en de winkel zijn niet veranderd.
- Server: functies `regisseur` en `haakje`, één adapter voor Gemini en Claude, en de migratie `20261213090000_garment_hooks.sql` (haakjes, gesprekken, correcties, alleen voor beheerders, opslaan in één transactie).
- Gecontroleerd: `npm run build`, `npm test`, `npm run test:browser`, `npm run check`, met nagebootste diensten. **Niet uitgerold naar Supabase; echte Gemini en Claude niet getest.** Zolang de migratie en functies niet live staan, meldt het nieuwe scherm dat meekijken niet is ingesteld en dat opslaan nog niet kan; het concept blijft op het toestel. Uitrollen: [LIVEGANG.md](LIVEGANG.md#haakjes-intake-uitrollen).

### 13 december 2026 — plan haakjes-intake goedgekeurd
- Brief en referentiedemo voor de nieuwe invoerkant staan nu in [docs/haakjes-intake/](haakjes-intake/haakjes-intake-brief.md); Martijns besluiten en de afwijkingen van de brief staan in sectie 11 daarvan. Nog niets gebouwd; volgende stap is het scherm met haakjes zonder AI.
- Afspraken voor de invoerkant toegevoegd aan `CLAUDE.md` (PR #75, gemerged).

### 27 november 2026 — dagelijkse controle
- Acht nieuwe opmerkingen van Nikki (records 38–45); geen mail. Alles voorgelegd aan Martijn of lag er al; niets gerepareerd. Zie [FEEDBACK-OPVOLGING.md](FEEDBACK-OPVOLGING.md).
- Gecontroleerd: live website laadt zonder JavaScript-fouten op 390 px en `views.js` is gelijk aan `main`; CI op `main` groen; logboek Edge Functions zonder fouten.
### 26 november 2026 — Mijn smaak zonder tekst (PR, wacht op akkoord Martijn)
- Codex bouwde issue #72 op branch `codex/issue-72-taste-chips` (kaartjes met duimpje en kruisje, plusknop met hooguit twaalf kenmerken uit de collectie, geen vrije invoer). Claude controleerde de wijziging en voegde toe dat iets met "minder van" niet in het plus-lijstje staat, met test.
- Gecontroleerd lokaal (Node 22): `npm test` 116/116, `npm run check`, volledige `npm run test:browser`.
### 25 november 2026 — winkel: titel en inzoomen (PR #71)
- PR #71 gemerged na review door Codex (twee punten opgelost: focus blijft in het fotovenster, puntjes in het midden). Live gecontroleerd: `views.js` bevat de nieuwe code, de pagina laadt zonder JavaScript-fouten. Nikki gemaild met vijf titelvarianten als plaatjes.
### 24 november 2026 — feedback Nikki (25 opmerkingen, 1 mail)
- Klein opgelost en zelf gemerged volgens "Dagelijkse controle": PR #69 (keuzes en teksten in Nieuw stuk) en de PR met opmaakreparaties (scrollen, getypte tekst, overzicht). Beide staan direct live via Cloudflare. Details en de voorstellen voor Martijn: [FEEDBACK-OPVOLGING.md](FEEDBACK-OPVOLGING.md).
- Gecontroleerd lokaal (Node 22): `npm test` 116/116, volledige `npm run test:browser` inclusief `tests/nikki-24-november-browser.cjs`.
- Bekend in de agentomgeving: de live winkel laadt in een browser vanuit deze omgeving geen stukken (Supabase antwoordt 401), omdat de netwerkproxy de geheime sleutel aan browserverzoeken toevoegt. Echte bezoekers krijgen 200 (gezien in het logboek). Live-controles door agents kijken daarom alleen of de pagina en `views.js` laden.
### 23 november 2026 — uitrol feedbackreparaties (PR #66)
- PR #66 gemerged (`d0ef192`); Cloudflare bouwde `main`. De website zelf is vanuit de agentomgeving niet bereikbaar en dus niet bekeken.
- Op verzoek van Martijn uitgerold via de Supabase Management API (eigen sleutel met alleen logboek lezen, migraties en Edge Functions; geen API keys, secrets of billing):
  - Migratie `20261122090000_more_photos_brand.sql` toegepast. Live gecontroleerd: `valid_garment` staat 16 foto's en `brand` toe, `valid_internal_images` begrenst op 16 in totaal, `internal_images_array` op 15; het ene bestaande stuk blijft geldig; anon heeft geen toegang tot `valid_internal_images`, staff kan opslaan.
  - Functie `analyse` versie 15 uitgerold (gelijk aan `main`). Live gecontroleerd zonder betaalde aanroep: preflight 204, zonder login 401 `LOGIN_REQUIRED`, vreemde herkomst 403 `ORIGIN_DENIED`. Een echte analyse met beheerderslogin is nog niet gedaan.
- **Volgnummer migratie:** de Management API registreerde de migratie als `20261123193322` in plaats van `20261122090000`. Rechtzetten kon niet met deze sleutel (geen vrije schrijfrechten op de database). Zie [LIVEGANG.md](LIVEGANG.md#feedback-19-november-uitrollen) vóór een volgende `db push`.
- Google: het project van de winkelsleutel heeft betaling aan (Tier 1), is hernoemd naar de winkelnaam en heeft een maandlimiet van € 10 in AI Studio plus een budgetwaarschuwing bij 80 % (€ 8) in Cloud Billing. De sleutel is niet vervangen; in Supabase is niets aan de Gemini-instellingen veranderd. Model fotoanalyse: `gemini-3.8-flash` (gezien in het logboek van 19 november).
- Volgende stap: Nikki test op haar telefoon (Samsung S24); daarna `review_notes` en het `analyse`-logboek lezen.

### 22 november 2026 — testfeedback Nikki van 19 november
- Zes opmerkingen uit `review_notes` gelezen (niet gewijzigd); afhandeling in [FEEDBACK-OPVOLGING.md](FEEDBACK-OPVOLGING.md). Functielogboek `analyse` gelezen via een alleen-lezen Management-API-sleutel: twee keer `HTTP_503 UNAVAILABLE` en één `TIMEOUT` met `gemini-3.8-flash` en 8 foto's.
- Op branch `claude/feedback-19-november`: meerdere concepten op het toestel met rode kaart en het aantal resterende stappen in Jouw collectie (Bewerken wist geen concept meer), terugpijltje naar Jouw collectie vanaf fotoscherm en overzicht, grotere foto met schermvullende weergave, fotokiezer `image/*`, 16 foto's, foto-rollen (nieuw: Kraag) en notitie naar Gemini, gerichte labelvragen en een merkvraag, opnieuw proberen en reservemodel in `analyse`.
- Nieuwe migratie `20261122090000_more_photos_brand.sql` (16 foto's, optioneel `brand`), lokaal met PGlite getest; niet live toegepast. Functie `analyse` niet uitgerold.
- Gecontroleerd lokaal (Node 22, niet 24): `npm test` 115/115 (na de Codex-review), volledige `npm run test:browser` (incl. nieuwe `tests/feedback-browser.cjs`), `npm run check`, `git diff --check`. Live Gemini/Supabase en een echte Android-telefoon niet getest. [Beelden vóór/na](screenshots/feedback-19-november/README.md).

### Vóór 20 november 2026 (kort)
- **18 november 2026:** zoeken als gesprek in de echte winkel.
- **17 november 2026:** mock zoeken: hulpstand, uitvergroten, links.
- **16 november 2026:** mock: zoeken als gesprek; feedbackreparaties (herstel van een uitgevallen sessie).
- **15 november 2026:** Nieuw stuk praat natuurlijker (bovenop PR #58); Nieuw stuk is een gesprek (in de app); verkoopprijs bijhouden; mock Nieuw stuk als gesprek, versie 2; mock: Nieuw stuk als gesprek; Jouw collectie als fotoraster; vijf aanpassingen aan de boetiek; oude opslagfunctie afgesloten; review door zes Fable-agents verwerkt; concepten bewaren; codereview Gemini verwerkt; review gebruiksvriendelijkheid verwerkt; na verversen terug op hetzelfde scherm; opslaan bij bewerken op de telefoon; 8 foto's, foto's alleen voor controle en het Gemini-voorstel bewaard.
- **14 november 2026:** smaakfunctie live, Gemini nog in terugval; Wachtwoord vergeten; migraties `personalise_usage` en `review_notes` live; PR #36 op de gemergede fase 0.
- **13 november 2026:** fase 0 gecorrigeerd voor eigen PR.
- **12 november 2026:** beheer fase 0, stap 2 voorbereid voor review; opslag geblokkeerd, plannen voor de beheerkant.
- **11 november 2026:** Mijn smaak (onderdeel 4, PR #27); livegang voorbereid; delen en stuklinks (onderdeel B).
- **10 november 2026:** Gemini-review verwerkt; persoonlijke volgorde met AI (onderdelen 5 en 6); besluiten Martijn verwerkt, Mijn favorieten en Betalen; smaakprofiel: datamodel, signaalverwerking, prompt en controle; frontendplan in losse onderdelen, winkelmand gebouwd; Collectie en Mijn items ingevuld; geldende versie van de winkel vastgelegd; lege vakjes in de onderrij terug; onderrij zonder lege vakjes, meer foto op lage schermen; review van PR #19 verwerkt.
- **9 november 2026:** cloudwinkel volgt optie B; optie B vastgelegd als ontwerpbron; ontwerp Ontdekken optie B vastgelegd.
- **5 november 2026:** fotonavigatie op de startpagina hersteld.
- **4 november 2026:** Supabase-pilot ingericht; cloudopmaak voor desktop en lege collectie; opgeslagen foto's hergebruikt; bouwankers gecontroleerd.
- **3 november 2026:** review cloudpilot verwerkt; Supabase/Gemini-cloudpilot voorbereid.
- **1 november 2026:** voorbereiding voor Nikki en Gemini; foto's in skelet en stijlbord; stijlknop voor Nikki; review Codex verwerkt; invoerscherm als checklist; invoerprototype; skelet v0.3; skelet v0.2; websiteskelet; Claude neemt over van ChatGPT/Codex.
