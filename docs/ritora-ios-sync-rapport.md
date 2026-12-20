# MilesToBooks — report from web/API for the iPhone side (18 December 2026)

> 20 December 2026: brand and domain references updated to MilesToBooks / milestobooks.com only. Original feature test dates and versions remain historical; those tests were not repeated on the new host. For the current domain migration and contract version 1.7.0, see `ritora-ios-domein.md`.

Answer to the briefing "Synchronise the iPhone and web API again". Tested on the published website with a temporary test account that was deleted afterwards; existing accounts, vehicles and trips were not touched.

## 1. Production base URL

`https://milestobooks.com/api/public/v1`

Paths come directly behind this. The same answer also comes from `/api/v1`. The contract (OpenAPI 3.1, version 1.2.0) stands without signing in at `https://milestobooks.com/api/public/ritora-openapi.json`. `api.manandcam.nl` is not in use.

## 2. Live routes and measured statuses

| Route | Measured | Note |
| --- | --- | --- |
| `POST /auth/register` | 201 | Answer: `id`, `email`, `full_name`. Password at least 12 characters. |
| `POST /auth/login` | 200 | `access_token`, `refresh_token`, `token_type` = `bearer`, `expires_in` = 3600. Wrong password: 401. |
| `POST /auth/refresh` | 200 | Body `{ "refresh_token": … }`; gives a new token pair, keep both. |
| `POST /auth/logout` | 204, empty body | Body `{ "refresh_token": … }`. Does not remove the iPhone pairing. |
| `GET /vehicles` | 200 | Array. |
| `POST /vehicles` | 201 | Sending the same `id` again updates the vehicle and does not create a second one. |
| `PUT /vehicles/{id}` | in contract | Not needed for the current iOS client. |
| `DELETE /vehicles/{id}` | 204, empty body | Second time: 404 `{"detail":"Vehicle not found."}` — treat as "already gone". |
| `GET /devices/iphone` | 200 | `linked`, `device_id`, `device_name`, `paired_at` (null when not paired). |
| `POST /devices/iphone/confirm` | 200 | Code with or without hyphens. Consumed, expired or wrong code: 400. |
| `DELETE /devices/iphone` | 204, empty body | |
| `POST /devices/iphone/pairing` | 201 | Only used by the website. |
| `GET/POST /trips`, `GET/PUT /trips/{id}`, `POST /trips/{id}/classify` | 200/201, conflict 409 | Live, but the iOS client does not use them yet. |
| `GET/POST /customers`, `/projects`, `GET /reports/monthly`, `/reports/yearly` | live | Not used by iOS yet. |
| Protected route without or with an invalid token | 401 `{"detail":"Not signed in."}` | Refresh once, then sign in again. |
| Unknown path | 404 | Show as "API version or route not published", not as "not paired". |

Errors have the shape `{"detail": "text"}`; for input errors (422) `detail` is a list, for a version conflict (409) an object with `code`, `server_version` and `message`.

## 3. Differences iOS – API – database – website

### Vehicles: no differences

| Field | iOS | API (request and answer) | Website |
| --- | --- | --- | --- |
| `id` | yes | text, kept exactly as sent (also uppercase UUID) | the website makes its own UUID in lowercase |
| `manufacturer`, `model_name`, `registration_number` | yes | text, default empty | Make, Model, Registration |
| `vehicle_type`, `fuel_type` | yes | text; default `Car`, `Electric` | free text field |
| `initial_odometer`, `current_odometer` | yes | number ≥ 0 or null, in kilometres | Opening reading, Current reading |
| `bluetooth_identifier` | optional, legacy | text or null, may be missing | not shown, kept when editing |
| `is_default` | yes | boolean | Default vehicle |
| `created_at` | yes | only in the answer, ISO 8601 with time zone | not shown |

Point of attention for iOS: the website makes vehicle IDs in lowercase. Compare IDs as text exactly as the server gives them, or case-insensitively; do not send an existing ID back in another spelling, because that creates a second vehicle.

### iPhone pairing: no differences

Fields and behaviour match the briefing. The website shows a device only after a successful confirmation; the status is not a live connection and starts no GPS, Bluetooth or background tracking.

