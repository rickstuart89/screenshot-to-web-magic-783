# RITORA web

De RITORA REST API draait in dit project zelf (besluit 2026-12-16). De website en de iPhone-app gebruiken dezelfde API en dezelfde accounts.

## Leidend contract
`docs/ritora-openapi.json` is het gedeelde contract (OpenAPI 3.1.0, contractversie 1.3.0). Op 2026-12-17 zijn vier iPhone-acties toegevoegd op verzoek van de gebruiker. Veldnamen, classificaties en foutvormen volgen daarin; de website vertaalt die naar de schermwoorden.

## Onderdelen
- API: `src/lib/ritora/backend/` — `router.server.ts` (adressen), `auth.server.ts` (accounts), `records.server.ts` (voertuigen, klanten, projecten, ritten, rapporten), `schemas.ts` (invoerregels, getest).
- Adressen: `/api/public/v1/...` (voor de iPhone-app en andere buitenstaanders) en hetzelfde onder `/api/v1/...`.
- Opslag: tabellen `ritora_vehicles`, `ritora_customers`, `ritora_projects`, `ritora_trips` in Lovable Cloud; iedere gebruiker ziet alleen zijn eigen rijen.
- Website: `src/lib/ritora/api.server.ts` roept dezelfde API-handler aan vanaf de server en bewaart tokens in httpOnly cookies. Met `VITE_RITORA_API_BASE_URL` kan de website naar een externe server met hetzelfde contract wijzen.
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
- Wachtwoord herstellen staat in het contract maar werkt nog niet: er kan geen herstelmail worden verstuurd.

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

## iPhone-koppeling (2026-12-17)
- Instellingen toont de bevestigde toestelnaam en koppeldatum, of eerlijk dat de status niet kon worden opgehaald.
- `GET /devices/iphone`, `POST /devices/iphone/pairing`, `POST /devices/iphone/confirm` en `DELETE /devices/iphone` vereisen de bestaande bearer-sessie; website en telefoon moeten hetzelfde account gebruiken.
- Een code heeft 12 hextekens, is tien minuten geldig en wordt slechts eenmaal geaccepteerd. Opslag bevat alleen de hash. Een nieuwe code vervangt de oude zonder een bestaande koppeling weg te halen.
- De bevestiging wordt atomair afgedwongen in de opslag. Rechtstreeks schrijven naar de koppeling is niet toegestaan voor ingelogde gebruikers; lezen is alleen mogelijk voor de eigenaar, zonder codehash.
- Er is één iPhone per account; een nieuwe bevestiging vervangt de eerdere. Dit is geen live online-status, Bluetooth-koppeling of toestemming voor tracking. Ontkoppelen verwijdert ook een openstaande code. Account verwijderen ruimt de koppeling op.
- Website getest op desktop en mobiel, met nagebootste iPhone-aanroepen: bevestigen, afscherming tussen accounts, ongeldige/verlopen/hergebruikte code, nieuwe code, ontkoppelen, herladen en accountverwijdering. Testaccounts opgeruimd.
- `docs/ritora-xcode-briefing.md` bevat de opdracht voor de iPhone-app. De iOS-broncode is hier niet aanwezig; echte iPhone-test wacht op uitvoering in Xcode en opnieuw publiceren van deze API-versie.

