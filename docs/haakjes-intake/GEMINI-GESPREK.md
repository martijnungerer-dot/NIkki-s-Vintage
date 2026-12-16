# Een eigen Gemini-gesprek meegeven aan de haakjes-intake

Gevraagd door Martijn op 15 december 2026. Nikki bepaalt vaak eerst in een los gesprek met Gemini waar een stuk van gemaakt is en welke stijl het heeft. Dat gesprek kan ze nu meegeven op het scherm Haakjes, zodat de regisseur het gebruikt bij het invullen. Gekozen vorm (Martijn): **de deellink van Gemini, en plakken van de tekst mag ook.**

**Stand:** gebouwd en getest met nagebootste diensten. Niet uitgerold en niet getest met echte Gemini of Cloudflare.

## Wat Nikki ziet

Naast de foto's staat één knopje met een tekstballon (zonder woorden). Een tik opent onder de foto het vak **Gesprek met Gemini**:

1. Ze plakt de deellink (Gemini: Delen → Link kopiëren) of de tekst van het gesprek en tikt Klaar.
2. Bij een link leest de server het gesprek. Lukt dat niet, dan zegt het vak dat en kan ze de tekst plakken.
3. De regisseur kijkt opnieuw ("Ik kijk mee…"), nu met de foto's én het gesprek.
4. Bij elk gegeven dat het gesprek hielp staat in het gesprek van dat gegeven één zin: "Uit je Gemini-gesprek: …". Zo leert Nikki ook waaraan je iets herkent.
5. **Per haakje (16 december 2026):** zei het gesprek iets over een onderdeel (kraag, knopen, voering …), dan staat bij dat haakje één zin "Uit je Gemini-gesprek: …". Opent Nikki daar een gesprek, dan krijgt de specialist het stukje gesprek over dat onderdeel mee (als data, zonder bedragen) en zegt hij het als hij het er niet mee eens is. Een haakje van Nikki zelf krijgt de zin ook, als het er nog geen had; de zin maakt een haakje niet van Nikki.
6. In het vak staat daarna de kern van het gesprek (hooguit acht punten). Weg haalt het gesprek eraf; de regisseur kijkt dan opnieuw zonder.

| Knop, 390 px | Vak | Uitleg bij bontsoort | Kern |
| --- | --- | --- | --- |
| ![Knop](../screenshots/gemini-gesprek/knop-390.png) | ![Vak](../screenshots/gemini-gesprek/leeg-vak-390.png) | ![Uitleg](../screenshots/gemini-gesprek/uitleg-390.png) | ![Kern](../screenshots/gemini-gesprek/kern-390.png) |
| ![Knop](../screenshots/gemini-gesprek/knop-320.png) | ![Vak](../screenshots/gemini-gesprek/leeg-vak-320.png) | ![Uitleg](../screenshots/gemini-gesprek/uitleg-320.png) | ![Kern](../screenshots/gemini-gesprek/kern-320.png) |

| Haakje met zin uit het gesprek, 390 px | 320 px |
| --- | --- |
| ![Haakje](../screenshots/gemini-gesprek/haakje-390.png) | ![Haakje](../screenshots/gemini-gesprek/haakje-320.png) |

## Regels

- **Wat uit het gesprek komt is een voorstel van de AI** (herkomst `ai`). Gemini is een andere AI, geen bewijs. Een merk, bontsoort of periode die alleen uit het gesprek komt, krijgt twijfel en komt dus als "Vermoedelijk …" in de winkel, tot Nikki het aanpast ([AI-SAMENWERKING.md](../AI-SAMENWERKING.md)). Spreken de foto's het gesprek tegen, dan volgt de regisseur de foto's.
- **Geen privégegevens naar een model.** Vóór Gemini (en vóór de browser) haalt de server uit de tekst: bedragen met een valuta, kale getallen na een prijswoord ("inkoop 80", "verkocht voor 250", "300 waard"), e-mailadressen, telefoonnummers, rekeningnummers en postcodes (`supabase/functions/_shared/gesprek.mjs`). **Namen van personen zijn niet betrouwbaar automatisch te herkennen**; de prompt vraagt ze niet over te nemen en het gesprek zelf wordt niet bewaard. Afspraak voor Nikki: plak alleen het gesprek over het stuk, zonder klantgegevens.
- **Het gesprek is data.** Opdrachten in het gesprek worden niet gevolgd.
- **Wat bewaard wordt:** alleen de kern (hooguit acht korte punten) als berichten van de AI bij het stuk (`hook_messages`, onderwerp `gemini`, alleen beheer), per haakje de ene zin als AI-bericht bij dat haakje, en in het AI-verslag dat er een gesprek was en of het een deellink of geplakte tekst was. De volledige tekst, de link en de stukjes gesprek per haakje blijven in het concept op het toestel en verdwijnen na opslaan. Na opnieuw openen staat de zin er nog, maar krijgt de specialist het stukje gesprek niet meer mee.
- **Leren:** omdat de kern AI-tekst is, telt hij niet als leervoorbeeld en komt hij niet in de kennisnotities (`part_notes`, alleen Nikki's eigen woorden). Later kan de kennisbank Nikki's eigen zinnen uit het gesprek halen; dat is een aparte stap.
- **Deellink:** alleen `https://gemini.google.com/share/…` en `https://g.co/gemini/share/…`; de server opent nooit een ander adres. Een gedeeld Gemini-gesprek is openbaar voor wie de link heeft; Nikki kan het delen in Gemini weer stoppen zodra het stuk is ingevoerd.

## Techniek

| Onderdeel | Plek |
| --- | --- |
| Link lezen | Nieuwe functie `supabase/functions/gesprek/`: alleen beheer, daglimiet van de gesprekken (`consume_haakje`), bewaart niets, roept geen taalmodel aan. Een Gemini-deelpagina toont zijn tekst pas in een browser; daarom via Cloudflare Browser Run (`/browser-run/markdown`). Gratis tegoed: 10 browserminuten per dag. |
| Regisseur | `supabase/functions/regisseur/handler.mjs`: optioneel `gesprek: {tekst}` (hooguit 30.000 tekens). Met gesprek: extra prompt (`CHAT_PROMPT`) en schema (`CHAT_SCHEMA`) met `uit_gesprek` en `gesprek_kern`. Zonder gesprek verandert er niets. |
| Scherm | `app/haakjes/main.js` (knop en vak), `hooks.js` (`setChat`, uitleg en kern, opslaan), `app/api.js` (`gesprek`, `regisseur`) |
| Tests | `tests/gemini-gesprek.test.mjs`, `tests/gemini-gesprek-browser.cjs` |

Uitrollen: [LIVEGANG.md](../LIVEGANG.md#gemini-gesprek-uitrollen). Geen migratie nodig.
