# MilesToBooks — antwoord aan de iPhone-kant: kilometerteller-correcties en proefperiode per account

> 20 December 2026: brand and domain references updated to MilesToBooks / milestobooks.com only. Original feature test dates and versions remain historical; those tests were not repeated on the new host. For the current domain migration and contract version 1.7.0, see `ritora-ios-domein.md`.

Stand: 19 december 2026 · contractversie **1.7.0** (`docs/ritora-openapi.json`, te downloaden op `https://milestobooks.com/api/public/ritora-openapi.json`).

**Beschikbaarheid:** gebouwd en getest in de preview van de website. Op `https://milestobooks.com/api/public/v1` zijn de routes pas bereikbaar nadat de website opnieuw is gepubliceerd. Pas de iPhone-sync aan zodra `GET /odometer-corrections` daar 401 geeft zonder token (in plaats van 404).

Base URL blijft `https://milestobooks.com/api/public/v1`. Authenticatie blijft het bestaande Bearer-token van de aangemelde gebruiker. Sleutels voor externe systemen (`rit_…`) en koppelingen van AI-assistenten krijgen op deze routes 403.

## 1. Routes

| Methode | Pad | Antwoord |
|---|---|---|
| `GET` | `/vehicles/{vehicle_id}/odometer-corrections` | 200, lijst voor één voertuig |
| `PUT` | `/vehicles/{vehicle_id}/odometer-corrections/{correction_id}` | 201 nieuw, 200 bijgewerkt of ongewijzigd |
| `DELETE` | `/vehicles/{vehicle_id}/odometer-corrections/{correction_id}` | 204 zonder body, ook bij herhalen |
| `GET` | `/odometer-corrections` | 200, lijst over alle voertuigen (optioneel `vehicle_id`) |
| `GET` | `/odometer-corrections/deletions` | 200, verwijderde correcties voor andere apparaten |

De twee laatste routes stonden niet in het voorstel; ze zijn toegevoegd omdat de website de correcties tussen de ritten toont en omdat een verwijdering op de website ook de iPhone moet bereiken.

## 2. Velden (PUT-body)

```json
{
  "id": "stabiele-uuid-uit-de-iphone",
  "vehicle_id": "bestaande-voertuig-id",
  "recorded_at": "2026-12-19T10:15:00Z",
  "previous_reading_kilometers": 312138,
  "reading_kilometers": 312420,
  "source": "Manual correction",
  "note": "",
  "client_updated_at": "2026-12-19T10:15:03.250Z"
}
```

- Verplicht: `id`, `vehicle_id`, `recorded_at`, `reading_kilometers` (0 of hoger), `client_updated_at`.
- `id` en `vehicle_id` moeten gelijk zijn aan de waarden in het pad, anders 422.
- `previous_reading_kilometers`: getal van 0 of hoger, `null` of weglaten.
- `source` (max. 100 tekens, standaard `Manual correction`) en `note` (max. 2000 tekens, standaard leeg) zijn optioneel.
- Tijden met tijdzone en fractionele seconden worden geaccepteerd en in UTC teruggegeven.
- Alle tellerstanden zijn kilometers, ook als de gebruiker mijlen ziet.
- Het antwoord bevat dezelfde velden plus `created_at` en `updated_at`.

## 3. Regels

- Dezelfde PUT opnieuw sturen geeft 200 en geen tweede regel.
- Een kopie met een **oudere** `client_updated_at` dan de server heeft: **409**, `detail.code = "newer_copy_stored"`, met `detail.server_client_updated_at`. Er wordt niets overschreven; haal de serverversie op.
- Een gelijke of nieuwere `client_updated_at` wordt opgeslagen.
- Een correctie kan niet naar een ander voertuig verhuizen: 409 (`detail` is dan een tekst).
- Een correctie maakt nooit een rit aan en telt nergens mee als afstand, zakelijk, privé of tijd op locatie.
- **Opslaan of verwijderen van een correctie wijzigt `current_odometer` van het voertuig niet.** De actuele stand blijft via `POST`/`PUT /vehicles` lopen, zoals nu. Stuur dus beide: de voertuigstand en de correctieregel.
- Het voertuig moet bestaan: anders 404 bij `GET` en `PUT`.
- Wordt een voertuig verwijderd, dan verdwijnen de correcties mee en komen ze in de lijst met verwijderingen.

## 4. Verwijderen en tombstones