## Integraties en sleutels (2026-12-17)
- Instellingen → Integraties · RITORA API toont het API-adres, de authenticatie, de status en de routes; de routes komen rechtstreeks uit het contract (`src/lib/ritora/openapi.ts`). De iPhone-app toont deze informatie niet meer.
- Het contract is zonder inloggen op te halen op `/api/public/ritora-openapi.json`; het bevat geen accountgegevens.
- `GET/POST /integrations/keys` en `DELETE /integrations/keys/{key_id}` (alleen met een sessie) beheren alleen-lezen sleutels voor externe systemen. Een sleutel begint met `rit_`, wordt eenmaal getoond en alleen als hash bewaard; hooguit 10 actieve sleutels per account.
- Een sleutel werkt als `Authorization: Bearer rit_…` en alleen op `GET` voor ritten, voertuigen, klanten, projecten en rapporten. Al het andere geeft 403; een ingetrokken of onbekende sleutel 401. Intrekken werkt direct; account verwijderen ruimt de sleutels op.
- Een sleutel heeft geen gebruikerssessie: de server leest dan met eigen rechten, en elke leesactie filtert op het account van de sleutel (`requireReader` in `keys.server.ts`).
- Status: er is geen statusroute in het contract. Een 401 op een beveiligde route betekent dat de API antwoordt. De website controleert de accountdienst achter de API.
- Getest met twee proefaccounts in website en API: aanmaken, eenmalig tonen, lezen, geweigerde schrijfacties, afscherming, intrekken, limiet, accountverwijdering. Proefaccounts opgeruimd. Extern bruikbaar pas na opnieuw publiceren.

## Abonnementen via de App Store (2026-12-18)
- Besluit gebruiker: abonnementen worden in de iPhone-app gekocht via de App Store; de website heeft geen betaalroute. Opdracht voor Xcode en de instellingen voor App Store Connect: `docs/ritora-app-store-abonnementen.md`.
- `GET /subscription` geeft wat nu geldt (`active`, `status`, `plan`, `period`, `expires_at`, `will_renew`, `environment`) en `app_account_token` (het account-id) dat de app als appAccountToken bij de aankoop meegeeft.
- `POST /subscription/app-store` neemt de door Apple ondertekende transactie aan. `POST /app-store/notifications` is de App Store Server Notifications V2-ontvanger; geen sessie, bewijs is Apple's handtekening.
- Controle (`backend/apple-jws.ts`): ES256-handtekening, certificaatketen tot de ingebouwde Apple Root CA G3, Apple's kenmerken op tussen- en eindcertificaat, geldigheid op het moment van ondertekenen. Geen live intrekkingscontrole (OCSP) en geen App Store Server API-sleutel nodig.
- Daarna: bundle-id moet kloppen (`APP_STORE_BUNDLE_ID` in `src/lib/ritora/subscription.ts`; nu `nl.manandcam.ritora`; leeg zou beide routes 503 laten antwoorden), het product moet een van de vier in `APP_STORE_PRODUCTS` zijn, alleen `Production` en `Sandbox` tellen (lokale Xcode-aankopen niet), Delen met gezin telt niet.
- Koppeling aan het account: een aankoop met appAccountToken telt alleen voor dat account (anders 409); een abonnement (`originalTransactionId`) hoort bij het eerste account dat het inlevert en kan niet door een tweede worden geclaimd. Een melding van Apple verplaatst nooit een abonnement.
- Opslag `ritora_app_store_subscriptions`: één rij per abonnement met de laatste transactie. De nieuwste aankoop wint; van dezelfde aankoop het laatst ondertekende exemplaar. Alleen de server schrijft, via `ritora_apply_app_store_transaction`; ingelogde gebruikers lezen alleen hun eigen rij.
- De toestand volgt uit de transactie zelf (einddatum, intrekking, vervangen door upgrade) plus de verlengingsgegevens (verlengt wel/niet, respijtperiode); het soort melding wordt alleen genoteerd.
- Testaankopen (Sandbox: TestFlight, App Review) geven ook toegang, omdat Apple de app zo beoordeelt; `environment` laat het zien.
- Account verwijderen haalt de abonnementsrijen weg maar stopt het abonnement bij Apple niet.
- De pakketten beperken nog geen functies: er is nog geen iPhone-app die kan verkopen, dus afdwingen zou iedereen buitensluiten.
- Getest met een nagemaakte certificaatketen en twee proefaccounts (kopen, herstellen, ander account, andere app, onbekend product, opzeggen, upgrade, terugbetaling, respijtperiode, verlopen, vervalste melding, rechtstreeks schrijven) en met Apple's echte tussencertificaat tegen de ingebouwde root. Niet getest met een echte App Store-aankoop.

