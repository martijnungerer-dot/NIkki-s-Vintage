# Brief: nieuwe invoerkant voor Nikki's Vintage (haakjes-intake)

Status: plan goedgekeurd door Martijn op 13 december 2026, nog niet gebouwd. Referentie-interface: [haakjes-demo.html](haakjes-demo.html). Besluiten en afwijkingen: zie sectie 11 onderaan.
Eerste stap voor Claude Code: lees de repo, werk NIET direct, en schrijf eerst een plan (zie "Werkwijze").

## 1. Doel en scope

Nikki's Vintage heeft al een invoerkant: de plek waar kledingstukken worden ingevoerd. Die krijgt een overhaul rond één idee: het kledingstuk staat in beeld, en onderdelen worden aangewezen met "haakjes" (een punt op het kledingstuk met een label ernaast), zoals een character creator in een game.

In scope: de invoerkant (kledingstuk invoeren, onderdelen benoemen, AI-voorstellen, onderzoek per onderdeel).
Buiten scope voor nu: de klantkant van de winkel en alles wat daar niet door geraakt wordt.

Uitgangspunt: dit is een nieuwe interface en architectuur voor de invoer. Hoe de huidige invoerkant eruitziet, moet jij (Claude Code) uit de repo halen. Hoe de haakjes zich verhouden tot de bestaande velden (titel, materiaal, conditie, prijs, enzovoort) is een open vraag, zie sectie 9.

## 2. Kernidee

1. De gebruiker uploadt foto's van één kledingstuk (voor, achter, details).
2. Een AI zet meteen meerdere haakjes op de foto's, elk met een naam en een korte waarde ("Bontkraag: nerts, shawlkraag").
3. De gebruiker kan elk haakje aanpassen, verwijderen of zelf een haakje toevoegen.
4. Klikt de gebruiker op een haakje, dan kan daar een apart gesprek met een AI over geopend worden: onderzoek naar alleen dat onderdeel.
5. De uitkomst van zo'n gesprek wordt als bevinding op het haakje bewaard.

## 3. Ontwerpprincipes (zwaarwegend)

- Snelheid en gebruiksgemak gaan voor. Geen bevestigingsstappen, geen statusworkflow, geen extra schermen.
- Alles wat zwaar is (inzoomen op een uitsnede, onderzoek, een gesprek) gebeurt alleen als de gebruiker erom vraagt, door op een haakje te klikken of een gesprek te openen.
- Minimalisme: alleen het essentiële tonen, geen overbodige tekst.
- Een haakje heeft een onzichtbare herkomstvlag: `ai` tot de mens het aanpast of er een gesprek over opent, daarna `mens`. Dit gebeurt automatisch, zonder klik. De vlag dient alleen om later te weten wat vertrouwd kan worden en waarvan geleerd kan worden.
- Onbekeken AI-voorstellen tellen nooit als bewezen of als leervoorbeeld.

## 4. UI-gedrag (zie `haakjes-demo.html` voor het exacte gedrag)

- Voor- en achterkant van het kledingstuk, wisselbaar via knoppen of door horizontaal te slepen (de afbeelding krimpt en wisselt op halve breedte). In het echte product vervangen foto's de getekende jas.
- Label met haakje: een lijn met een knik vanaf het punt op het kledingstuk naar tekst links of rechts van het beeld. Links of rechts volgt uit de plek van het punt (links van het midden: links). Labels schuiven automatisch om niet te overlappen.
- Toevoegen: klik op "Haakje toevoegen" en dan op het kledingstuk. Direct springt een invoerbalk naar links of rechts met twee velden: naam (verplicht) en waarde (optioneel). Enter of "Klaar" bewaart. Escape of ergens anders klikken breekt af, een nieuw haakje zonder naam verdwijnt dan.
- Bewerken: klik op een bestaand label, dezelfde balk opent met de huidige tekst en een verwijderknop.
- Hover op een label dimt de andere labels.
- Nog niet in de demo, wel gewenst: haakjes verslepen om de plek te corrigeren, AI-haakjes visueel nauwelijks onderscheiden (de herkomstvlag blijft onzichtbaar tenzij nodig), touch-bediening testen.
- Coördinaten: sla altijd genormaliseerd op (0 tot 1 ten opzichte van de foto), nooit in pixels.

## 5. Datamodel (voorstel, pas aan op de repo)

