# App

Eén statische app voor de winkel en het beheer. `npm run build` maakt `dist/cloud`; Cloudflare publiceert die vanaf `main`. Gewone JavaScript en CSS, geen bundler of framework. Newsreader komt van Google Fonts, met Georgia als terugval.

| Onderdeel | Wat |
|---|---|
| `index.html`, `style.css`, `main.js` | Schil: schermwissel, login, `window.NikkiApp` |
| `admin/` | Beheer: bovenbalk, login, Jouw collectie, feedback ([BEHEER.md](../docs/BEHEER.md)) |
| `haakjes/` | Nieuwe invoer met haakjes ([haakjes-intake](../docs/haakjes-intake/README.md)) |
| `intake/` | Oud Nieuw stuk, terugval tot het wordt uitgefaseerd |
| `store-extension.js` | De winkel: optie B werkend met de publieke catalogus, plus het contract `window.NikkiShop` |
| `store-screens/` | Eén winkelonderdeel per bestand ([FRONTEND-PLAN.md](../docs/FRONTEND-PLAN.md)) |
| `taste/` | Smaakprofiel als pure functies ([SMAAKPROFIEL.md](../docs/SMAAKPROFIEL.md)) |
| `api.js` | Sessies, opslag, foto-overdracht en AI-aanroepen |
| `images.js`, `photo-transfer.js` | Foto's verkleinen, EXIF verwijderen, uploaden |
| `review-kit/` | Het feedbackpotlood voor beheerders |
| `config.js` | Alleen publieke Supabase-gegevens |

Het datacontract en de schrijfroutes staan in [DATA-MODEL.md](../docs/DATA-MODEL.md), de AI-regels in [AI-SAMENWERKING.md](../docs/AI-SAMENWERKING.md).

## Winkelgedrag in het kort

- **Catalogus:** `NikkiStore.replace(records, publishedIds)` krijgt de stukken met bereikbare foto's en de ID's van alle gepubliceerde stukken. Alleen die volledige lijst haalt verdwenen stukken uit de mand; een fotostoring doet dat niet.
- **Lokaal in de browser:** mand (`nikki-cart`), hartjes (`gsf-liked`, vaste `display_id`) en smaakprofiel (`nikki-taste`). Alleen ID's, geen productkopieën. Er wordt niets gereserveerd of naar Supabase geschreven.
- **Velden:** materiaal en bontsoort staan in het informatievenster als tekst, zonder afleiding. Een ontbrekende maat blijft leeg.
- **Vernieuwen:** de app ververst elke vijf minuten en bij terugkeer, en vernieuwt fotolinks die ouder zijn dan 40 minuten. Stuk, foto en open venster blijven waar mogelijk staan.

## Controles

```sh
npm ci
npm run build
npm test                # Node en PostgreSQL (PGlite): contract, rechten, RLS, versies, quota, serverfuncties
npm run test:browser    # Chromium: winkel, beheer, invoer, haakjes; diensten nagebootst
npm run check           # JSON, links, archiefschema, lege voorbeeldsecrets
```

Met een eigen Chromium: `CHROMIUM_PATH=/pad/naar/chrome npm run test:browser`. Productiesleutels zijn niet nodig. Live Supabase en Gemini/Claude worden hiermee niet getest; meld dat apart.
