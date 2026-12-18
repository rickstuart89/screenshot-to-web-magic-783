# RITORA — terugrapportage web/API voor de iPhone-kant (18 december 2026)

Antwoord op de briefing "iPhone- en web-API weer synchroniseren". Getest op de gepubliceerde website met een tijdelijk testaccount dat na afloop is verwijderd; bestaande accounts, voertuigen en ritten zijn niet aangeraakt.

## 1. Productie-base-URL

`https://screenshot-to-web-magic-783.lovable.app/api/public/v1`

Paden komen hier rechtstreeks achter. Hetzelfde antwoord komt ook van `/api/v1`. Het contract (OpenAPI 3.1, versie 1.2.0) staat zonder inloggen op `https://screenshot-to-web-magic-783.lovable.app/api/public/ritora-openapi.json`. `api.manandcam.nl` is niet in gebruik.

## 2. Live routes en gemeten statussen

| Route | Gemeten | Opmerking |
| --- | --- | --- |
| `POST /auth/register` | 201 | Antwoord: `id`, `email`, `full_name`. Wachtwoord minimaal 12 tekens. |
| `POST /auth/login` | 200 | `access_token`, `refresh_token`, `token_type` = `bearer`, `expires_in` = 3600. Fout wachtwoord: 401. |
| `POST /auth/refresh` | 200 | Body `{ "refresh_token": … }`; geeft een nieuw tokenpaar, bewaar beide. |
| `POST /auth/logout` | 204, lege body | Body `{ "refresh_token": … }`. Verwijdert de iPhone-koppeling niet. |
| `GET /vehicles` | 200 | Array. |
| `POST /vehicles` | 201 | Zelfde `id` opnieuw sturen werkt het voertuig bij en maakt geen tweede aan. |
| `PUT /vehicles/{id}` | in contract | Niet nodig voor de huidige iOS-client. |
| `DELETE /vehicles/{id}` | 204, lege body | Tweede keer: 404 `{"detail":"Voertuig niet gevonden."}` — behandel als "al weg". |
| `GET /devices/iphone` | 200 | `linked`, `device_id`, `device_name`, `paired_at` (null als niet gekoppeld). |
| `POST /devices/iphone/confirm` | 200 | Code met of zonder koppeltekens. Verbruikte, verlopen of foute code: 400. |
| `DELETE /devices/iphone` | 204, lege body | |
| `POST /devices/iphone/pairing` | 201 | Alleen door de website gebruikt. |
| `GET/POST /trips`, `GET/PUT /trips/{id}`, `POST /trips/{id}/classify` | 200/201, conflict 409 | Live, maar de iOS-client gebruikt ze nog niet. |
| `GET/POST /customers`, `/projects`, `GET /reports/monthly`, `/reports/yearly` | live | Nog niet door iOS gebruikt. |
| Beveiligde route zonder of met ongeldig token | 401 `{"detail":"Niet ingelogd."}` | Eén keer vernieuwen, daarna opnieuw inloggen. |
| Onbekend pad | 404 | Toon als "API-versie of route niet gepubliceerd", niet als "niet gekoppeld". |

Fouten hebben de vorm `{"detail": "tekst"}`; bij invoerfouten (422) is `detail` een lijst, bij een versieconflict (409) een object met `code`, `server_version` en `message`.

## 3. Verschillen iOS – API – database – website

### Voertuigen: geen verschillen

| Veld | iOS | API (verzoek en antwoord) | Website |
| --- | --- | --- | --- |
| `id` | ja | tekst, exact bewaard zoals gestuurd (ook hoofdletter-UUID) | website maakt zelf een UUID in kleine letters |
| `manufacturer`, `model_name`, `registration_number` | ja | tekst, standaard leeg | Merk, Model, Kenteken |
| `vehicle_type`, `fuel_type` | ja | tekst; standaard `Personenauto`, `Elektrisch` | vrij tekstveld |
| `initial_odometer`, `current_odometer` | ja | getal ≥ 0 of null, in kilometers | Beginstand, Huidige stand |
| `bluetooth_identifier` | optioneel, legacy | tekst of null, mag ontbreken | niet getoond, blijft behouden bij bewerken |
| `is_default` | ja | boolean | Standaardvoertuig |
| `created_at` | ja | alleen in het antwoord, ISO 8601 met tijdzone | niet getoond |

Aandachtspunt voor iOS: de website maakt voertuig-ID's in kleine letters. Vergelijk ID's als tekst precies zoals de server ze geeft, of hoofdletterongevoelig; stuur een bestaand ID niet in andere schrijfwijze terug, want dan ontstaat een tweede voertuig.

### iPhone-koppeling: geen verschillen

Velden en gedrag komen overeen met de briefing. De website toont een toestel pas na een geslaagde bevestiging; de status is geen live verbinding en start geen GPS, Bluetooth of achtergrondtracking.

### Ritten: route bestaat, iOS-client ontbreekt

