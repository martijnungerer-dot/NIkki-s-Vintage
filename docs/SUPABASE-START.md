# Supabase: beheer en sleutels

Het project `naxjrskfdedwvoeltigs` bevat de tabellen, de privéfoto-opslag en de serverfuncties ([DATA-MODEL.md](DATA-MODEL.md)). De website draait op Cloudflare Workers. Uitrollen van migraties en functies: [LIVEGANG.md](LIVEGANG.md). Een nieuw project inrichten: alle migraties uit `supabase/migrations/` in volgorde uitvoeren.

## Nikki als beheerder toevoegen

1. Open [Authentication → Users](https://supabase.com/dashboard/project/naxjrskfdedwvoeltigs/auth/users). Kies **Add user → Create new user** en maak een testgebruiker met e-mailadres en wachtwoord. Gebruik de optie om deze gebruiker te bevestigen (**Auto Confirm User**). Bewaar het wachtwoord zelf; deel het niet in de chat. Accountregistratie is niet ingebouwd in de app.
2. Kopieer de UUID van die gebruiker.
3. Voer in de SQL Editor uit, met de echte UUID op de aangegeven plek:

```sql
insert into public.staff (user_id)
values ('PLAK-HIER-DE-GEBRUIKERS-UUID');
```

Die UUID is een identifier, geen wachtwoord. Alleen een account in Authentication aanmaken geeft nog geen beheerrechten. De whitelist `staff` doet dat. Nikki kan vervolgens met e-mail en wachtwoord inloggen. Accountuitnodigingen via de app volgen later; voor de pilot beheert Martijn de accounts in Supabase.

### Wachtwoord vergeten

Het inlogscherm heeft de knop **Wachtwoord vergeten?**. Supabase mailt dan een link die terugkomt op de website, waar Nikki een nieuw wachtwoord kiest (minstens 8 tekens). Eenmalig instellen in [Authentication → URL Configuration](https://supabase.com/dashboard/project/naxjrskfdedwvoeltigs/auth/url-configuration):

1. **Site URL**: `https://nikki-s-vintage.martijnungerer.workers.dev/`
2. Onder **Redirect URLs** dezelfde link toevoegen.

Zonder die instelling stuurt Supabase de link naar een verkeerd adres. De standaardmail van Supabase werkt; die kan later een eigen tekst krijgen onder Authentication → Emails. Supabase verstuurt via de ingebouwde mailserver maar enkele mails per uur; de app meldt dat als er net al een link is gevraagd. De app laat nooit weten of een e-mailadres bekend is.

## Alleen publieke projectgegevens invullen

Voor de huidige pilot zijn de **Project URL** en actieve **Publishable key** al ingevuld in [app/config.js](../app/config.js). Voor een ander project gebruik je diens eigen gegevens uit Supabase. Een legacy **anon key** werkt ook. Deze gegevens mogen in de browser en in Git; de databaseregels bepalen de toegang.

Vul hier **nooit** een `service_role`, `sb_secret_...` of Gemini API-sleutel in. De Gemini-sleutel hoort uitsluitend bij stap 6.

Bouw opnieuw met `npm run build` en vernieuw de pagina. Log in via **Beheer**. Test eerst handmatig: één kledingstuk met een testfoto invoeren, alle gegevens controleren en opslaan. Na vernieuwen en in een tweede browser moet het stuk opnieuw verschijnen.

## Gemini aansluiten

Deze stap is optioneel voor handmatige invoer. Maak een afzonderlijke Gemini API-sleutel in [Google AI Studio](https://aistudio.google.com/api-keys). Een Gemini-chatabonnement is geen API-tegoed.

De serverfunctie staat in [supabase/functions/analyse](../supabase/functions/analyse/index.ts). Met de Supabase CLI vanuit de projectmap:

```sh
npx supabase login
npx supabase link --project-ref JOUW-PROJECTREF
npx supabase functions deploy analyse
```

`JOUW-PROJECTREF` is het niet-geheime project-ID uit je URL. Supabase-login en configuratie gebeuren op je eigen computer, niet via wachtwoorden in de chat.

Voeg onder **Edge Functions → Secrets** toe:

| Naam | Waarde |
|---|---|
| `GEMINI_API_KEY` | De geheime Gemini API-sleutel |
| `GEMINI_MODEL` | De exacte naam van het beschikbare tekst/beeld-analysemodel dat we kiezen in AI Studio |
| `ALLOWED_ORIGINS` | Eerst `http://localhost:4173`; later de exacte HTTPS-site-URL erbij, gescheiden door een komma |

Supabase levert `SUPABASE_URL` en `SUPABASE_SECRET_KEYS` aan de Edge Function. De functie gebruikt de sleutel met naam `default`; voor oudere projecten ondersteunt zij ook `SUPABASE_SERVICE_ROLE_KEY`. Deze blijven op de server. Geen geheime waarden in Git, CLI-argumenten of screenshots zetten.

De platform-JWT-controle staat voor deze functie uit in `supabase/config.toml`, omdat de functie zelf de bearer-token bij Supabase Auth verifieert en daarna de staff-whitelist controleert. Een publieke API-key alleen is onvoldoende om analyse te starten.

De daglimieten per functie staan in de migraties (tabellen `…_usage`). Mislukte AI-pogingen na de quotacheck tellen mee. Stel bij Google ook budgetmeldingen in.

### Persoonlijke volgorde (smaakprofiel)

De tweede serverfunctie, [supabase/functions/personalise](../supabase/functions/personalise/handler.mjs), rangschikt de collectie per bezoeker (zie [SMAAKPROFIEL.md](SMAAKPROFIEL.md)). Ze gebruikt dezelfde secrets als hierboven. Nodig: de migratie `20261110210000_personalise_usage.sql` en de uitrol:

```sh
npx supabase db push --remote
npx supabase functions deploy personalise
```

De functie is openbaar (bezoekers loggen niet in), daarom staat de platform-JWT-controle uit in `supabase/config.toml`. Ze controleert zelf de herkomst (`ALLOWED_ORIGINS`), een body van hoogstens 8 kB, en een daglimiet: 20 aanvragen per bezoeker per UTC-dag en 2000 voor het hele project. Een aanvraag zonder voorkeuren telt niet mee. Een bezoeker wordt alleen herkend aan een dagelijks wisselende, versleutelde afgeleide van het IP-adres (bij IPv6 per /64-blok); het IP-adres zelf wordt niet bewaard. De browser stuurt alleen de compacte smaaksamenvatting; de server leest zelf de gepubliceerde stukken. Zonder Gemini-sleutel of bij een storing geeft de functie de lokale volgorde terug, zodat de winkel blijft werken. Met `PERSONALISE_MODEL` kun je een goedkoper model kiezen dan voor fotoanalyse. Volledige stappen, kosten en controle met `npm run check:live`: [LIVEGANG.md](LIVEGANG.md).

## Online proefomgeving

De huidige proefomgeving gebruikt Cloudflare Workers Static Assets: [Nikki's boetiek](https://nikki-s-vintage.martijnungerer.workers.dev). De GitHub-koppeling bouwt `main` met `npm run build` en publiceert `dist/cloud`. Production workers.dev is ingeschakeld; een eigen domein is niet nodig. Cloudflare Pages blijft een alternatief voor een nieuwe omgeving. De latere Gemini Edge Function draait bij Supabase.

Na merge van de verbindingsconfiguratie moet Cloudflare opnieuw succesvol bouwen. Controleer daarna dat **Collectie geladen.** verschijnt. Bij het aansluiten van Gemini voeg je de exacte origin `https://nikki-s-vintage.martijnungerer.workers.dev` toe aan `ALLOWED_ORIGINS`. De collectie is leesbaar voor bezoekers; alleen de invoer vraagt beheerrechten. Gebruik in de testomgeving uitsluitend stukken en foto's die als test zichtbaar mogen zijn.

Preview-URL's zijn niet automatisch toegestaan voor AI. Voeg alleen een concrete test-origin toe; gebruik geen wildcard. Bewaar productiesleutels buiten een Gemini Canvas-export. De cloudapp wordt als website gebruikt; Gemini blijft een hulpmiddel voor ontwerp en code.

## Wat nog niet is aangesloten

Checkout, betaling, orders, reserveringen, klantaccounts en een winkelplatform. `sold` is een handmatige status en voorkomt geen dubbelverkoop via een betaalproces.

## Raming

Voor testen: Supabase Free, statische hosting gratis binnen de geldende voorwaarden, Gemini gratis waar het model/account dat toestaat of naar gebruik. Voor dagelijks gebruik was de werkbegroting €35–50 per maand, exclusief btw, ontwikkelwerk, betaaltransacties en eventueel meerverbruik. Controleer vóór abonnementen [Supabase](https://supabase.com/pricing), [Cloudflare](https://developers.cloudflare.com/pages/functions/pricing/) en [Google](https://ai.google.dev/gemini-api/docs/pricing). Er zijn geen abonnementen afgesloten.
