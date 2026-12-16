# RITORA web

De website is een dunne client voor de losse RITORA REST API. Ze bewaart zelf geen ritten, voertuigen of accounts.

## Leidend contract
`docs/ritora-openapi.json` is de kopie van het contract dat de backend levert (OpenAPI 3.1.0, 19 endpoints). Veldnamen, classificaties en foutvormen volgen daarin; de website vertaalt die naar de schermwoorden.

## Onderdelen
- Basisadres: `VITE_RITORA_API_BASE_URL`, standaard `https://api.manandcam.nl/api/v1`.
- Proxy: `src/lib/ritora/api.server.ts` doet elke HTTP-call vanaf de server en bewaart tokens in httpOnly cookies.
- Server functions: `src/features/ritora/api.functions.ts`.
- Contracthelpers en formattering: `src/lib/ritora/contract.ts`; types in `src/lib/ritora/types.ts`.
- Pagina's: `src/routes/` met de gedeelde componenten in `src/features/ritora/`.

## Authenticatie
- Registratie vraagt e-mail, naam (`full_name`) en een wachtwoord van minstens 12 tekens. Het antwoord is een account zonder tokens, dus daarna volgt een inlogpoging.
- Inloggen: `POST /auth/login`. Een 401 betekent onjuiste inloggegevens.
- De access token (1 uur) en refresh token (30 dagen) staan in httpOnly cookies; de browser ziet ze niet.
- Bij een 401 probeert de proxy één keer te vernieuwen en probeert dan opnieuw.
- Uitloggen roept `POST /auth/logout` en wist de cookies.
- Account verwijderen vraagt het wachtwoord en stuurt dat naar `POST /auth/account/delete`.
- Wachtwoord herstellen staat in het contract (`/auth/password-reset/request` en `/auth/password-reset/confirm`) maar is in de website nog niet gebouwd.

## Gegevens
- Voertuigen: `manufacturer`, `model_name`, `registration_number`, `vehicle_type`, `fuel_type`, `initial_odometer`, `current_odometer`, `bluetooth_identifier`, `is_default`.
- Klanten: `name`, `company_name`, `address`, `contact_information`, `notes`.
- Projecten: `name`, `project_number`, `customer_id`, `address`.
- Ritten: `started_at` / `ended_at`, `origin_address` / `destination_address`, `gps_distance_kilometers`, `corrected_distance_kilometers`, `odometer_start` / `odometer_end`, `classification`, `business_purpose`, `business_distance_kilometers`, `private_distance_kilometers`, `detour_reason`, `detection_method`, `version`.
- Classificaties: `pending`, `business`, `private`, `mixed`. Op het scherm heet `pending` "Niet geclassificeerd".
- Filters op `GET /trips`: `vehicle_id`, `classification`, `started_after`, `started_before` (exclusive), `limit`, `offset`. De website stuurt de gekozen laatste dag als de dag erna, anders valt die dag zelf weg.
- Paginering: de API geeft een kale lijst zonder totaal. De website vraagt één rit extra; komt die terug, dan is er een volgende pagina.
- Rapporten: `period`, `trip_count`, `total_kilometers`, `business_kilometers`, `private_kilometers`, `pending_count`, `missing_data_count`. `/reports/yearly` geeft alleen de jaartotalen, dus de maandtabel bouwt de website uit twaalf maandrapporten.

## Botsingen
- Een schrijfpoging draagt `expected_version` mee. Geeft de API 409, dan ziet de gebruiker dat de rit elders is gewijzigd en wordt er niets overschreven.

## Status
- Het contract is nagebouwd in een lokale nabootsing en de volledige flow is gelopen: inloggen, overzicht, rittenfilter, ritdetails, classificeren, rapporten, instellingen, uitloggen.
- De echte API op `https://api.manandcam.nl/api/v1` was op 2026-12-16 niet bereikbaar. De website laat dan duidelijk zien dat hij niet verbonden is en laat niemand inloggen alsof het lukt.

## Ontbreekt in de API
- Verwijderen van ritten, klanten en projecten; alleen voertuigen hebben een DELETE.
- Versiecontrole op voertuigen, klanten en projecten.
- Totaal aantal ritten op `GET /trips`.
- Gemengde en niet-geclassificeerde kilometers in de rapporten.
- Accountverificatie bestaat niet; de website belooft die dan ook niet.
- Werkuren, bedrijfsleden en rollen, auto koppelen.
- `GET /auth/me`.

## Waar de API draait (open besluit, 2026-12-16)
`api.manandcam.nl` is nog niet in gebruik: de naam heeft geen eigen DNS-regel en de FastAPI-code staat niet in dit project. Drie routes, in volgorde van voorkeur:

1. **API in Lovable bouwen.** De 19 adressen uit `docs/ritora-openapi.json` worden server routes onder `src/routes/api/public/v1`, gegevens in de database die bij dit project hoort. Geen extra kosten, geen DNS-werk, één plek om bij te houden. De iPhone-app praat tegen dezelfde adressen. Nadeel: de opslag zit vast aan Lovable.
2. **FastAPI extern hosten** (Railway, Render, Fly.io). Code uploaden, https komt automatisch, één CNAME-record `api` bij Mijndomein naar het adres van die dienst. ± €5-7 per maand.
3. **Eigen server** (Hetzner of vergelijkbaar). ± €4 per maand, maar beveiliging, updates en backups zijn dan eigen werk.

Route 1 keert de eerdere afspraak "geen RITORA-data in Lovable Cloud" om; pas die nota om zodra de keuze is gemaakt.