- `Garment`: id, naam, foto's, status, aanmaakdatum.
- `Photo`: id, garment, soort (voor, achter, detail), bestand.
- `Hook`: id, garment, photo, x, y (genormaliseerd), label, waarde, categorie (materiaal, hardware, schade, label, constructie, overig), herkomst (`ai` of `mens`), bevinding (tekst, na een gesprek), conversation id.
- `Conversation`: id, hook, berichten, gebruikt model.
- `Correction`: elke aanpassing door de mens (hernoemd, verwijderd, verplaatst, bevinding) met het oorspronkelijke AI-voorstel ernaast. Wordt automatisch vastgelegd. Dit is de basis voor leren (sectie 7).

## 6. AI-architectuur

Twee lagen, passend bij "zwaar alleen op verzoek":

1. **Regisseur (zwaar model).** Eén aanroep bij het uploaden. Ziet alle foto's, bepaalt het type kledingstuk en zet de haakjes met naam, korte waarde en categorie. Levert geen onderzoek.
2. **Specialisten (lichtere modellen).** Starten pas als de gebruiker een haakje opent. De categorie bepaalt welke specialist het gesprek krijgt, elk met een eigen systeemprompt, checklist, referentiekennis en de uitsnede van het haakje. De uitsnede maken is een gewone beeldbewerking en kan klaarstaan, het model gebruikt hem pas bij het gesprek.

Elk haakjesgesprek is een losse thread met een vast contextpakket: het kledingstuk (type en overzicht), de uitsnede, het voorstel van de regisseur en een korte samenvatting van de andere haakjes. De bevinding wordt teruggeschreven naar het haakje. In een gesprek moet een knop bestaan om te escaleren naar het zwaardere model.

Kennis over wat op foto's wel en niet kan: onderdelen benoemen, labels, naden, sluitingen en zichtbare schade gaan redelijk. Vlekoorzaak, echtheid, ouderdom en exacte materiaalsoort zijn op foto's onbetrouwbaar. Laat specialisten daarom hypotheses geven met onderscheidende kenmerken en aangeven welke extra foto of controle nodig is, in plaats van een eindoordeel.

Modelkeuze per categorie niet gokken maar meten, zie sectie 8.

## 7. Leren van de mens

Het model zelf verandert niet. Het systeem eromheen leert via data:

1. Elke correctie wordt automatisch vastgelegd (`Correction`).
2. Bij een nieuw haakje worden de meest vergelijkbare eerdere gevallen opgehaald en als voorbeelden aan de specialist meegegeven.
3. Wat de mens in gesprekken vaststelt kan als kennisnotitie per categorie bewaard worden, alleen na goedkeuring door de mens.
4. Fine-tunen pas veel later en afhankelijk van wat de aanbieder toestaat.

Alleen haakjes met herkomst `mens` tellen als leervoorbeeld.

## 8. Eerste kleine versie en meten

Eerste versie (verticale doorsnede):
- Eén kledingstuk met één foto.
- De regisseur zet haakjes (zwaar model, één aanroep).
- Klik op een haakje opent een gesprek met één specialist-prompt.
- Correcties worden al opgeslagen, ook al wordt er nog niets mee gedaan.

Nog niet: meerdere specialisten, leren/ophalen van voorbeelden, escaleren naar een zwaarder model.

Meten: bouw een kleine testset van 20 tot 30 kledingstukken met het eigen oordeel van de gebruiker als antwoord. Draai per categorie meerdere modellen en kies het goedkoopste dat de testset haalt. Zonder testset geen modelkeuze.

## 9. Open vragen voor jou (Claude Code) en de gebruiker

- Hoe ziet de huidige invoerkant eruit, welke stack en welke velden? Beschrijf wat blijft en wat vervalt.
- Hoe verhouden haakjes zich tot bestaande productvelden? Moeten bevestigde haakjes productvelden of de beschrijving vullen? (Niet aannemen, voorleggen.)
- Datalaag (beantwoord in sectie 11): de site gebruikte Airtable en Git. Controleer of Airtable past voor foto's en gespreksgeschiedenis. Let op: bijlage-links verlopen mogelijk na enige tijd en de API heeft een beperkt aantal verzoeken per seconde. Metadata in Airtable en foto's en gesprekken elders kan beter zijn.
- API-sleutels van de AI-aanbieders horen alleen op de server.
- Kosten en wachttijd per aanroep van de regisseur: meten bij de eerste versie.
- Privacy van foto's: waar worden ze opgeslagen en wie kan erbij?

## 10. Werkwijze voor Claude Code

1. Start in Plan Mode. Lees de repo en deze brief.
2. Schrijf een plan: wat is er nu, wat verandert, wat blijft, in welke stappen. Wacht op goedkeuring van de gebruiker.
3. Werk op een aparte branch. Eerst de kleine versie uit sectie 8.
4. Houd de principes uit sectie 3 vast. Bij twijfel tussen extra functie en snelheid: snelheid.
5. Leg ontwerpkeuzes die afwijken van deze brief vast in dit bestand.