## Locatiebezoeken – tijd op locatie (2026-12-18)
Op verzoek van de gebruiker, naar de briefing van de iPhone-kant. Contractversie 1.4.0. Briefing voor Xcode: `docs/ritora-ios-locatiebezoeken.md`.
- Routes: `PUT` en `DELETE /trips/{trip_id}/location-stays/{stay_id}`, `GET /trips/{trip_id}/location-stays`, `GET /location-stays` (`arrived_after`, `arrived_before` exclusief, `limit`, `offset`; kale lijst zonder totaal).
- Velden: `id`, `trip_id`, `arrived_at`, `departed_at` (null zolang open), `latitude`, `longitude`, `address` (null als onbekend), `detection_method`, `client_updated_at`, en in het antwoord `duration_seconds` (door de server berekend; null zolang open).
- Een `PUT` stuurt het hele bezoek en is herhaalbaar: 201 bij aanmaken, 200 daarna. Er is geen `expected_version`: alleen de iPhone schrijft, en een exemplaar met een oudere `client_updated_at` wordt door de database zelf genegeerd. Een bezoek kan niet naar een andere rit verhuizen (409).
- Verwijderen is definitief: de database onthoudt het bezoek-ID, en een latere `PUT` met dat ID geeft 410.
- Alleen een ingelogde sessie; sleutels voor externe systemen krijgen 403.
- Bezoeken staan in de accountexport (`location_stays`) en verdwijnen met de rit of het account.
- Het thuisadres kent de server niet; de iPhone-app stuurt thuisbezoeken niet mee.
- Website: ritdetails tonen de bezoeken van de rit; `/tijd-op-locatie` toont per Nederlandse kalendermaand de bezoeken en het totaal van de bezoeken met een vertrektijd. Open bezoeken tellen niet mee.
- Stand: met proefaccounts doorlopen (API en website). De iPhone-app verstuurt nog geen bezoeken; er is dus nog geen echt bezoek binnengekomen.

## Ritten definitief verwijderen (2026-12-18, contract 1.5.0)
- Gevraagd door de gebruiker via de briefing van de iPhone-kant. `DELETE /trips/{trip_id}` geeft altijd 204 (ook herhaald, ook voor een onbekend ID) en zoekt alleen binnen het ingelogde account.
- De database onthoudt het rit-ID in `ritora_trip_deletions`, hoe de rit ook is verwijderd, en weigert zelf elke nieuwe rij met dat ID. `POST /trips`, `PUT /trips/{id}`, classify en `PUT` van een locatiebezoek geven daarna 410.
- Routepunten staan in de rit zelf en verdwijnen mee; locatiebezoeken verdwijnen via de koppeling met de rit. Rapporten en totalen rekenen alleen met bestaande ritten.
- `GET /trips/deletions` geeft de ID's met `deleted_at`, oudste eerst, met `deleted_after` (inclusief), `limit` en `offset`. De lijst wordt niet opgeruimd zolang het account bestaat; bij account verwijderen gaat hij weg. Sleutels voor externe systemen mogen deze lijst lezen, niet verwijderen.
- Er is geen `deleted_at` op de rit zelf en geen wijziging aan bestaande ritvelden. De wijzigingshistorie van een verwijderde rit wordt niet bewaard; alleen ID en tijdstip blijven.
- Website: knop met bevestiging onderaan de ritpagina. Briefing voor Xcode: `docs/ritora-ios-ritten-verwijderen.md`.
- Getest met proefaccounts in API en website (30 controles, daarna opgeruimd); nog niet met een echte iPhone.

