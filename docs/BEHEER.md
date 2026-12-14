# Beheerkant voor Nikki

Alles achter de login: Jouw collectie, de invoer en de feedbackpotlood. Grondregels voor de AI: [AI-SAMENWERKING.md](AI-SAMENWERKING.md).

## Wat er staat

- **Bovenbalk:** de naam op twee regels (Guaranteed / Secondhand Fur) met iconen voor Boetiek, Vernieuwen en Account. Uitloggen staat op de collectiepagina.
- **Jouw collectie** (`app/admin/collection.js`):
  - een fotoraster met twee kolommen;
  - de eerste kaart is de +-kaart voor een nieuw stuk;
  - per stuk foto, titel, prijs en status;
  - een tik op de kaart opent het stuk;
  - "Markeer verkocht" vraagt het bedrag en geeft vijf seconden "Ongedaan maken". Verkocht kan nooit terug naar te koop;
  - onaffe stukken (concepten) staan vooraan met een rode rand en het aantal stappen dat nog nodig is.
- **Invoer met haakjes** (`app/haakjes/`): de nieuwe invoer. Zie [haakjes-intake](haakjes-intake/README.md).
- **Oud Nieuw stuk** (`app/intake/`): het vorige invoerscherm, met één vraag per keer. Het blijft als terugval tot de haakjes-intake bewezen werkt en wordt daarna weggehaald. Bouw er geen nieuwe functies op.
- **Foto's:** maximaal 16 per stuk. Een foto kan "alleen voor controle" zijn (label, naden, binnenkant, gebrek). De AI ziet die wel, bezoekers nooit; de server bewaakt dat. De app verwijdert EXIF-gegevens en verkleint de foto's.
- **Concepten** blijven op het toestel (IndexedDB). Uitloggen vraagt of ze bewaard blijven.
- **Feedbackpotlood** (`app/review-kit/`): Nikki tikt iets aan en schrijft wat ze vindt. Het komt in `public.review_notes`. Zo geeft zij feedback; zie [FEEDBACK-OPVOLGING.md](FEEDBACK-OPVOLGING.md).

## Ontwerpregels

- **Eén familie met de winkel:** dezelfde kleuren, letters (Newsreader), knoppen en iconen (`app/admin/tokens.css`).
- **Minimalistisch:** tekst alleen waar Nikki die nodig heeft. Uitleg komt hooguit één keer, en een fout blijft staan tot hij is opgelost.
- **Maten van de bediening:** tekst minstens 16 px, knoppen minstens 44 px, iconen met `aria-label`. Geen tekst over foto's. Geen geel of oranje, behalve het potlood.
- **Mobiel eerst:** schermafbeeldingen op 390 en 320 px bij elke wijziging.

## Nog open

- **Haakjes-intake:**
  - uitrollen naar Supabase;
  - specialisten per bijzonderheid en hun kennisbank;
  - verslepen;
  - een opgeslagen stuk opnieuw openen met haakjes;
  - de testset voor de modelkeuze;
  - het oude Nieuw stuk uitfaseren.
- **Begeleid meten:** het meetlint aflezen, met marge en zekerheid (zie AI-SAMENWERKING).
- **Fotocoach:** wat ontbreekt en wat beter kan. Wordt een rol van de regisseur, geen los scherm.
- **Verder werken op een ander apparaat:** concepten op de server.
- **Later, met een verkoopplatform:** reserveren, melding bij verkoop, verzendlabels.
