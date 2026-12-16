# Haakjes-intake: wat er gebouwd is

Stand van 13 december 2026. De opdracht staat in de [brief](haakjes-intake-brief.md) (besluiten in sectie 11), het voorbeeld in [haakjes-demo.html](haakjes-demo.html). **Gebouwd en getest met nagebootste diensten; niet uitgerold naar Supabase en niet getest met echte Gemini of Claude.** Uitrollen: zie [LIVEGANG.md](../LIVEGANG.md#haakjes-intake-uitrollen).

## Haakjes in elk stuk (15 december 2026)

Op verzoek van Martijn is Haakjes geen losse knop meer, maar de manier waarop elk stuk werkt.

- **Nieuw stuk** opent het haakjesscherm: foto's kiezen, en de regisseur zoekt meteen uit wat het stuk is en vertelt het met haakjes. Het ballonnetje voor Nikki's eigen Gemini-gesprek staat naast de foto's. De aparte knop Haakjes is weg.
- **Een opgeslagen stuk openen** gaat ook naar dit scherm, met de bewaarde haakjes, gesprekken en per gegeven `ai`/`mens`. Wat Nikki eerder invulde (zonder bekende herkomst) is van haar; een "Vermoedelijk …" van de AI wordt weer een voorstel met vraagteken. Opslaan gebruikt dezelfde versie en de al opgeslagen foto's (geen nieuwe upload). Berichten die dit scherm niet toont, zoals de kern van een eerder Gemini-gesprek, gaan ongewijzigd mee terug. Een niet-opgeslagen wijziging blijft op het toestel en komt terug bij openen, zonder rode kaart.
- **Oude stukken in één ronde** (Martijns keuze): na het laden van Jouw collectie kijkt de regisseur op de achtergrond één keer naar elk stuk zonder haakjes (ook verkochte). Zijn haakjes worden bewaard als voorstel van de AI met de nieuwe functie `add_ai_hooks` (migratie `20261216090000_add_ai_hooks.sql`, alleen toevoegend). Die verandert niets aan het stuk zelf (gegevens, versie, status), schrijft alleen haakjes met herkomst `ai`, en doet niets als het stuk al haakjes heeft. Gelukte stukken onthoudt het toestel (`gsf-haakjes-achteraf`); bij de daglimiet of zonder inlog stopt de ronde en gaat ze de volgende keer verder. Opent Nikki een stuk voordat de ronde er was, dan kijkt de regisseur bij het openen.
- **Het oude Nieuw stuk** staat niet meer op het scherm. Het blijft als terugval voor zijn eigen rode concepten en via `NikkiApp.oldIntake()` (tests), tot het wordt verwijderd.

| Jouw collectie, 390 px | Bestaand stuk, 390 px | 320 px |
| --- | --- | --- |
| ![Collectie](../screenshots/haakjes-elk-stuk/collectie-390.png) | ![Bestaand stuk](../screenshots/haakjes-elk-stuk/bestaand-390.png) | ![Bestaand stuk](../screenshots/haakjes-elk-stuk/bestaand-320.png) |
| | ![Haakje met gesprek](../screenshots/haakjes-elk-stuk/bestaand-haakje-390.png) | ![Haakje met gesprek](../screenshots/haakjes-elk-stuk/bestaand-haakje-320.png) |

Tests: `tests/haakjes-elk-stuk-browser.cjs`, en in `tests/haakjes.test.mjs` en `tests/garment-hooks.test.mjs`.

## Wat Nikki ziet

Jouw collectie heeft naast de titel een knop **Haakjes** (proef; op de smalste telefoons alleen de punt). Het rooster met de kaart Nieuw stuk is niet veranderd en het oude Nieuw stuk werkt zoals het was.

1. Foto's kiezen. De foto staat meteen groot in beeld.
2. De regisseur kijkt vanzelf mee (regel "Ik kijk mee…"). Daarna staan er punten op de foto en zijn de gegevens ingevuld die op de foto's te zien zijn.
3. Een tik op een punt opent het haakje onder de foto: naam, waarde, weghalen, of iets vragen of vertellen. Een tik op de foto zet een eigen haakje.
4. Onder de foto staat wat **nog nodig** is (bijvoorbeeld prijs, borstbreedte, ruglengte) en daaronder de gegevens. Een tik opent het gegeven: aantikken, typen of in gewone woorden iets zeggen.
5. Opslaan zet het stuk in de boetiek, zoals Nieuw stuk. Ontbreekt er nog iets, dan opent Opslaan dat gegeven.

Open punt en cursieve tekst: voorstel van de AI dat nog niemand heeft bekeken. Gevuld punt en gewone tekst: van Nikki. Dat is alleen een markering; er is geen bevestigingsstap.

| 390 px | 320 px | breed |
| --- | --- | --- |
| ![Voorstel](../screenshots/haakjes-intake/voorstel-390.png) | ![Voorstel](../screenshots/haakjes-intake/voorstel-320.png) | ![Breed](../screenshots/haakjes-intake/breed-1000.png) |
| ![Gesprek](../screenshots/haakjes-intake/gesprek-390.png) | ![Gesprek](../screenshots/haakjes-intake/gesprek-320.png) | |
| ![Compleet](../screenshots/haakjes-intake/compleet-390.png) | ![Compleet](../screenshots/haakjes-intake/compleet-320.png) | |

## Regels die in de code vastliggen

- **Coördinaten** van een haakje zijn een plek op de foto tussen 0 en 1, nooit pixels. Alleen `app/haakjes/layout.js` rekent om naar het scherm, en alleen om te tekenen.
- **Herkomst:** `ai` tot Nikki het haakje aanpast of er een gesprek over begint, daarna `mens`. Voor gegevens geldt hetzelfde. Geen extra klik.
- **Bontsoort** is een gewoon veld: de regisseur vult hem in met herkomst `ai`, net als de rest ([AI-SAMENWERKING.md](../AI-SAMENWERKING.md)). Alleen als hij niets kon zien, staat hij onder "Nog nodig", want een bontstuk heeft een soort nodig.
- **Twijfel:** de regisseur noemt de velden waarover hij twijfelt (`twijfel`). Zo'n veld krijgt een vraagteken, tot Nikki het aanpast of erover praat. Bij gegevens van Nikki geldt geen twijfel. Een bontsoort, merk of periode met twijfel komt in de winkel als "Vermoedelijk …" en niet in een samengestelde titel.

- **Soortmelding:** lijkt het bont mogelijk van hond of kat, of van een CITES-soort, dan zegt de regisseur dat (`soortmelding`). Het scherm toont dan een vaste tekst met de mogelijke gevolgen; de AI schrijft die tekst niet zelf. Nikki kan de melding wegtikken en gewoon opslaan. Wanneer de melding te zien was, wanneer ze hem wegtikte en wanneer ze opsloeg, gaat mee in het AI-verslag (`garment_private.ai_suggestion`, alleen beheer), ook voor een eerdere melding als de AI later opnieuw kijkt. De teksten staan in `app/haakjes/fields.js` (`MELDINGEN`) en laat Martijn vóór de lancering nakijken.

- **Maten:** Nikki mag een maat in cm of inches geven (`21 inch` wordt 53,3 cm). In een gesprek mag de specialist ook zelf een maat schatten, bijvoorbeeld van een foto met een meetlint. Hij geeft dan per maat een marge, een zekerheid en een bron (`nikki` of `schatting`). Een schatting blijft van de AI en staat als bijvoorbeeld "54 cm ±2" in de lijst. Marge en zekerheid gaan mee in het AI-verslag (alleen beheer); de winkel krijgt alleen de maat in cm. Typt Nikki zelf een getal, dan vervalt de marge.

| Soortmelding, 390 px | 320 px |
| --- | --- |
| ![Melding](../screenshots/haakjes-intake/melding-390.png) | ![Melding](../screenshots/haakjes-intake/melding-320.png) |

| Gegevens met twijfel, 390 px | 320 px |
| --- | --- |
| ![Gegevens](../screenshots/haakjes-intake/gegevens-390.png) | ![Gegevens](../screenshots/haakjes-intake/gegevens-320.png) |
- **Alleen de regisseur start vanzelf**, ruim een seconde na de laatste foto, en opnieuw als er foto's bijkomen. Een foto weghalen start hem niet. Alles van Nikki blijft staan; alleen onaangeraakte voorstellen worden vervangen, en een weggehaald voorstel komt niet terug.
- **De specialist** (gesprek) start alleen als Nikki iets stuurt of op "Wat zie je?" tikt. Hij krijgt een uitsnede rond het haakje, de bekende gegevens en het gesprek tot dan toe.
- **Geen rommel:** tot het opslaan staat alles alleen in het concept op het toestel (IndexedDB `gsf-haakjes`). Opslaan schrijft stuk, haakjes, gesprekken en correcties in één transactie; mislukt er iets, dan is er niets geschreven. De serverfuncties bewaren niets.
- **Publiek en privé:** haakjes, gesprekken, correcties en herkomst zijn alleen voor beheerders (RLS) en staan nooit in `garments.data`. De winkel verandert niet.
- **Sleutels** staan alleen als Supabase-secret op de server.

- **Eigen Gemini-gesprek:** Nikki kan een deellink of de tekst van haar eigen gesprek met Gemini meegeven; de regisseur gebruikt het als data. Zie [GEMINI-GESPREK.md](GEMINI-GESPREK.md).

## Onderdelen

| Onderdeel | Plek |
| --- | --- |
| Scherm | `app/haakjes/`: `layout.js` (plaatsing, los te itereren), `hooks.js` (haakjes, herkomst, correcties), `fields.js` (gegevens, "nog nodig"), `drafts.js` (concepten), `main.js` (scherm) |
| Productcontract | ongewijzigd, hergebruikt uit `app/intake/steps.js` |
| Regisseur | `supabase/functions/regisseur/` |
| Specialist | `supabase/functions/haakje/` |
| Gemini en Claude achter één aanroep | `supabase/functions/_shared/model.mjs`; toegang en daglimiet in `_shared/gate.mjs` |
| Database | `supabase/migrations/20261213090000_garment_hooks.sql` |
| Tests | `tests/haakjes.test.mjs`, `tests/haakjes-server.test.mjs`, `tests/garment-hooks.test.mjs`, `tests/haakjes-browser.cjs` |

## Database (alleen beheerders)

- `garment_hooks`: één haakje. `garment_id`, `photo` (de inhoudshash van de foto, gelijk aan de bestandsnaam in `garment-photos`), `x` en `y` (0 tot 1), `label`, `value`, `category`, `origin` (`ai` of `mens`), `finding`, `ai_original` (het voorstel zoals de AI het deed), `position`.
- `hook_messages`: de berichten van een gesprek, bij een haakje (`hook_id`) of bij een gegeven (`topic`).
- `hook_corrections`: elke aanpassing van een voorstel, met voor en na. Alleen toevoegen; een latere opslag haalt er niets uit weg. Soorten: toegevoegd, hernoemd, waarde, verplaatst, verwijderd, bevinding, veld.
- `garment_private.field_origins`: per gegeven `ai` of `mens`.
- `save_garment_with_hooks`: de enige schrijfroute. Controleert de haakjes, roept het bestaande `save_garment_with_private` aan (alle bestaande controles, versie en verkocht-status blijven gelden) en vervangt daarna de haakjes en gesprekken.
- Daglimieten in `analysis_usage`: regisseur 100 per beheerder en 150 in totaal; gesprekken 300 per beheerder en 600 in totaal.

Voor het leren (zie [AI-SAMENWERKING.md](../AI-SAMENWERKING.md#modellen-en-leren-van-nikki)): alleen rijen met `origin = 'mens'` en de correcties tellen als voorbeeld.

## Nog niet

- Haakjes verslepen, meerdere specialisten per categorie, de testset van 20 tot 30 stukken en de modelvergelijking, voorbeelden van Nikki meegeven aan de modellen, verder werken op een ander apparaat.
- De plaatsing op de telefoon is versie 1 (punten op de foto, labels op een rij eronder). Daarover itereren we in `layout.js`.