## Keuzes waar het contract niets over zegt
- `POST` op voertuigen, klanten en projecten met een bestaand id werkt dat record bij, zodat een herhaalde synchronisatie geen fout geeft.
- `POST /trips` met een bestaand id geeft de opgeslagen rit ongewijzigd terug met 200; een nieuwe rit geeft 201.
- `PUT` wijzigt alleen de velden die zijn meegestuurd; routepunten en GPS-afstand blijven dus staan bij een correctie vanaf de website.
- `audit_entries` worden alleen aangevuld: wat de server al heeft (zelfde `id`, of zelfde inhoud) wordt overgeslagen. De server voegt zelf geen regels toe.
- Classificeren vervangt de vorige classificatie volledig (klant, project, doel, afstanden, omrijreden).
- Een rit vraagt om een bestaand voertuig (anders 404). Klant en project worden niet gecontroleerd.
- Een voertuig met ritten kan niet worden verwijderd (409 met uitleg).
- Er is hooguit één standaardvoertuig.
- De database zelf bewaakt het versienummer van een rit: een nieuwe rit begint op 1 en elke wijziging moet precies één versie verder gaan.
- Bij account verwijderen wordt het account eerst geblokkeerd voor opslaan, daarna gaan de gegevens en het account weg; een synchronisatie die nog loopt kan dus niets achterlaten.
- Rapporten: periodegrenzen in Nederlandse tijd; afstand = correctie, anders GPS; zakelijk = zakelijke ritten plus het zakelijke deel van gemengde ritten; privé idem; `missing_data_count` telt ritten zonder eindtijd of zonder afstand.
- Wachtwoord herstellen: `request` antwoordt altijd 202 met de melding dat herstellen per e-mail nog niet beschikbaar is; `confirm` geeft 400, want er worden geen herstelcodes uitgegeven zolang e-mail niet werkt.
- Een toegangstoken blijft geldig tot hij verloopt (1 uur), ook na uitloggen; de verversingstoken is na uitloggen direct ongeldig.

## Status
- 2026-12-16: de API is in dit project gebouwd en doorlopen met een testaccount: registreren, inloggen, vernieuwen, voertuigen, klanten, projecten, ritten, versiebotsing (409, niets overschreven), classificeren, rapporten, export, afscherming tussen twee accounts, uitloggen en account verwijderen. Daarna dezelfde flow in de website.
- Adres voor de iPhone-app na publiceren: `https://ritora.online/api/public/v1` (eigen domein sinds 2026-12-18; `www.ritora.online` en het oude adres `https://screenshot-to-web-magic-783.lovable.app` verwijzen door en zijn geen API-adres meer; vast alternatief zonder doorverwijzing: `https://project--43192cba-9ebf-42fa-b185-8d8256625ee1.lovable.app/api/public/v1`). Zie `docs/ritora-ios-domein.md`.
- Deze wijzigingen zijn in de preview gecontroleerd. Het publieke adres levert pas deze nieuwe API-versie na opnieuw publiceren; de huidige publieke versie is deze ronde niet getest.

## Ontbreekt in het contract
- Verwijderen van ritten, klanten en projecten; alleen voertuigen hebben een DELETE.
- Versiecontrole op voertuigen, klanten en projecten.
- Totaal aantal ritten op `GET /trips`.
- Gemengde en niet-geclassificeerde kilometers in de rapporten.
- Accountverificatie bestaat niet; de website belooft die dan ook niet.
- Werkuren, bedrijfsleden en rollen, auto koppelen.
- `GET /auth/me`.
- Een publieke statusroute (health).
- Pakketgrenzen (bijvoorbeeld één voertuig bij Persoonlijk) worden nog niet afgedwongen.

## Stand iPhone-synchronisatie (18 december 2026)
- De iPhone-app synchroniseert account, voertuigen en de iPhone-koppeling; ritten, routepunten, klanten en projecten nog niet. Livetest en veldvergelijking: `docs/ritora-ios-sync-rapport.md`.
