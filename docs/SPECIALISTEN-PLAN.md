# Specialisten per onderdeel, met een kennisbank die van Nikki leert

Goedgekeurd door Martijn op 14 december 2026. PR 1 is gemerged en uitgerold (PR #84). De stand staat in [STATUS.md](STATUS.md).

## Context
Nu voert **één** gespreksmodel (`supabase/functions/haakje`) alle gesprekken. Het kent alleen zes grove categorieën met een checklist van één zin. Het leert niets van wat Nikki eerder vaststelde.

Doel, zoals in `docs/AI-SAMENWERKING.md`:
- per onderdeel een specialist met vakkennis;
- voorbeelden van Nikki (herkomst `mens`);
- een meting hoe goed de AI het per onderdeel doet.

Afspraken van Martijn:
- Voorlopig **alleen Gemini**.
- **Kwaliteit gaat nu voor kosten.**
- Geen extra klikken.
- Specialisten starten alleen als Nikki iets opent.
- Nikki leert zelf hard bij en gebruikt Gemini óók als leermiddel.

## Antwoorden op je vragen

**1. Waarom maar negen soorten onderdelen?** Ze hoeven niet beperkt te blijven. Kleding heeft veel meer onderdelen, bijvoorbeeld:
- zakken, voering, mouwen en manchetten;
- zoom en lengte, naden;
- ceintuur en gesp, capuchon, epauletten, schoudervullingen;
- borduurwerk en applicaties, kleur en patroon;
- randafwerking (bies, paspel) en sluiting (haakjes, drukknopen).

De enige reden om te beperken: een specialist wordt pas goed met genoeg voorbeelden van Nikki. Met veertig soorten heeft elke soort er maar een paar.

Daarom een **open lijst**:
- De regisseur mag elke soort noemen.
- Een vaste kernlijst krijgt meteen een eigen specialist met vakkennis.
- Een nieuwe soort praat eerst met de algemene specialist, maar haar voorbeelden worden wel per soort bewaard.
- Heeft een soort genoeg voorbeelden (voorstel: 10 vaststellingen van Nikki), dan stel ik voor er een eigen specialist van te maken.

**2. Waarom het nieuwste voorbeeld eerst?** Dat was te kort door de bocht. Beter is:
1. eerst de **meest vergelijkbare** voorbeelden: zelfde onderdeel, zelfde soort stuk, overeenkomende woorden;
2. bij gelijke stand het nieuwste.

Het nieuwste wint bij gelijke stand omdat Nikki snel bijleert: haar oordeel van vorige week is waarschijnlijk beter dan dat van drie maanden geleden.

**3. "Opschalen: true", wat betekent dat?** De specialist is een snel, licht model. Ziet hij op de uitsnede te weinig, of vraagt Nikki "kijk beter", dan zegt hij dat zelf in zijn antwoord. De server vraagt dan vanzelf, één keer, hetzelfde aan het zwaardere model van de regisseur. Nikki krijgt gewoon één beter antwoord. Er is geen knop en geen extra stap.

Omdat kwaliteit nu voorgaat: **ik laat de specialisten meteen op het zware model draaien.** Opschalen komt pas later, als we goedkoper willen.

**4. Wil ik het uitrollen zelf doen?** Ja.
- **De sleutel heb je al:** "Supabase access token (Claude winkel beheer)" in deze omgeving. Daarmee lukten op 14 december de database-aanpassing (via de migratie-API) en het live zetten van de functies.
- **Wat nu nog in de weg zit:** de beveiliging van deze sessie vraagt jou per opdracht om goedkeuring.
- **Zo gedaan (14 december 2026):** database-aanpassingen alleen via `scripts/apply-migration.mjs` (alleen bestanden uit `supabase/migrations/`, nooit twee keer), functies via `supabase functions deploy`. De uitrol van PR #84 liep zo zonder goedkeuringsvragen.

**5. Waarover beslis jij?** Jouw lijn: alleen bij mogelijke schade of een merkbare verandering voor de gebruiker.

| Soort wijziging | Wie |
|---|---|
| Groene controles, schone review van Codex, alleen toevoegend (nieuwe tabel, kolom, functie of opdracht) en niets wat Nikki of bezoekers anders zien | Ik merge en rol uit, en meld het achteraf |
| Iets verandert voor Nikki of bezoekers | Jij, met een schermafbeelding |
| Iets kan data weghalen of veranderen | Jij, met een schermafbeelding |

Vastgelegd in `AGENTS.md`, "Merge en uitrol".

## Aanpak in vier PR's

### PR 1: open lijst van onderdelen en specialisten met vakkennis
- **Onderdeel per haakje:** de regisseur geeft naast de categorie een vrij veld `onderdeel` mee, bijvoorbeeld "knopen", "voering" of "zakken". Dat wordt kort genormaliseerd: kleine letters, enkelvoud of meervoud gelijk. Migratie: kolom `garment_hooks.part`, alleen toevoegend. De oude categorie blijft.
- **Kernspecialisten** in `supabase/functions/_shared/specialisten.mjs`: bont, stof, knopen, ritsen, kraag, label, constructie en gebrek. Elk krijgt:
  - vakkennis;
  - wat op een foto wel en niet te zien is;
  - welke foto of controle helpt.

  Elk ander onderdeel valt terug op de algemene specialist. Dit vervangt de `CHECKLIST` in `supabase/functions/haakje/handler.mjs`.
- **Ook uitleggen.** Elke specialist zegt waaraan je het herkent, kort, zodat Nikki er ook van leert.
- **Modellen:**
  - de specialisten gebruiken standaard het zware model van de regisseur;
  - `SPECIALIST_MODEL` en `SPECIALIST_MODEL_<ONDERDEEL>` zijn later instelbaar.
- **Potlood ook op het scherm Haakjes:** de bestaande feedbackmodule (`app/review-kit/`, zoals in `app/admin/review.js`) komt op `app/haakjes/`, rechtsonder en vrij van de knoppen. Nikki's opmerkingen komen in `review_notes`, net als nu.
- **Tests:**
  - normaliseren van onderdelen;
  - juiste specialist per onderdeel;
  - terugval naar de algemene specialist;
  - oude haakjes zonder onderdeel laden nog;
  - het potlood staat op het scherm en bewaart een notitie (browsertest).

### PR 2: kennisbank uit Nikki's werk, zonder extra klikken
**Gebouwd op 15 december 2026** (nog niet uitgerold; zie [STATUS.md](STATUS.md)). Hoe het werkt:
- de database-functie `part_knowledge` geeft per onderdeel (en zijn andere namen) hooguit 6 voorbeelden en 10 notities; meest vergelijkbaar eerst (zelfde model stuk +2, elk overeenkomend woord +1), bij gelijke stand het nieuwste;
- voorbeelden zijn haakjes met herkomst `mens` (met het AI-voorstel als Nikki dat veranderde) en AI-voorstellen die Nikki weghaalde;
- ook een gesprek over bont, bontsoort, materiaal, merk, model of pasvorm krijgt de kennis van het bijpassende onderdeel;
- een notitie wordt alleen bewaard als de tekst letterlijk in Nikki's laatste bericht staat, of als haar bericht met "onthoud" begint. Het antwoord eindigt dan met "Onthouden bij …"; mislukt het bewaren, dan zegt het dat niet;
- **voor Nikki's Gemini-gesprekken (later):** een upload kan notities toevoegen met `add_part_note(gebruiker, onderdeel, tekst, 'gemini')`, alleen vanaf de server. Ze komen dan vanzelf bij de specialist van dat onderdeel;
- nog niet: een notitie weghalen of verbeteren ("vergeet …"). Dat kan nu alleen een beheerder in Supabase.

- **Bronnen,** alle met herkomst `mens`:
  - haakjes van Nikki: naam, waarde, bevinding;
  - correcties: het AI-voorstel naast Nikki's versie, juist leerzaam;
  - **kennisnotities.** Zegt Nikki in een gesprek iets algemeens ("onthoud: hoornknopen voelen koud en hebben een nerf"), dan zet de specialist dat apart als notitie bij dat onderdeel. Er komt geen klik bij, en de AI verzint geen notitie: alleen Nikki's eigen woorden. Migratie: tabel `part_notes`, alleen voor beheer en alleen toevoegend.
- **Ophalen** in de functie `haakje`, met de serversleutel van `gate.mjs`:
  - per gesprek de meest vergelijkbare voorbeelden, hooguit 6;
  - plus de notities van dat onderdeel, hooguit 10;
  - bij gelijke stand het nieuwste.
- **Privé:** alleen onderdeel, naam, waarde, bevinding, notitie en het soort stuk. Nooit prijs, kosten, opslag, privénotities, klantgegevens of foto's van andere stukken.
- **Tests:**
  - alleen `mens` telt;
  - geen privévelden;
  - een notitie komt alleen uit Nikki's eigen tekst;
  - een lege kennisbank of een mislukte ophaalactie geeft het gewone gesprek.

### PR 3: meten per onderdeel
- **Vastleggen of Nikki een AI-haakje bekeek.** Tikken om te bekijken verandert de herkomst niet. Dat blijft `ai`, zoals CLAUDE.md voorschrijft. Migratie: kolom `garment_hooks.viewed`, alleen toevoegend.
- **View voor beheer,** per onderdeel:
  - niet bekeken;
  - bekeken en ongewijzigd;
  - aangepast;
  - verwijderd;
  - toegevoegd door Nikki;
  - aantal kennisnotities.
- **Zichtbaar** als één compact blok in het beheer, met schermafbeeldingen op 390 en 320 px. Dit verandert wat Nikki ziet, dus jij beslist.
- **Tests:**
  - de telling per toestand;
  - bekijken maakt een haakje niet `mens`;
  - niet-beheerders zien niets.

### PR 4 (later): opschalen en modelkeuze
Pas als het goed werkt en we kosten willen besparen:
- een licht model per onderdeel, dat opschaalt zoals uitgelegd bij vraag 3;
- een testset van 20 tot 30 stukken met Nikki's antwoorden, om per onderdeel het goedkoopste model te kiezen dat goed genoeg is.

## Werkwijze per PR
- Een eigen branch vanaf de nieuwste `main`, met de checks:
  - `npm run build`;
  - `npm test`;
  - `npm run test:browser`;
  - `npm run check`.
- Een review van Codex, en mergen volgens de tabel bij vraag 5.
- Uitrollen doe ik zelf, met de sleutel en de vaste toestemming uit vraag 4:
  - de migratie via de migratie-API;
  - `npx supabase functions deploy … --use-api --yes`.
- Daarna controleren:
  - de functie antwoordt `LOGIN_REQUIRED` zonder inlog;
  - de nieuwe tabel of kolom bestaat;
  - `docs/STATUS.md`, `docs/AI-SAMENWERKING.md` en `docs/LIVEGANG.md` bijwerken.

## Controle
- **Automatisch:** unit-tests met nagebootste Supabase en Gemini, zoals `tests/haakjes-server.test.mjs`, en de browsertest `tests/haakjes-browser.cjs`.
- **Live,** door Nikki (ik kan niet als beheerder inloggen):
  - ze opent een knoop-haakje en krijgt knoopkennis met uitleg;
  - een "onthoud …" komt terug bij een volgend stuk;
  - het potlood werkt op Haakjes;
  - het meetblok vult zich.