- `DELETE` geeft altijd 204, ook als de correctie al weg is of de server nooit heeft bereikt.
- De server onthoudt het ID. Een latere `PUT` met dat ID (bijvoorbeeld uit een offline wachtrij) geeft **410** en wordt niet opgeslagen. Behandel 410 als "definitief verwijderd, niet opnieuw proberen".
- `GET /odometer-corrections/deletions` geeft `{ id, vehicle_id, deleted_at }`, oudste verwijdering eerst. Gebruik `deleted_after` (inclusief) met de `deleted_at` van het laatst verwerkte item; hetzelfde item kan één keer terugkomen.

## 5. Paginering

Alle lijsten zijn kale arrays zonder totaal. Correcties: oudste eerst (`recorded_at` oplopend, dan `id`). Parameters: `limit` (1–500, standaard 100), `offset`, en voor correcties `recorded_after` (inclusief) en `recorded_before` (exclusief). Lees door tot een pagina korter is dan `limit`.

## 6. Statuscodes

| Code | Betekenis |
|---|---|
| 200 / 201 / 204 | Zie de tabel met routes |
| 401 | Token ontbreekt, is ongeldig of het account bestaat niet meer |
| 403 | Sleutel voor externe systemen of AI-assistent |
| 404 | Voertuig niet gevonden (`GET`, `PUT`) |
| 409 | Nieuwere kopie al opgeslagen, of correctie hoort bij een ander voertuig |
| 410 | Correctie is eerder verwijderd |
| 422 | Ongeldige invoer; `detail` is een lijst met `loc`, `msg`, `type` |

## 7. Gemeten in de preview (19 december 2026, twee proefaccounts)

| Aanroep | Gemeten |
|---|---|
| `PUT` nieuwe correctie | 201 |
| Dezelfde `PUT` opnieuw | 200, nog steeds één regel |
| `PUT` met oudere `client_updated_at` | 409 `newer_copy_stored` |
| `PUT` met nieuwere `client_updated_at` | 200 |
| `GET` of `PUT` door een ander account | 404; `GET /odometer-corrections` geeft daar een lege lijst |
| `DELETE` door een ander account | 204, er verdwijnt niets |
| Zonder token | 401 |
| ID in body wijkt af / negatieve stand | 422 |
| Zelfde ID bij ander voertuig | 409 |
| `DELETE`, en nogmaals | 204, 204 |
| Oude `PUT` na `DELETE` | 410 |
| `DELETE` vóór de eerste upload, daarna `PUT` | 410 |
| Voertuigstand en maandrapport voor en na | ongewijzigd |

Niet getest: een echte iPhone, en de gepubliceerde productie-omgeving.

## 8. Proefperiode per account (`GET /subscription`)

Besluit van de eigenaar op 19 december 2026:

- De proefperiode is **14 dagen vanaf de registratie van het account**, ook voor bestaande accounts. Oudere accounts zijn dus direct verlopen.
- De server legt start en einde één keer vast. Opnieuw installeren, een tweede iPhone of een nieuwe sessie start de periode niet opnieuw.
- **De website blokkeert nog niets.** Blokkeren volgt pas nadat een echte App Store-aankoop van begin tot eind is getest.

Nieuwe velden in het bestaande antwoord van `GET /subscription` (er is geen aparte `/entitlements`-route):

| Veld | Inhoud |
|---|---|
| `trial_started_at`, `trial_ends_at` | UTC; einde is start + 14 dagen |
| `access_status` | `trial`, `active`, `grace_period`, `expired`, `revoked` of `none` |
| `can_sync`, `can_export` | `true` bij `trial`, `active` en `grace_period` |
| `can_use_website` | voorlopig altijd `true` |

`active` en `grace_period` komen uit de door Apple ondertekende transactie en gaan vóór de proefperiode. `plan` blijft `personal`, `business` of `null`, met dezelfde vier product-ID's. De server weigert uploads zelf nog niet: bij `can_sync = false` houdt de app de wachtrij lokaal vast, zoals nu.

Gevraagd aan de iPhone-kant: vervang de lokale Keychain-termijn door `access_status`, `trial_ends_at` en `can_sync` uit dit antwoord, en toon de einddatum vóór afloop.

Nog niet gebouwd, bewust: pakketgrenzen (zoals maximaal aantal voertuigen), een paywall op de website, CSV/PDF-export op de website (de website heeft alleen de JSON-export van het account; de correcties staan daarin onder `odometer_corrections`). Een account dat wordt verwijderd en met hetzelfde e-mailadres opnieuw wordt aangemaakt, krijgt nu een nieuwe proefperiode.
