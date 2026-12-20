# MilesToBooks – location visits (time on location): briefing for the iPhone app

> 20 December 2026: brand and domain references updated to MilesToBooks / milestobooks.com only. Original feature test dates and versions remain historical; those tests were not repeated on the new host. For the current domain migration and contract version 1.7.0, see `ritora-ios-domein.md`.

State: 18 December 2026 · contract version **1.4.0** (`docs/ritora-openapi.json`, downloadable at `/api/public/ritora-openapi.json`).

The MilesToBooks API can now store location visits (`TripLocationStay`) per trip and the website shows them. The iPhone app does not send them yet; this document describes what must happen in Xcode.

**Important:** the routes below work at the public address only after the website has been published again. Check before building that `GET {base}/location-stays` with a valid session gives `200` (and not `404`).

Base address: `https://milestobooks.com/api/public/v1`
Authentication: `Authorization: Bearer <access_token>` of the signed-in user, as with trips.

## Privacy requirement — work only (18 December 2026)

Time on location is only for explicitly business-classified trips. Do not collect, cache or upload location visits for private, mixed or unclassified trips. A mixed trip does not identify which stop was business: do not infer this. This rule concerns location stays; it does not silently change the separate trip mileage/GPS contract.

- Save the trip and its business classification before sending its location visits.
- The server returns 403 for non-business visit writes. Stop retrying these as if they were network errors.
- Non-business visit reads return an empty list; monthly lists and account exports exclude them.
- After reclassification away from business, stop collecting visits and hide any cached visits immediately. Do not re-upload them under another trip id.
- Existing historical server rows are not erased by this change, but access is blocked while the trip is non-business.
- Hide the Time on location section on private, mixed and unclassified trip details. Label the overview: **Work locations only. Private, mixed and unclassified trips are not included.**
- Test business write/read, private/mixed/pending refusal, reclassification, offline queues and app resume. Never claim private location-stay tracking is disabled on iPhone until these device tests pass.

## Routes

| Method | Path | Purpose |
| --- | --- | --- |
| `PUT` | `/trips/{trip_id}/location-stays/{stay_id}` | Store or update a visit (repeatable) |
| `GET` | `/trips/{trip_id}/location-stays` | Visits of one trip, in order of arrival |
| `DELETE` | `/trips/{trip_id}/location-stays/{stay_id}` | Delete a visit (repeatable) |
| `GET` | `/location-stays?arrived_after=&arrived_before=&limit=&offset=` | All visits, newest first |

## Fields for `PUT`

| Field | Type | Required | Note |
| --- | --- | --- | --- |
| `id` | text, 1–100 characters | yes | Stable visit ID from the app (for example the UUID of `TripLocationStay`); equal to `stay_id` in the address |
| `arrived_at` | ISO 8601 with time zone | yes | Arrival time |
| `departed_at` | ISO 8601 or `null` | no | `null` or omitted while the departure is not known; may not be before `arrived_at` |
| `latitude` | number, −90 to 90 | yes | |
| `longitude` | number, −180 to 180 | yes | |
| `address` | text or `null`, max. 1000 | no | `null`, empty or omitted when reverse geocoding did not work |
| `detection_method` | text or `null`, max. 100 | no | Free text, for example `CLVisit` or `Work location` |
| `client_updated_at` | ISO 8601 with time zone | yes | Moment when the app last changed this visit |

A `PUT` always sends the **whole** visit. A field that is missing is stored as unknown.

Example (visit still open):

```json
{
  "id": "6F0B0C5E-2E0B-4E5B-9E0B-7C1D2A3B4C5D",
  "arrived_at": "2026-12-18T08:30:00Z",
  "departed_at": null,
  "latitude": 52.373,
  "longitude": 4.893,
  "address": "Dam 1, 1012 JS Amsterdam",
  "detection_method": "CLVisit",
  "client_updated_at": "2026-12-18T08:30:04Z"
}
```

The answer contains the same fields plus `trip_id`, `duration_seconds` (calculated by the server, `null` while the visit is open), `created_at` and `updated_at`.

## Rules of the server

- **First the trip, then the visit.** The trip must already be on the server (`POST /trips`); otherwise `404`. Synchronise visits therefore after the trip they belong to.
- **Repeatable.** Sending the same `stay_id` again never makes a second visit: the first time `201`, afterwards `200`.
- **Fill in the departure later.** Send the same visit again with `departed_at` and a newer `client_updated_at`.
- **Newest wins.** A copy with an older `client_updated_at` than the server already has is ignored. The answer is then `200` with the visit as the server stores it; treat that as successful. So increase `client_updated_at` with every change and not with a repeated send.
- **A visit stays with its trip.** The same `stay_id` under another `trip_id` gives `409`.
- **Deleting** gives `204`, also when the visit was already gone. Deleting is final: a later `PUT` with the same `stay_id` gives `410`, so an old send from the queue does not put the visit back.
- **Home.** The app does not register the home address as a visit; so do not send such visits either. The server does not know the home address and cannot filter them out.
- A trip that is deleted by deleting the account takes its visits along.

## Answers

| Status | Meaning | What the app does |
| --- | --- | --- |
| `200` / `201` | Stored (or a newer version kept) | Mark the visit as synchronised |
| `204` | Deleted | Mark the deletion as processed |
| `401` | Session expired | Refresh the token and try again |
| `403` | Read-only key used | Use the session of the user |
| `404` | Trip is not on the server yet | Synchronise the trip first, then the visit |
| `409` | Visit ID belongs to another trip | Do not try again; log it |
| `410` | Visit was deleted earlier | Do not try again; take it out of the queue |
| `422` | Invalid input (for example departure before arrival) | Do not try again; log the `detail` |
| `5xx` / no connection | Temporary | Keep in the queue and try again later |

## Queue in the app

1. Keep per visit locally whether the last change was sent (compare with `client_updated_at`).
2. After a successful trip synchronisation: send all unsent visits of that trip with `PUT`.
3. Send a visit directly on arrival (open) and again on departure; visits made offline go along as soon as there is a connection.
4. Visits deleted locally: `DELETE`, also in the queue.

## Acceptance tests

1. Trip with one visit without departure → the website shows the visit as "Open", without a duration.
2. Departure detected → the same visit shows arrival, departure and duration; no second row has been added.
3. The same `PUT` twice → still one visit.
4. Sending an old open version after the closed version → the visit stays closed.
5. Visit without address → the website shows "Address not determined" with the coordinates.
6. Offline trip with two visits → after a connection the trip and both visits are on the website.
7. Delete a visit locally → it disappears from the website.
8. Second account → does not see the visits of the first account.

## Reporting back

Let us know what value the app puts in `detection_method` and whether `client_updated_at` is increased with every change, and send the `trip_id` and the `stay_id`s of one real trip, so the website side can check what has arrived.
