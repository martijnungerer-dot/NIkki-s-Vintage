@AGENTS.md

De gedeelde projectregels staan in AGENTS.md. Controleer bij start met /context of de projectinstructies geladen zijn. Lees docs/COLLABORATION.md voor branch- en overdrachtsafspraken. Een ingelogde Claude-sessie geeft niet automatisch toegang tot GitHub of Airtable.

## Startroutine bij een nieuwe sessie

1. Controleer branch en werkboom, en lees docs/STATUS.md, docs/PLAN.md en docs/CONCEPT.md.
2. Als de Airtable-connector beschikbaar is: lees alleen (geen schrijfacties) de base uit `airtable/connection.json`. Tel per tabel de records en vat per SKU samen: Editorial status, Condition, of er een gekoppelde meetset (met Verification) en foto's zijn. Lees of toon geen privévelden (Provenance notes, Purchase cost minor, Storage location) en geen Sync error-inhoud.
3. Meld kort: wat is er veranderd sinds de laatste regel in docs/STATUS.md, waar het project staat in PLAN.md, en wat de logische volgende stap is. Meld expliciet als Airtable niet bereikbaar was.
4. Werk docs/STATUS.md alleen bij als onderdeel van een taak die wordt gecommit, met gecontroleerde feiten.

Schrijven naar Airtable alleen als de gebruiker daar in die sessie concreet om vraagt. Standaard vult de gebruiker, Nikki of een andere afgesproken agent Airtable.

## Invoerkant: haakjes-intake

Volledige brief: docs/haakjes-intake/haakjes-intake-brief.md. Referentie-UI: docs/haakjes-intake/haakjes-demo.html.

- Snelheid en gebruiksgemak gaan voor. Geen bevestigingsstappen, statusworkflows of extra schermen.
- Zware AI-acties (uitsnede beoordelen, onderzoek, gesprek) alleen op verzoek van de gebruiker, nooit automatisch.
- Alleen de regisseur (zwaar model) draait automatisch bij uploaden. Specialisten starten pas als een haakje wordt geopend.
- Elk haakje heeft een onzichtbare herkomstvlag: `ai` tot de mens het aanpast of er een gesprek over opent, daarna `mens`. Geen extra klik hiervoor.
- Alleen haakjes met herkomst `mens` tellen als leervoorbeeld. Onbekeken AI-voorstellen nooit.
- Coördinaten van haakjes altijd genormaliseerd opslaan (0 tot 1), nooit in pixels.
- Minimalistische UI: alleen het essentiële tonen.
- Begin elke grote wijziging in Plan Mode en werk op een aparte branch.
