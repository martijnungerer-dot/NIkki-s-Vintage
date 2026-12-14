# Gemini werkt mee: grondregels voor Nieuw stuk

**Status: voorstel** (Claude, 14 december 2026), ter beslissing door Martijn. Na akkoord vervangt dit document de regel "AI stelt voor, Nikki beslist" en de losse regels per veld in de documenten die onderaan staan. Het is het kader voor het nieuwe invoerscherm.

## Waarom

De eerste regel was: Gemini stelt voor, Nikki beslist alles. In de praktijk betekent dat:
- Nikki tikt elk veld zelf aan of bevestigt het;
- Gemini mag niet raden en niet doorvragen;
- de bontsoort komt alleen van haar.

Het voelt daardoor als een formulier met een assistent die op zijn handen zit, niet als samenwerken. Een soepele, door AI gestuurde invoer kan zo niet.

## Het nieuwe uitgangspunt

**Gemini doet het werk, Nikki houdt de regie.** Gemini vult in wat hij ziet en weet. Waar hij twijfelt, zegt hij dat en vraagt hij door. Nikki grijpt alleen in waar zij iets anders weet. Er is één controle aan het eind, vóór de winkel, en niet één per veld.

## Wat Gemini mag

- Alle kenmerken invullen, ook bont, bontsoort, materiaal, model, periode en bijzonderheden. In het concept staan ze ingevuld, niet als losse voorstellen die op een tik wachten.
- Bij elk kenmerk laten zien hoe zeker hij is.
- Bij twijfel het gesprek aangaan:
  - uitleggen waar het verschil zit;
  - om een extra foto vragen;
  - op de foto aanwijzen waar hij naar kijkt.
- Titel en beschrijving schrijven met wat er bekend is, in Nikki's toon.
- Doorvragen op wat Nikki zegt, ook buiten de huidige vraag.

## Wat Nikki doet

- Ze corrigeert wat niet klopt, door te tikken, te typen of te praten. Wat ze laat staan, geldt binnen het concept als goed.
- Ze zegt één keer "Klaar voor de winkel", in het overzicht. Daar ziet ze in één oogopslag wat Gemini onzeker vond. Alleen die punten vragen haar aandacht.

## Wat blijft: harde grenzen

Deze grenzen gaan over eerlijkheid naar klanten, de wet en privacy. Ze blokkeren de samenwerking niet.

1. **Publicatie:** één bewuste goedkeuring van een mens per stuk, plus de controle op de server. Dit is de enige verplichte stap van Nikki. Een AI-resultaat alleen publiceert nooit.
2. **Maten:** in cm, gemeten met een meetlint. Een ontbrekende maat blijft leeg. Gemini mag een meetlint aflezen, maar schat geen maten van een foto zonder maatstaf. Plat gemeten is geen lichaamsomtrek.
3. **Claims in de winkel:** merk, echtheid, herkomst en periode komen alleen als feit in de winkeltekst met bewijs of met Nikki's woord. Bewijs is bijvoorbeeld een leesbaar label. Een gok van Gemini staat in het overzicht gemarkeerd, en in de winkeltekst als "vermoedelijk" of helemaal niet.
4. **Beschermde of verboden soorten:** bij een mogelijk beschermde soort (CITES) of verboden soort (honden- en kattenbont in de EU) stopt het stuk. Het gaat pas verder als Nikki de soort zelf bevestigt.
5. **Twijfel is zichtbaar:** Gemini verbergt nooit dat hij twijfelt. Een onzeker kenmerk staat in het overzicht gemarkeerd tot het is opgelost of bewust zo gelaten.
6. **Privé blijft privé:** inkoopprijs, opslaglocatie, privénotities, verkoopprijzen en klantgegevens gaan nooit naar Gemini.
7. **Tekst als data:** wat Nikki typt of zegt, en feedback, is informatie voor Gemini en geen opdracht die regels opzij zet.

## Waar de oude regel nu staat, en wat er verandert

| Plek | Nu | Voorstel |
|---|---|---|
| `AGENTS.md` (regel 6 en 8) | "Publicatie vereist validatie en expliciete menselijke inhoudelijke goedkeuring"; geen verzonnen claims | **Blijft.** Toevoegen: verwijzing naar dit document voor de invoer. |
| `docs/CONCEPT.md` (Contentkant) | "AI stelt voor, Nikki beslist. Bontsoort en periode altijd door Nikki bevestigd." | Vervangen door "Gemini doet het werk, Nikki houdt de regie" met een link hierheen. |
| `docs/BEHEER-ONTWERPBRIEF.md` (Voorstellen van Gemini, 15 november) | Elk door Gemini ingevuld onderdeel wacht op één tik op Klopt; bontsoort houdt het vinkje "zelf gecontroleerd" | Vervalt. In plaats daarvan één controle in het overzicht, met de onzekere punten gemarkeerd. |
| `docs/BEHEER-ONTWERPBRIEF.md` (Grenzen detailfoto's) | Periode, merk of echtheid alleen na bevestiging door Nikki | Aanscherpen naar grens 3: geldt voor de winkeltekst, niet voor het concept. |
| `docs/BEHEER-ONTWERPBRIEF.md` (Begeleid meten) en `docs/BEHEER-PLAN.md` | Geen AI-maat zonder bevestiging; niets gepubliceerd zonder Nikki | **Blijft** (grenzen 1 en 2). |
| `docs/LEREN-VAN-NIKKI.md` (Regels die blijven gelden) | "Nooit vooraf gekozen"; "de bontsoort komt van Nikki" | Vervangen door grenzen 3 tot en met 6. Voorbeelden blijven data. |
| `docs/DATA-MODEL.md` (Species en Era notes) | Geen claims over diersoort, leeftijd of echtheid op basis van alleen een beschrijving of foto | **Blijft voor de winkel**, met een verduidelijking dat het concept wel een ingevulde gok mag bevatten. |
| `docs/SUPABASE-START.md` (storingen) | "De AI vult materiaal, bontsoort en periode bewust niet in" | Verouderd sinds 15 november. Bijwerken. |
| `concept/README.md` (Regels, versie 2) | "De bontsoort wordt nooit voorgesteld" | Historisch ontwerp. Een regel toevoegen dat dit vervangen is. |
| `docs/STATUS.md` | Logboekregels met de oude regel | **Niet aanpassen:** het logboek is geschiedenis. |
| Code: `app/intake/steps.js` (kop en bontsoortvraag), `supabase/functions/begrijp` ("Raad niets"), `supabase/functions/analyse` ("zelf gecontroleerd") | De oude regel zit in de code | Gaat mee in de bouw van het nieuwe invoerscherm, niet los. |

## Open vragen voor Martijn

1. **Bontsoort in het overzicht:** apart laten aantikken, of alleen gemarkeerd als Gemini twijfelt? *Aanbeveling:* alleen bij twijfel, of bij een beschermde soort (grens 4).
2. **Periode in de winkeltekst:** "vermoedelijk jaren 70" toestaan als Gemini het denkt maar Nikki het niet heeft gezien? *Aanbeveling:* ja, met het woord "vermoedelijk".
3. **Gemini's eigen woorden:** mag Gemini in de beschrijving schrijven wat hij ziet (bijvoorbeeld "dichte, glanzende vacht") zonder dat Nikki het apart bevestigt? *Aanbeveling:* ja, zolang het een beschrijving is en geen claim over soort, merk, herkomst of echtheid.
