# Winkel: onderdelen en contract

De winkel is de goedgekeurde cloudwinkel op `main`, met als ontwerpbron `concept/ontdekken-optie-b.html` en de afwijkingen uit [AGENTS.md](../AGENTS.md). Verander hem alleen op verzoek van Martijn.

## Losse bestanden

| Bestand | Inhoud | Wijzigen |
|---|---|---|
| `app/store-extension.js` | Kern: hoofdwinkel, Collectie, Mijn favorieten, catalogus (`NikkiStore`) en het contract `window.NikkiShop` | Alleen in een eigen kleine PR als het contract moet veranderen |
| `app/store-screens/*.js` | Eén onderdeel per bestand; de build zet ze in alfabetische volgorde achter de kern | De eigenaar van dat onderdeel |
| `app/taste/*.js` | Smaakprofiel als pure functies ([SMAAKPROFIEL.md](SMAAKPROFIEL.md)) | Contractwijzigingen apart |
| `app/store-layout.css` | Gedeelde stijl, een eigen blok per onderdeel | Alleen het eigen blok |
| `tests/storefront-<onderdeel>.cjs` | Browsertest per onderdeel, aangeroepen vanuit `tests/storefront-layout.cjs` | De eigenaar |

### Contract `window.NikkiShop`

- `registerScreen(naam, {render(api), action(act, knop, api)})`: een venster uit het Shop-menu. `render` geeft de inhoud onder de gedeelde kopregel terug; `action` krijgt de `data-act`-klikken in dat venster.
- `onCatalog(fn)`: wordt na elke catalogusvernieuwing aangeroepen (eerste keer laden en verversen).
- `onSignal(fn)`: wordt aangeroepen bij hartje, hartje weg, in mand en uit mand, met een kopie van alleen de publieke velden. Zoekfilters zenden niets (geen smaak). Een fout in een luisteraar breekt de winkel niet.
- `api.personalise({order, lead, fromStart})`: persoonlijke volgorde en hoofdfoto per stuk; het stuk in beeld blijft staan (zie [SMAAKPROFIEL.md](SMAAKPROFIEL.md)).
- `api`: `items()`, `publicCopy(item)`, `current()`, `cartKeys()`, `toggleCart(key, waarde)`, `isLiked(item)`, `show(key)`, `refresh()`, `status(tekst, toestand)`, plus de bestaande helpers `esc`, `face`, `CLOSE`, `bagIcon`, `heartIcon`.
- Alleen publieke catalogusvelden zijn bereikbaar (dezelfde projectie als in `NikkiStore.replace`). Geen privévelden, tokens of schrijfacties naar Supabase.

## Onderdelen

| Onderdeel | Bestand | Stand |
|---|---|---|
| Collectie en Mijn favorieten | kern | Klaar: zoeken in publieke tekst, filter op materiaal, sorteren; hartjes lokaal in de browser |
| Winkelmand | `store-screens/cart.js` | Klaar: regels, verwijderen, totaal; Betalen is een voorbeeldbetaling zonder betaling of reservering |
| Delen en stuklinks | `store-screens/share.js` | Klaar: deelmenu of kopiëren met vinkje; `#stuk=<id>` opent het stuk, nooit een fotolink of token |
| Mijn smaak en persoonlijke volgorde | `store-screens/taste.js`, `personalise.js` | Klaar: voorkeuren als kaartjes; volgorde en hoofdfoto per bezoeker |
| Foto schermvullend met zoom; titel in het informatievenster | kern | Klaar (25 november 2026) |
| Zoeken als gesprek | kern en `supabase/functions/zoek` | Klaar, zie hieronder |
| Haakjes voor bezoekers (knopen, kraag, stof mooi vinden) | — | Volgende stap na de haakjes-intake |
| Klantaccount, hartjes op meerdere apparaten, echte betaling en reservering, pasvorm en meldingen | — | Later, na de test met Nikki en anderen |

Elk onderdeel komt in een eigen kleine PR met beelden op 390 en 320 px naast optie B, en met tests voor publiek en privé, de mand (die reserveert niets) en foutafhandeling.

## Zoeken als gesprek

Opdracht en goedkeuring van Martijn, 17 november 2026. De ontwerpbron is [de zoekmock](../concept/zoeken-gesprek.html), met bovenbalk B: GSF-embleem naast de naam, zoekbalk eronder, Hulp bij zoeken rechtsboven. Dit zijn expliciet goedgekeurde afwijkingen van optie B. Foto, naam/prijs, onderrij met vier vakjes, Shop-menu en bestaande winkelonderdelen blijven behouden. Op lage telefoons neemt de zoekbalk ruimte van de foto in.

De zoekervaring gebruikt dezelfde publieke NikkiStore-catalogus, dezelfde woordzoekfunctie als Collectie en een tijdelijke selectie voor de grote foto en onderrij. Het kruisje herstelt de volledige catalogus. Zoeken schrijft geen smaakvoorkeuren, mand, voorraad of productgegevens. Een catalogusvernieuwing mag verkochte of ingetrokken stukken niet terugbrengen in de zoekresultaten en behoudt de geselecteerde foto en geopende winkelpanelen.

- Telefoon: één zin en hooguit één rij knoppen onder de zoekbalk; bladeren klapt de strook in. Een tik op de zin opent het gesprek als paneel vanuit de strook. Verkleinen, Escape, terug of een gevonden stuk sluiten het paneel; focus keert naar de strook terug.
- Laptop vanaf 900 px: gesprek links naast de winkel, met een raster van gevonden stukken.
- Hulpstanden: Uit, Zakelijk, Gewoon (standaard), Meer uitleg. Alleen deze keuze wordt onthouden, met een terugval wanneer lokale opslag niet werkt. Uit gebruikt uitsluitend de bestaande woordzoekfunctie en heeft geen gesprekskolom of zoekserveraanroep.
- De openbare functie `zoek` interpreteert de vraag; alleen de server past filters op de gepubliceerde catalogus toe. Reacties bevatten geen ongecontroleerde modelclaims. Maten zijn plat gemeten borstbreedtes in cm, met ±2 cm vergelijking en uitsluitend op verzoek; geen lichaamsmaten of pasgarantie.
- Bij ontbrekende functie, quotum-, Gemini- of netwerkfouten blijft woordzoeken beschikbaar met een rustige melding. Gesprekken worden niet op de server opgeslagen; alleen de laatste zes korte beurten gaan mee als context.

Uitbreiding van het bestaande NikkiShop-contract: `searchWords(query)` deelt de Collectie-zoeklogica; `filterSearch(ids, refresh)` selecteert de zichtbare stukken zonder de catalogus te vervangen; `visibleItems()` geeft die selectie. `items()` blijft de volledige catalogus teruggeven voor winkelmand en favorieten. Zoeksignalen worden niet aan het smaakprofiel doorgegeven.

Spraak/golfjes zijn in deze uitvoering weggelaten; typen en verfijnknoppen zijn de invoerroutes. Uitrol en terugdraaien staan in [LIVEGANG.md](LIVEGANG.md#zoeken-als-gesprek-uitrollen).
