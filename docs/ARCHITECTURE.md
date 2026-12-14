# Architectuur

## Nu (proef)

```mermaid
flowchart LR
  N[Nikki: beheer en haakjes-intake] --> S[(Supabase: gegevens, foto's, login)]
  N --> F[Supabase Edge Functions]
  F --> M[Gemini / Claude]
  S --> W[Winkel op Cloudflare Workers]
  B[Bezoeker] --> W
  W --> P[personalise / zoek]
  P --> M
```

- **De website** (`app/`) is gewone JavaScript en CSS zonder framework. Cloudflare bouwt `main` en publiceert `dist/cloud`.
- **De winkel** neemt indeling en CSS letterlijk over uit `concept/ontdekken-optie-b.html`. `app/store-extension.js` en `app/store-screens/` maken het werkend ([FRONTEND-PLAN.md](FRONTEND-PLAN.md)).
- **De serverfuncties:**
  - `regisseur` en `haakje`: haakjes-intake;
  - `analyse` en `begrijp`: het oude Nieuw stuk;
  - `personalise`: smaakprofiel;
  - `zoek`: zoeken als gesprek.

  Elke functie controleert herkomst, login of rechten en een daglimiet vóór een betaalde AI-aanroep. De modelkeuze en de sleutels staan alleen op de server (`_shared/model.mjs`).
- **Gegevens:** zie [DATA-MODEL.md](DATA-MODEL.md).

## Later: verkopen

Voor echte verkoop komt er een winkelplatform. Welk platform is nog niet gekozen. Deze regels gelden dan:
- **Het platform beslist** over verkoopbare voorraad, reservering, betaling en orders. Supabase houdt een kopie van de status.
- **Eén stuk is één verkoopvariant met voorraad 1.** Die voorraad wordt één keer gezet bij de eerste publicatie en nooit opnieuw door een herhaling of een tekstwijziging.
- **Twee kopers tegelijk** voor hetzelfde stuk is een verplicht testscenario. Een browser-return is geen bewijs van betaling: alleen een geverifieerd server-event telt. Dubbele of late events mogen niets terugdraaien.
- **Retour of annulering** maakt een stuk niet vanzelf weer beschikbaar: eerst inspectie, daarna een bewuste keuze.
- **Persoons- en betaalgegevens** blijven bij het platform, niet in Supabase-tabellen voor de collectie en niet in Git.