## 11. Besluiten en afwijkingen (Martijn, 13 december 2026)

Vastgelegd bij het goedgekeurde plan. Bij verschil met de secties hierboven geldt deze sectie.

**Besluiten op de open vragen**
- **Datalaag:** Supabase, niet Airtable. De cloudpilot draait al op Supabase, foto's staan privé in de bucket `garment-photos`, en Airtable wordt runtime niet gebruikt. Airtable-bijlagelinks verlopen en de API heeft lage limieten. Het Airtable-schema blijft ongemoeid.
- **Plek:** een apart nieuw scherm (`app/haakjes/`), bereikbaar vanuit Beheer. Het huidige Nieuw stuk (`app/intake/`) blijft als terugval tot het nieuwe scherm bewezen werkt; uitfaseren is een aparte stap met akkoord.
- **Haakjes en productvelden:** haakjes voeden de bestaande productvelden, via gesprek en niet via een vaste vragenreeks. De regisseur stelt velden voor; wat ontbreekt (bijvoorbeeld prijs en maten) staat als één regel "Nog nodig" onder de foto en opent bij aantikken een gesprek. Ook een bevinding uit een haakjesgesprek kan een veld zetten.
- **Herkomst geldt ook voor velden:** elk veld en elk haakje is `ai` of `mens`. Geen bevestigingsstap: Nikki is zelf verantwoordelijk voor juiste invoer. Wel een onopvallende markering: open punt en gedempte tekst voor `ai`, gevuld punt voor `mens`.
- **Regisseur:** start automatisch zodra er foto's zijn (korte wachttijd na de laatste foto) en opnieuw als er een foto bijkomt. Haakjes en velden met herkomst `mens` blijven dan staan.
- **Mobiel:** alleen punten op de foto; bij aantikken komt het label met de bewerkbalk onder de foto. De plaatsing zit in een losse module (`app/haakjes/layout.js`) zodat we erop kunnen itereren. De indeling met labels naast het beeld uit de demo blijft voor brede schermen.
- **Voor- en achterkant:** wisselen tussen echte foto's, niet het omdraaien van een tekening.
- **Modellen:** via een provider-adapter op de server kan per rol Gemini of Claude worden gekozen met één instelling. Start: regisseur op Gemini (bestaande, ingeregelde analyse), specialistgesprekken op Claude Sonnet 5.5. Daarna beslist de testset uit sectie 8. Sleutels alleen als Supabase-secrets.

**Afwijkingen van deze brief**
- **Correcties worden eerst in het concept op het toestel bewaard** en pas bij opslaan van het stuk in één transactie naar de server geschreven. Zo ontstaan er geen haakjes, gesprekken of correcties zonder kledingstuk. Prijs: van een nooit opgeslagen concept gaan ook de correcties verloren.
- **Geen aparte Conversation-tabel:** een gesprek is de lijst berichten bij een haakje.
- **Toegankelijkheid:** het gedrag van de demo blijft, maar met tekst van minstens 16 px en knoppen van minstens 44 px, zoals de projectregels vragen. De demo gebruikt kleinere maten.
- **"Geen extra schermen":** het nieuwe scherm vervangt op termijn Nieuw stuk, dus er komt netto geen scherm bij.
- **Opslaan betekent nog steeds meteen tonen in de boetiek,** gelijk aan het huidige Nieuw stuk, tenzij Martijn anders besluit.

**Stappen**
0. Deze documenten in de repository.
1. Het scherm met haakjes, zonder AI (toevoegen, bewerken, verwijderen, concept op het toestel).
2. Provider-adapter en regisseur.
3. Gesprek per haakje en "Nog nodig".
4. Opslaan met haakjes (migratie en RPC, alleen staff).
5. Later: verslepen, meerdere specialisten, testset en modelvergelijking, leren van voorbeelden, uitfaseren van het oude Nieuw stuk.

**Stand 13 december 2026:** stap 1 tot en met 4 zijn gebouwd en getest met nagebootste diensten, nog niet uitgerold. Wat er staat en wat nog niet: [README.md](README.md). Bij het bouwen vastgelegd:
- De bontsoort blijft van Nikki (bestaande projectregel): de regisseur stelt hem voor, Nikki kiest. *Vervangen op 14 december 2026: de bontsoort is een gewoon voorstel, zie [AI-SAMENWERKING.md](../AI-SAMENWERKING.md).*
- De regisseur start opnieuw als er foto's bijkomen, niet als er een foto wordt weggehaald.
- Een opgeslagen stuk opnieuw openen met zijn haakjes hoort bij stap 5.
