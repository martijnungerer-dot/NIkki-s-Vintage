@AGENTS.md

De projectregels staan in AGENTS.md. Controleer bij de start met /context of ze geladen zijn. Een ingelogde Claude-sessie geeft niet vanzelf toegang tot GitHub of Supabase.

## Startroutine bij een nieuwe sessie

1. Controleer branch en werkboom. Lees `docs/STATUS.md` en `docs/PLAN.md`.
2. Kan het: lees nieuwe feedback in Supabase `public.review_notes`. Alleen lezen, en welke al zijn afgehandeld staat in `docs/FEEDBACK-OPVOLGING.md`.
3. Meld kort:
   - wat er veranderd is sinds de laatste regel in STATUS;
   - waar het project staat;
   - wat de logische volgende stap is.

   Zeg erbij wat niet bereikbaar was.
4. Werk `docs/STATUS.md` alleen bij als deel van een taak die wordt gecommit, met gecontroleerde feiten.

## Invoerkant: haakjes-intake

Brief: [docs/haakjes-intake/haakjes-intake-brief.md](docs/haakjes-intake/haakjes-intake-brief.md). Referentie: [haakjes-demo.html](docs/haakjes-intake/haakjes-demo.html). Grondregels en modellen: [docs/AI-SAMENWERKING.md](docs/AI-SAMENWERKING.md).

- **Snelheid en gebruiksgemak gaan voor.** Geen bevestigingsstappen, statusworkflows of extra schermen. Nikki zegt één keer "Klaar voor de winkel".
- **Alleen de regisseur (zwaar model) draait vanzelf** bij het uploaden. Specialisten en andere zware acties (uitsnede, onderzoek, gesprek) starten alleen op verzoek, als een haakje of gegeven wordt geopend.
- **Herkomst:** elk haakje en gegeven is `ai` tot de mens het aanpast of er een gesprek over opent; daarna `mens`. Geen extra klik. Alleen `mens` telt als leervoorbeeld, een onbekeken AI-voorstel nooit.
- **Coördinaten** van haakjes zijn genormaliseerd (0 tot 1), nooit pixels.
- **Minimalistische UI:** alleen het essentiële.
- **Grote wijzigingen** beginnen in Plan Mode, op een aparte branch.
