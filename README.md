# Guaranteed Secondhand Fur

Webshop voor Nikki's unieke vintage jassen van bont, leer en shearling. Elk stuk is één exemplaar. Live (proef): https://nikki-s-vintage.martijnungerer.workers.dev

## Hoe het in elkaar zit

- **Winkel voor bezoekers:** `app/`, gebouwd met `npm run build` en gepubliceerd door Cloudflare Workers zodra `main` verandert. Ontwerp volgens `concept/ontdekken-optie-b.html`.
- **Beheer en invoer voor Nikki:** in dezelfde app achter een login. De nieuwe invoer met haakjes staat in `app/haakjes/`. Het oude Nieuw stuk (`app/intake/`) blijft voorlopig als terugval.
- **Gegevens, foto's, login en AI:** Supabase (project `naxjrskfdedwvoeltigs`). De migraties staan in `supabase/migrations/`, de serverfuncties in `supabase/functions/`. Gemini en Claude worden alleen op de server aangeroepen.
- **Nog niet:** echte betaling, reservering en klantaccounts. De winkelmand is een voorbeeld. Airtable wordt niet gebruikt (`airtable/` is archief).

## Documenten

| Document | Waarover |
|---|---|
| [AGENTS.md](AGENTS.md) | Projectregels voor Codex en Claude |
| [docs/STATUS.md](docs/STATUS.md) | Wat er gebeurd is (logboek) |
| [docs/PLAN.md](docs/PLAN.md) | Wat klaar is, wat nu komt, ideeën |
| [docs/AI-SAMENWERKING.md](docs/AI-SAMENWERKING.md) | Grondregels voor de AI en de modellen |
| [docs/haakjes-intake/](docs/haakjes-intake/README.md) | De nieuwe invoer met haakjes |
| [docs/CONCEPT.md](docs/CONCEPT.md) | Verkoopconcept, merk en open vragen |
| [docs/FRONTEND-PLAN.md](docs/FRONTEND-PLAN.md), [docs/SMAAKPROFIEL.md](docs/SMAAKPROFIEL.md) | De winkel: onderdelen, smaakprofiel |
| [docs/BEHEER.md](docs/BEHEER.md) | Beheerkant voor Nikki |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATA-MODEL.md](docs/DATA-MODEL.md), [app/README.md](app/README.md) | Techniek en datacontract |
| [docs/SUPABASE-START.md](docs/SUPABASE-START.md), [docs/LIVEGANG.md](docs/LIVEGANG.md) | Inrichten en uitrollen |
| [docs/FEEDBACK-OPVOLGING.md](docs/FEEDBACK-OPVOLGING.md) | Nikki's testfeedback en wat ermee gebeurde |
| [docs/MEASUREMENTS.md](docs/MEASUREMENTS.md) | Meetprotocol |

## Toegang

- **Code:** GitHub, privé (`martijnungerer-dot/NIkki-s-Vintage`). Werk via eigen branches en PR's. Branchregels worden op dit account niet afgedwongen; Martijn beslist over merges.
- **Agents:**
  - Claude en Codex werken in hun eigen omgeving en lezen het project via GitHub.
  - Supabase gaat via de connectors of sleutels die Martijn per omgeving instelt.
  - Een sleutel van Martijn is beperkt: logboek lezen, migraties en Edge Functions; geen API-sleutels of betalingen.
- **Lokaal:** Node.js 24, `npm ci`, `npm run build`, `npm test`, `npm run test:browser`, `npm run check`.
