# Plan

Wat klaar is, wat nu komt en wat later komt. De gebeurtenissen staan in [STATUS.md](STATUS.md).

## Klaar

- **Winkel live** volgens optie B: collectie, informatievenster, foto schermvullend met zoom, hartjes, Mijn favorieten, winkelmand (voorbeeldbetaling), delen, zoeken als gesprek, Mijn smaak met een persoonlijke volgorde en hoofdfoto.
- **Beheer:** login met wachtwoord vergeten, Jouw collectie als fotoraster, verkocht met ongedaan maken en verkoopprijs, concepten op het toestel, foto's alleen voor controle, het feedbackpotlood.
- **Invoer:** het oude Nieuw stuk (gesprek met Gemini, terugval). De haakjes-intake staat op `main` maar is nog niet uitgerold.
- **Dagelijkse controle** om 15:00, met mail aan Nikki.

## Nu

1. **Haakjes-intake uitrollen** (migratie, functies `regisseur` en `haakje`, sleutels) en laten testen door Nikki ([LIVEGANG.md](LIVEGANG.md#haakjes-intake-uitrollen)).
2. **Code gelijktrekken met de grondregels** ([AI-SAMENWERKING.md](AI-SAMENWERKING.md)):
   - de bontsoort is een gewoon voorstel;
   - de melding bij beschermde soorten, met vastlegging;
   - maten met marge en zekerheid;
   - één tik "Klaar".
3. **Oude prototypes en hun tests opruimen.** De winkel en optie B blijven.
4. **Specialisten per bijzonderheid met een eigen kennisbank,** plus de testset van 20 tot 30 stukken voor de modelkeuze.
5. **Het oude Nieuw stuk uitfaseren** zodra de haakjes-intake bewezen werkt.

## Daarna

- **Haakjes in de winkel:** bezoekers kunnen specifieke knopen, een kraag of een stof mooi vinden, voor gericht aanbieden.
- **Prijsbeeld:** een richtprijs uit eigen verkopen (`garment_sales`) en, na akkoord, vraagprijzen van vergelijkbare stukken online.
- **Verder werken op een ander apparaat:** concepten op de server.
- **Bontsoort als voorkeur** in Mijn smaak, zodra er een stuk of twintig stukken met een bontsoort zijn.
- **Merk tonen** in het informatievenster.

## Later: verkopen

- Een winkelplatform kiezen voor betaling, voorraad en orders ([ARCHITECTURE.md](ARCHITECTURE.md#later-verkopen)).
- Verzending, retouren, verkooplanden en bedrijfsgegevens.
- De meldtekst over beschermde soorten laten nakijken door een deskundige.
- Klantaccount, hartjes op meerdere apparaten, pasprofiel en meldingen ([CONCEPT.md](CONCEPT.md)).
