# MilesToBooks – kilometres or miles: briefing for the iPhone app

> 20 December 2026: brand and domain references updated to MilesToBooks / milestobooks.com only. Original feature test dates and versions remain historical; those tests were not repeated on the new host. For the current domain migration and contract version 1.7.0, see `ritora-ios-domein.md`.

State: 18 December 2026 · contract version **1.6.0** (`docs/ritora-openapi.json`, downloadable at `/api/public/ritora-openapi.json`).

The account can now choose whether distances and odometer readings appear in kilometres or in miles. The website has this under **Settings → Distance units**. The iPhone app does not use the choice yet; this document describes what must happen in Xcode.

**Important:** the routes below work at the public address only after the website has been published again. Check before building that `GET {base}/settings` with a valid session gives `200` (and not `404`).

Base address: `https://milestobooks.com/api/public/v1`
Authentication: `Authorization: Bearer <access_token>` of the signed-in user, as with trips.

## What changed in the contract

| Change | Kind |
|---|---|
| `GET /settings` | new |
| `PUT /settings` | new |
| schema `DisplaySettings` | new |

No existing field of a trip, vehicle, customer, project or report was changed. Distances are still stored and transmitted in **kilometres**; the unit is a display preference only.

## Routes

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/settings` | The account's current display unit |
| `PUT` | `/settings` | Save the unit for the whole account |

Both need a signed-in session. An integration key (`rit_…`) is refused with **403** — external systems cannot read or change preferences.

### `GET /settings`

200:
```json
{"distance_unit":"km"}
```
`distance_unit` is always present and always `"km"` or `"mi"`. An account that never chose anything gets `"km"`.

### `PUT /settings`

Request body:
```json
{"distance_unit":"mi"}
```
200 returns the saved value, in the same shape as `GET`. The value is replaced, not merged, so always send `distance_unit`.

Answers: **401** not signed in or token expired (refresh once and retry), **403** an integration key was used, **422** a value other than `"km"` or `"mi"` ( `detail` is a list with `loc`, `msg`, `type`), **404** the API version is not published yet, **5xx** or no connection (keep the last known unit and try again later).

## The rule that must hold everywhere

- **Stored and transmitted values stay kilometres.** `gps_distance_kilometers`, `corrected_distance_kilometers`, `odometer_start`, `odometer_end`, `business_distance_kilometers` and `private_distance_kilometers` are always kilometres, whatever the user chose. Never convert a value before `POST /trips`, `PUT /trips/{id}` or `PUT /trips/{id}/classify`, and never store a converted value locally as if it were the real one.
- **Conversion happens at the edge only**: kilometres → on screen, user input → kilometres before sending.
- The international mile is exact: **1 mi = 1.609344 km**. Divide to show miles, multiply to send kilometres. Do not use 1.6 or 1.61.
- Rounding is presentation only: one decimal for distances, whole numbers for odometer readings. Never round the value that goes back to the server.

## Where the unit applies in the app

1. Trip distance fields: GPS distance, corrected distance, business distance, private distance.
2. Odometer readings: start and end, and the vehicle's current odometer.
3. Distance input fields: the user types in the chosen unit, with a step of 0.001 for miles and 0.1 for kilometres.
4. Totals on the dashboard, in reports and in any summary the app shows.
5. Unit labels next to the numbers: `km` or `mi`.

Time on location, durations, coordinates and accuracy in metres are **not** affected by this setting.

## How to implement it

1. One source of truth in the app: a `DistanceUnit` value (`km` or `mi`), read once from `GET /settings` after sign-in and kept in memory.
2. Cache the last known value locally (Keychain or a plain app setting) so the app still shows the right unit offline and on a cold start before the request finishes. Default to `km` when nothing is known yet.
3. Refresh the value when the app becomes active again, so a change made on the website appears on the phone without a restart.
4. Convert in the view layer (or in a small formatter used by every screen), not in the model. Keep one helper for each direction:
   - `display(kilometres) -> Double` — `unit == .mi ? kilometres / 1.609344 : kilometres`
   - `store(input) -> Double` — `unit == .mi ? input * 1.609344 : input`
5. When the user changes the unit in the app, `PUT /settings` immediately and show the new unit everywhere at once. The choice is account-wide, so the website and other devices follow it.
6. If the app has no unit setting of its own yet, at minimum read `GET /settings` and display in that unit; the website remains the place to change it.

## Acceptance tests in Xcode

- A fresh account with no choice returns `"km"` and the app shows kilometres.
- `PUT /settings` with `"mi"` returns 200; after a reload the app shows miles.
- A trip of 10 km shows **6.2 mi**; a corrected distance of 7 mi sent from the app arrives as **11.3 km** on the server and on the website.
- An odometer of 100,000 km shows **62,137 mi** (whole number, no decimals).
- Switching back to kilometres restores the original values exactly — no drift from repeated conversion.
- The unit survives an app restart and a sign-out/sign-in cycle.
- A change made on the website appears in the app after the app becomes active again.
- Offline: the app still shows the cached unit and can still save trips in kilometres.
- `GET /settings` with an integration key gives 403 and does not change the displayed unit.
- 401: refresh the token once and retry; a failed refresh asks to sign in again, it never falls back to a silently different unit.
- VoiceOver reads the unit with the number ("6.2 miles"), and the unit label is not the only way to tell km from mi.

## Reporting back to the owner / Lovable

Report which screens were adjusted, where the unit is read and cached, and which acceptance tests ran on simulator and real device. Mention the exact HTTP status on errors, without tokens or passwords. Do not change the API contract silently; report a missing endpoint or field first.

The iOS source code is not present in this Lovable project. This briefing is the assignment for Xcode; a real iPhone test is only finished when that app has been adjusted and this API version has been published.
