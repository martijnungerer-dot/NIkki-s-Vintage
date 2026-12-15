# Datamodel (Supabase)

De migraties in `supabase/migrations/` zijn de bron. Hieronder staat wat ze vastleggen. Elke contract- of schemawijziging is een nieuwe migratie met tests en akkoord van Martijn.

## Tabellen

| Tabel | Wat | Wie leest |
|---|---|---|
| `garments` | Eén stuk. `id` (permanente UUID), `display_id` (vast nummer voor hartjes), `status` (`published` of `sold`), `version`, `data` (de publieke productvelden). | Bezoekers alleen gepubliceerde stukken; beheer alles |
| `garment_private` | Privé bij een stuk: foto's alleen voor controle, het AI-voorstel, de herkomst per gegeven (`field_origins`). | Alleen beheer |
| `garment_sales` | Verkoopbedrag (centen) en datum. | Alleen beheer |
| `garment_hooks` | De haakjes: foto (inhoudshash), `x` en `y` (0 tot 1), naam, waarde, categorie, herkomst `ai` of `mens`, bevinding, en het oorspronkelijke AI-voorstel. | Alleen beheer |
| `hook_messages` | Gesprekken bij een haakje of gegeven. | Alleen beheer |
| `hook_corrections` | Elke aanpassing van een AI-voorstel, met voor en na. Er wordt alleen toegevoegd. Dit is de basis van de kennisbank ([AI-SAMENWERKING.md](AI-SAMENWERKING.md)). | Alleen beheer |
| `part_notes` | Kennisnotities per onderdeel in Nikki's eigen woorden ("onthoud: …"), met bron (`gesprek`, later bijvoorbeeld `gemini`). Alleen de server schrijft (`add_part_note`); de specialist leest via `part_knowledge`. | Alleen beheer |
| `review_notes` | Feedback via het potlood. | Alleen beheer |
| `staff` | Wie beheerder is. | Server |
| `analysis_usage`, `personalise_usage`, `zoek_usage` | Daglimieten van de AI-functies. | Server |

## Productvelden in `garments.data`

- **Titel, beschrijving en prijs.** De prijs staat in eurocenten als positief geheel getal.
- **Kenmerken:** materiaal, bont (`furClass`), bontsoort (`species`), model, kleur, lengte, pasvorm, periode, merk en bijzonderheden.
- **Maten:** `[borst plat, schouder, mouw, ruglengte]` in cm. Een ontbrekende maat is `null`, nooit 0. Zie [MEASUREMENTS.md](MEASUREMENTS.md).
- **Foto's:** maximaal 16 in totaal, met rol, en één hoofdfoto.

Wat in de winkeltekst als feit mag staan, bepalen de grenzen in [AI-SAMENWERKING.md](AI-SAMENWERKING.md).

## Schrijfroutes en regels

- **Alleen via RPC's.** `save_garment_with_hooks` (haakjes-intake) en `save_garment_with_private` (oud Nieuw stuk) roepen intern `save_garment` aan. Dat controleert het contract en de foto's.
- **Versies:** elke update vraagt de laatst geopende versie. Een verouderde of dubbele aanvraag wordt geweigerd.
- **Verkocht** gaat alleen via `mark_garment_sold_with_price`. Een metadata-update verandert de status nooit; verkocht komt nooit vanzelf terug.
- **Foto's** staan in de privébucket `garment-photos`, op inhoudshash, zodat een herhaalde upload geen dubbel geeft. Bezoekers krijgen alleen getekende links van gepubliceerde, publieke foto's.
- **Haakjes, gesprekken en correcties** worden bij het opslaan in één transactie geschreven. Mislukt er iets, dan wordt niets geschreven.

## Airtable (archief)

Airtable wordt niet gebruikt. Het oorspronkelijke schema staat nog in `airtable/` (`schema.json`, `connection.json`); `npm run check` controleert het. Er staan geen records in.
