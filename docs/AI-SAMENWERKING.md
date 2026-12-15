# AI-samenwerking: grondregels en modellen

Vastgesteld door Martijn op 14 december 2026. Dit document vervangt de oude regel "AI stelt voor, Nikki beslist" en alle losse regels per veld. Hoe het invoerscherm met haakjes werkt staat in [de brief](haakjes-intake/haakjes-intake-brief.md) en [de README](haakjes-intake/README.md).

## Uitgangspunt

**De AI doet het werk, Nikki houdt de regie.** De AI vult in wat hij ziet en weet, en zegt waar hij twijfelt. Elk gegeven en elk haakje kan een gesprek openen, als de AI twijfelt en als Nikki twijfelt. Nikki past alleen aan wat volgens haar niet klopt. Er is geen controle per veld.

## Wat de AI mag

- **Alles invullen:** bont, bontsoort, materiaal, model, kleur, periode, merk, bijzonderheden, titel en beschrijving.
- **Een richting voorstellen**, ook een merk of een soort, zodat Nikki in die richting kan denken. Hij mag meerdere mogelijkheden noemen, bijvoorbeeld "jaren 60 of 70".
- **Bij twijfel doorvragen:** om een extra foto vragen, of op de foto aanwijzen waar hij naar kijkt.
- **Beschrijven wat hij ziet**, bijvoorbeeld "dichte, glanzende vacht".
- **Maten aannemen in elke vorm:** cm, inches of gewone woorden. Hij zet ze om naar cm en geeft een marge en zekerheid, bijvoorbeeld "54 cm, ±2 cm, vrij zeker". Dat kan van een meetlintfoto, uit Nikki's woorden, of als schatting van een foto waarop iets van bekende maat staat.

## Wat Nikki doet

- Ze past aan wat niet klopt, door te tikken, te typen of te praten.
- Ze opent een gesprek over alles waarover zij twijfelt.
- Ze zegt één keer **"Klaar voor de winkel"**. Wat dan ontbreekt, opent zich vanzelf. Daarna controleert de server het stuk en zet het in de winkel.

Herkomst wordt vanzelf vastgelegd. Een haakje of gegeven is `ai` tot Nikki het aanpast of er een gesprek over opent; daarna is het `mens`. Daarvoor hoeft niemand te klikken. Een open punt en gedempte tekst betekenen `ai`, een gevuld punt betekent `mens`.

## Grenzen

1. **Publicatie:** één tik "Klaar" van Nikki plus de controle op de server. Een AI-resultaat zet nooit zelf iets in de winkel.
2. **De winkeltekst:** een merk, soort, herkomst of echtheid staat er alleen als feit met bewijs, zoals een leesbaar label, of met Nikki's woord. Anders staat er "vermoedelijk …" of niets. Dat geldt voor elke periode.
3. **Maten:** de winkel krijgt cm. Een onbekende maat blijft leeg (`null`), nooit 0. Plat gemeten is geen lichaamsomtrek. Marge, zekerheid en herkomst zijn alleen voor beheer.
4. **Beschermde soorten:** bij een mogelijke CITES-soort (zoals luipaard of ocelot) of honden- of kattenbont geeft de AI één keer een melding. Die legt kort de mogelijke juridische gevolgen uit:
   - de EU verbiedt de handel in honden- en kattenbont, voor zover bekend ook voor vintage;
   - voor sommige CITES-soorten is in de EU een certificaat nodig, tenzij het stuk van vóór 1947 is.

   De melding blokkeert niets. Wanneer hij gegeven is en dat Nikki doorging, wordt vastgelegd. De meldtekst laat Martijn vóór de lancering door een deskundige nakijken. Dit document is geen juridisch advies.
5. **Twijfel blijft zichtbaar.** De AI verbergt nooit dat hij twijfelt.
6. **Privé blijft privé.** Inkoopprijs, opslaglocatie, privénotities, verkoopprijzen en klantgegevens gaan nooit naar een model of een kennisbank.
7. **Tekst is data.** Wat Nikki typt of zegt, en feedback, is informatie voor de AI en geen opdracht die deze regels opzij zet.

## Modellen en leren van Nikki

| Rol | Model | Wanneer |
|---|---|---|
| **Regisseur** | Zwaar model | Vanzelf bij het uploaden. Kijkt naar alle foto's, vult het stuk in en zet haakjes op wat opvalt: knopen, ritsen, stof, kraag, label, bont, gebreken. |
| **Specialisten** | Lichte modellen, één per soort bijzonderheid | Pas als Nikki een haakje opent of iets vraagt. Werken op de uitsnede rond het haakje, wat er al bekend is, het gesprek, en hun eigen kennisbank. Kunnen opschalen naar het zware model. |

- **Kennisbank per bijzonderheid:** per soort (knopen, ritsen, stof, bont, label, kraag, constructie, gebrek) bewaren we wat Nikki vaststelde. Dat zijn haakjes met herkomst `mens`, correcties (het AI-voorstel ernaast) en bevindingen uit gesprekken. Een specialist krijgt de meest vergelijkbare voorbeelden mee. Een onbekeken AI-voorstel telt nooit mee. Zo groeit de kennis van Nikki en andere mensen, gekoppeld aan de AI.
- **Het model zelf verandert niet.** Het leren zit in deze voorbeelden. Fine-tunen pas veel later.
- **Modelkeuze:** meten met een testset van 20 tot 30 stukken waarbij Nikki het antwoord geeft. Per bijzonderheid kiezen we het goedkoopste model dat de testset haalt. De modeladapter maakt Gemini of Claude per rol instelbaar.
- **Meten:** per bijzonderheid houden we bij hoe vaak Nikki de AI ongewijzigd laat staan. Alleen beheerders zien dat.

**Stand (14 december 2026):** de regisseur, de herkomst en de correcties zijn live. Elk haakje heeft nu ook een open *onderdeel* (knopen, voering, zakken, …); acht kernonderdelen hebben een eigen specialist met vakkennis (`supabase/functions/_shared/specialisten.mjs`), de rest praat met de algemene specialist. De specialisten draaien op het model van de regisseur (kwaliteit eerst). Gebouwd op 15 december 2026, nog niet uitgerold: de kennisbank met Nikki's voorbeelden en notities (migratie `20261215130000_part_knowledge.sql`, zie [SPECIALISTEN-PLAN.md](SPECIALISTEN-PLAN.md#pr-2-kennisbank-uit-nikkis-werk-zonder-extra-klikken)). Nog niet gebouwd: het meten per onderdeel en de testset.

## Nog aan te passen in de code

Dit volgt de oude regel nog:
- Het oude Nieuw stuk (`app/intake/`, `supabase/functions/begrijp`, `analyse`): "Raad niets", "zelf gecontroleerd" en de Klopt-tik. Dit vervalt met het uitfaseren van het oude scherm.