| iOS-ritgegeven | API-veld | Status |
| --- | --- | --- |
| Rit-ID, voertuig-ID | `id`, `vehicle_id` | aanwezig; `vehicle_id` moet een bestaand voertuig van het account zijn |
| Start- en eindtijd | `started_at`, `ended_at` | aanwezig |
| Vertrek- en bestemmingsadres | `origin_address`, `destination_address` | aanwezig |
| GPS-coördinaten en nauwkeurigheid | `start_latitude`, `start_longitude`, `start_accuracy_meters`, `end_…` | aanwezig |
| GPS-afstand, gecorrigeerde afstand, kilometerstanden | `gps_distance_kilometers`, `corrected_distance_kilometers`, `odometer_start`, `odometer_end` | aanwezig, gescheiden velden, kilometers |
| Classificatie | `classification`: `pending`, `business`, `private`, `mixed` | aanwezig; de API kent ook `mixed` |
| Reden van classificatie | `business_purpose` (zakelijk doel), `detour_reason` (omweg) | geen algemeen redenveld — ontbreekt |
| Klant- en projectreferentie | `customer_id`, `project_id` | aanwezig; klant en project moeten eerst bestaan |
| Zakelijke en privéafstand | `business_distance_kilometers`, `private_distance_kilometers` | aanwezig |
| Detectiemethode | `detection_method` (vrije tekst, standaard `Handmatig`) | aanwezig |
| Bevestigingsstatus | — | ontbreekt; `pending` is het enige signaal |
| Serverversie en wijzigingstijd | `version`, `updated_at`, `created_at`; client stuurt `client_updated_at` en bij wijzigen `expected_version` | aanwezig |
| Synchronisatiestatus | — | lokaal begrip, hoort niet in de API |
| GPS-routepunten | `route_points[]`: `latitude`, `longitude`, `recorded_at`, `accuracy_meters`, `speed_meters_per_second` | aanwezig als onderdeel van de rit |
| Wijzigingshistorie | `audit_entries[]` (vrije objecten, alleen toevoegen) | aanwezig, vorm niet vastgelegd |
| Locatiebezoeken | — | ontbreekt |
| Herkende zakelijke en privéadressen, thuisadres | — | ontbreekt |
| Weergave in mijlen | — | alleen weergave; de API bewaart kilometers |

Bestaand ritgedrag, gemeten: `POST /trips` met een bestaand `id` maakt geen dubbele rit; `PUT /trips/{id}` met een verouderde `expected_version` geeft 409 en overschrijft niets; een rit wordt alleen zakelijk via `classification` of `POST /trips/{id}/classify`.

## 4. Wat nu wel en niet synchroniseert

Wel, in beide richtingen getest: account en inloggen, token vernieuwen, uitloggen, voertuigen (toevoegen, kilometerstand, verwijderen) en de iPhone-koppeling.

Niet: ritten, GPS-routepunten, klanten, projecten, locatiebezoeken, herkende adressen en wijzigingshistorie. De website zegt dat nu ook zo.

## 5. Voorstel voor rittensynchronisatie

Er is geen nieuwe route of databasewijziging nodig om te beginnen; gebruik het bestaande contract:

1. Stuur eerst voertuigen, dan klanten en projecten (`POST` met eigen `id`), daarna ritten.
2. Nieuwe of offline rit: `POST /trips` met het lokale rit-ID. Herhalen is veilig.
3. Wijziging: `PUT /trips/{id}` met `expected_version` = laatst bekende `version`. Bewaar de `version` uit elk antwoord.
4. Bij 409: haal de rit op met `GET /trips/{id}`, laat de gebruiker kiezen en stuur opnieuw met de nieuwe versie. Markeer de rit lokaal pas als gesynchroniseerd na 200 of 201.
5. Ophalen: `GET /trips` met `started_after`, `started_before`, `vehicle_id`, `classification`, `limit`, `offset`.
6. Classificeren: `POST /trips/{id}/classify` met `expected_version`.

Nog te beslissen door de eigenaar voordat er iets bij komt: een algemeen redenveld voor de classificatie, een bevestigingsstatus, en of locatiebezoeken en herkende adressen naar de server moeten.

## 6. Gewijzigd aan de webkant

Geen wijzigingen aan API, database of contract: voertuigen en koppeling werkten al volgens afspraak. Alleen teksten: de startpagina, de zijbalk, de pagina Ritten en het onderdeel iPhone-koppeling zeggen nu dat account en voertuigen worden gedeeld en dat ritten uit de iPhone-app nog niet binnenkomen. Deze tekstwijziging staat pas live na opnieuw publiceren.

## 7. Uitgevoerde acceptatiecontroles

| Controle | Resultaat |
| --- | --- |
| Inloggen met hetzelfde account via API en website | geslaagd |
| Koppelstatus uit `GET /devices/iphone`; alleen een code is geen koppeling | geslaagd |
| Bevestigde iPhone verschijnt op de website; code is eenmalig | geslaagd |
| Uitloggen laat de koppeling staan; ontkoppelen geeft 204 zonder body | geslaagd |
| Voertuig via API zichtbaar op website, met gelijke kilometerstand en ID | geslaagd |
| Voertuig via website zichtbaar via API | geslaagd |
| Kilometerstand gewijzigd op website, teruggelezen via API | geslaagd |
| Verwijderd voertuig komt niet terug, aan beide kanten | geslaagd |
| 401, 404 en 204 zonder body | geslaagd |
| Echte iPhone met de huidige app | niet getest; de iPhone-aanroepen zijn nagebootst |