### Trips: route exists, iOS client missing

| iOS trip datum | API field | Status |
| --- | --- | --- |
| Trip ID, vehicle ID | `id`, `vehicle_id` | present; `vehicle_id` must be an existing vehicle of the account |
| Start and end time | `started_at`, `ended_at` | present |
| Departure and destination address | `origin_address`, `destination_address` | present |
| GPS coordinates and accuracy | `start_latitude`, `start_longitude`, `start_accuracy_meters`, `end_…` | present |
| GPS distance, corrected distance, odometer readings | `gps_distance_kilometers`, `corrected_distance_kilometers`, `odometer_start`, `odometer_end` | present, separate fields, kilometres |
| Classification | `classification`: `pending`, `business`, `private`, `mixed` | present; the API also knows `mixed` |
| Reason for classification | `business_purpose` (business purpose), `detour_reason` (detour) | no general reason field — missing |
| Customer and project reference | `customer_id`, `project_id` | present; customer and project must exist first |
| Business and private distance | `business_distance_kilometers`, `private_distance_kilometers` | present |
| Detection method | `detection_method` (free text, default `Manual`) | present |
| Confirmation status | — | missing; `pending` is the only signal |
| Server version and change time | `version`, `updated_at`, `created_at`; client sends `client_updated_at` and on change `expected_version` | present |
| Synchronisation status | — | local concept, does not belong in the API |
| GPS route points | `route_points[]`: `latitude`, `longitude`, `recorded_at`, `accuracy_meters`, `speed_meters_per_second` | present as part of the trip |
| Change history | `audit_entries[]` (free objects, add only) | present, shape not fixed |
| Location visits | — | missing |
| Recognised business and private addresses, home address | — | missing |
| Display in miles | — | display only; the API stores kilometres |

Existing trip behaviour, measured: `POST /trips` with an existing `id` makes no duplicate trip; `PUT /trips/{id}` with an outdated `expected_version` gives 409 and overwrites nothing; a trip only becomes business via `classification` or `POST /trips/{id}/classify`.

## 4. What does and does not synchronise

Yes, tested in both directions: account and signing in, refreshing the token, signing out, vehicles (adding, odometer reading, deleting) and the iPhone pairing.

Not: trips, GPS route points, customers, projects, location visits, recognised addresses and change history. The website now says that too.

## 5. Proposal for trip synchronisation

No new route or database change is needed to start; use the existing contract:

1. Send vehicles first, then customers and projects (`POST` with your own `id`), then trips.
2. New or offline trip: `POST /trips` with the local trip ID. Repeating is safe.
3. Change: `PUT /trips/{id}` with `expected_version` = last known `version`. Keep the `version` from every answer.
4. On 409: fetch the trip with `GET /trips/{id}`, let the user choose and send again with the new version. Mark the trip locally as synchronised only after 200 or 201.
5. Fetching: `GET /trips` with `started_after`, `started_before`, `vehicle_id`, `classification`, `limit`, `offset`.
6. Classifying: `POST /trips/{id}/classify` with `expected_version`.

Still to be decided by the owner before anything is added: a general reason field for the classification, a confirmation status, and whether location visits and recognised addresses should go to the server.

## 6. Changed on the web side

No changes to API, database or contract: vehicles and pairing already worked as agreed. Only texts: the home page, the sidebar, the Trips page and the iPhone pairing part now say that the account and vehicles are shared and that trips from the iPhone app do not arrive yet. This text change only goes live after publishing again.

## 7. Acceptance checks performed

| Check | Result |
| --- | --- |
| Signing in with the same account via API and website | passed |
| Pairing status from `GET /devices/iphone`; only a code is no pairing | passed |
| Confirmed iPhone appears on the website; the code is one-time | passed |
| Signing out keeps the pairing; unpairing gives 204 without body | passed |
| Vehicle via API visible on the website, with the same odometer reading and ID | passed |
| Vehicle via website visible via API | passed |
| Odometer reading changed on the website, read back via API | passed |
| Deleted vehicle does not come back, on both sides | passed |
| 401, 404 and 204 without body | passed |
| Real iPhone with the current app | not tested; the iPhone calls were imitated |
