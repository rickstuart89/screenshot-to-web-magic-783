# MilesToBooks – deleting trips permanently: briefing for the iPhone app

> 20 December 2026: brand and domain references updated to MilesToBooks / milestobooks.com only. Original feature test dates and versions remain historical; those tests were not repeated on the new host. For the current domain migration and contract version 1.7.0, see `ritora-ios-domein.md`.

Contract: `docs/ritora-openapi.json` version **1.5.0**. Base address: `https://milestobooks.com/api/public/v1`.
The routes work at that address only after the website has been published again.

## What changed in the contract

| Change | Kind |
|---|---|
| `DELETE /trips/{trip_id}` | new |
| `GET /trips/deletions` | new |
| `410 Gone` on `POST /trips`, `PUT /trips/{trip_id}`, `POST /trips/{trip_id}/classify` | new answer on existing routes |
| `410 Gone` on `PUT /trips/{trip_id}/location-stays/{stay_id}` when the trip is deleted (was 404) | changed answer |

Existing fields of trips are **not** changed: no `deleted_at` was added to `TripResponse`, and `GET /trips` and `GET /trips/{trip_id}` give the same shape as before. A deleted trip simply no longer appears there (`GET /trips/{trip_id}` gives 404).

## `DELETE /trips/{trip_id}`

- Sign in with the normal access token. No body, no `expected_version`: deleting always wins.
- Answer: **204 without body**. Also when repeated, also when the trip was already gone, and also when the server never received the trip.
- A trip of another account is never touched: the server searches only within the signed-in account. The answer is 204 then too, so it reveals nothing about whether an ID exists.
- The GPS route points and the location visits of the trip disappear with it.
- The trip ID is remembered. Every later `POST /trips`, `PUT /trips/{id}`, `POST /trips/{id}/classify` or `PUT` of a location visit with that trip ID gives **410**.
- Other answers: 401 (not signed in or token expired → refresh and try again), 403 (a key for external systems), 5xx/no connection (keep in the queue and try again later).

## `GET /trips/deletions`

For deletions done elsewhere (website or another device).

- Parameters: `deleted_after` (ISO 8601 with time zone, **inclusive**), `limit` (1–500, default 100), `offset`.
- Answer: bare list `[{ "id": "…", "deleted_at": "2026-12-18T17:20:31.123456+00:00" }]`, oldest deletion first.
- `deleted_at` has microseconds. Use a date reader that accepts fractions of seconds, or keep the value as text and send it back unchanged.

### How you synchronise

1. Keep one value locally: the `deleted_at` of the last processed item (`lastDeletionCursor`). First time: empty.
2. Ask `GET /trips/deletions?deleted_after=<cursor>&limit=500&offset=0`. Continue with `offset += number received` until a page has fewer than `limit` items.
3. Delete every named trip locally, with route points and location visits, and take outstanding uploads for that trip out of the queue. Skip an ID that does not exist locally.
4. When fetching, subtract a margin of one minute from the cursor, so a deletion that was recorded just slightly later is not missed; duplicate items are harmless.
5. Only move the cursor forward after the whole series of pages has been processed. Because the bound is inclusive, the last item comes back once next time; that is harmless.
6. Do this **before** fetching `GET /trips` and before sending your own queue.

The server does not clean up this list while the account exists. A device that was offline for months therefore catches up; a new installation leaves `deleted_after` out.

## Queue in the app

- Deleting locally → item "delete trip X" in the queue, also offline. Outstanding uploads and changes for trip X may leave the queue right away.
- Connection back → `DELETE /trips/X`. On **204**: mark as synchronised.
- **410** on an upload or change means: the trip was deleted elsewhere. Delete it locally, take the item out of the queue and do not try again. Do not show this as an error.
- 401 → refresh the token and try again. 5xx or no connection → try again later.

## Acceptance checks

Walked through on the MilesToBooks side on 2026-12-18 with two test accounts (then deleted), against the API in the preview. Checks 1–3 also have an iPhone part that can only be reviewed in Xcode.

| # | Check | Outcome on the MilesToBooks side | HTTP |
|---|---|---|---|
| 1 | Deleting via the API (as the iPhone would) | trip gone from list, report and export | 204 |
| 2 | Deleting via the website | trip gone; ID is in `GET /trips/deletions` | 204 / 200 |
| 3 | Offline deletion sent later | same route; also fine when the trip never reached the server | 204 |
| 4 | Repeated `DELETE` | no error | 204 |
| 5 | Delayed upload does not put the trip back | `POST`, `PUT`, classify and location visit refused | 410 |
| 6 | Trip of another account | stays in place; answer reveals nothing | 204 |
| 7 | Route points and location visits | deleted along with it | – |

Still to do in Xcode: send `DELETE` from the queue, handle `GET /trips/deletions`, and handle 410. Then checks 1–3 with a real iPhone and the published site.
