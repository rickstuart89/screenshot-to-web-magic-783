# MilesToBooks web

The MilesToBooks REST API runs in this project itself (decision 2026-12-16). The website and the iPhone app use the same API and the same accounts.

## Leading contract
`docs/ritora-openapi.json` is the shared contract (OpenAPI 3.1.0, contract version 1.7.0). On 2026-12-17 four iPhone actions were added at the user's request. Field names, classifications and error shapes follow it; the website translates those into the words on screen.

## Parts
- API: `src/lib/ritora/backend/` — `router.server.ts` (addresses), `auth.server.ts` (accounts), `records.server.ts` (vehicles, customers, projects, trips, reports), `schemas.ts` (input rules, tested).
- Addresses: `/api/public/v1/...` (for the iPhone app and other outsiders) and the same under `/api/v1/...`.
- Storage: tables `ritora_vehicles`, `ritora_customers`, `ritora_projects`, `ritora_trips` and `ritora_user_preferences` in Lovable Cloud; every user sees only their own rows.
- Website: `src/lib/ritora/api.server.ts` calls the same API handler from the server and keeps tokens in httpOnly cookies. With `VITE_RITORA_API_BASE_URL` the website can point at an external server with the same contract.
- Server functions: `src/features/ritora/api.functions.ts`.
- Contract helpers and formatting: `src/lib/ritora/contract.ts`; types in `src/lib/ritora/types.ts`.
- Pages: `src/routes/` with the shared components in `src/features/ritora/`.

## Authentication
- Registration asks for email, name (`full_name`) and a password of at least 12 characters. The answer is an account without tokens, so a sign-in attempt follows.
- Sign in: `POST /auth/login`. A 401 means incorrect credentials.
- The access token (1 hour) and refresh token (30 days) sit in httpOnly cookies; the browser does not see them.
- On a 401 the proxy tries to refresh once and then tries again.
- Signing out calls `POST /auth/logout` and clears the cookies.
- Deleting the account asks for the password and sends it to `POST /auth/account/delete`.
- Password reset is in the contract but does not work yet: no reset email can be sent.

## Data
- Vehicles: `manufacturer`, `model_name`, `registration_number`, `vehicle_type`, `fuel_type`, `initial_odometer`, `current_odometer`, `bluetooth_identifier`, `is_default`.
- Customers: `name`, `company_name`, `address`, `contact_information`, `notes`.
- Projects: `name`, `project_number`, `customer_id`, `address`.
- Trips: `started_at` / `ended_at`, `origin_address` / `destination_address`, `gps_distance_kilometers`, `corrected_distance_kilometers`, `odometer_start` / `odometer_end`, `classification`, `business_purpose`, `business_distance_kilometers`, `private_distance_kilometers`, `detour_reason`, `detection_method`, `version`.
- Classifications: `pending`, `business`, `private`, `mixed`. On screen `pending` is called "Unclassified".
- Filters on `GET /trips`: `vehicle_id`, `classification`, `started_after`, `started_before` (exclusive), `limit`, `offset`. The website sends the chosen last day as the day after it, otherwise that day itself drops out.
- Pagination: the API gives a bare list without a total. The website asks for one trip extra; if that comes back, there is a next page.
- Reports: `period`, `trip_count`, `total_kilometers`, `business_kilometers`, `private_kilometers`, `pending_count`, `missing_data_count`. `/reports/yearly` gives only the yearly totals, so the website builds the month table from twelve monthly reports.

## Distance display units (2026-12-18, contract 1.6.0)
- `GET /settings` returns `distance_unit: "km" | "mi"`; accounts without a saved preference get `km`. `PUT /settings` saves the choice. Both routes require a signed-in session and refuse integration keys.
- The preference belongs to the account and survives signing out and signing in again. It is included as `preferences` in the account export and removed with the account.
- Stored trips, odometer readings and report responses remain kilometres. The website converts only what it displays and what the user enters, using the exact factor 1 mile = 1.609344 kilometres.
- The choice applies to the dashboard, trip lists and details, trip and vehicle forms, vehicles and reports. Storage is `ritora_user_preferences`, with owner-only read, insert and update policies.

## Conflicts
- A write attempt carries `expected_version`. If the API answers 409, the user sees that the trip was changed elsewhere and nothing is overwritten.

## iPhone pairing (2026-12-17)
- Settings shows the confirmed device name and pairing date, or honestly that the status could not be fetched.
- `GET /devices/iphone`, `POST /devices/iphone/pairing`, `POST /devices/iphone/confirm` and `DELETE /devices/iphone` require the existing bearer session; website and phone must use the same account.
- A code has 12 hex characters, is valid for ten minutes and is accepted only once. Storage contains only the hash. A new code replaces the old one without removing an existing pairing.
- The confirmation is enforced atomically in storage. Writing directly to the pairing is not allowed for signed-in users; reading is possible only for the owner, without the code hash.
- There is one iPhone per account; a new confirmation replaces the earlier one. This is not a live online status, a Bluetooth connection or permission for tracking. Unpairing also removes an outstanding code. Deleting the account cleans up the pairing.
- Website tested on desktop and mobile, with imitated iPhone calls: confirming, shielding between accounts, invalid/expired/reused code, new code, unpairing, reloading and account deletion. Test accounts cleaned up.
- `docs/ritora-xcode-briefing.md` contains the assignment for the iPhone app. The iOS source code is not present here; a real iPhone test waits for execution in Xcode and republishing of this API version.

## Integrations and keys (2026-12-17)
- Settings → Integrations · MilesToBooks API shows the API address, the authentication, the status and the routes; the routes come straight from the contract (`src/lib/ritora/openapi.ts`). The iPhone app no longer shows this information.
- The contract can be fetched without signing in at `/api/public/ritora-openapi.json`; it contains no account data.
- `GET/POST /integrations/keys` and `DELETE /integrations/keys/{key_id}` (only with a session) manage read-only keys for external systems. A key starts with `rit_`, is shown once and stored only as a hash; at most 10 active keys per account.
- A key works as `Authorization: Bearer rit_…` and only on `GET` for trips, vehicles, customers, projects and reports. Everything else gives 403; a revoked or unknown key 401. Revoking works immediately; deleting the account cleans up the keys.
- A key has no user session: the server then reads with its own rights, and every read action filters on the account of the key (`requireReader` in `keys.server.ts`).
- Status: there is no status route in the contract. A 401 on a protected route means the API answers. The website checks the account service behind the API.
- Tested with two test accounts in website and API: creating, showing once, reading, refused writes, shielding, revoking, limit, account deletion. Test accounts cleaned up. Externally usable only after publishing again.

## Subscriptions through the App Store (2026-12-18)
- User decision: subscriptions are bought in the iPhone app through the App Store; the website has no payment route. Assignment for Xcode and the settings for App Store Connect: `docs/ritora-app-store-abonnementen.md`.
- `GET /subscription` gives what now applies (`active`, `status`, `plan`, `period`, `expires_at`, `will_renew`, `environment`) and `app_account_token` (the account id) that the app passes as appAccountToken with the purchase.
- `POST /subscription/app-store` accepts the transaction signed by Apple. `POST /app-store/notifications` is the App Store Server Notifications V2 receiver; no session, the proof is Apple's signature.
- Check (`backend/apple-jws.ts`): ES256 signature, certificate chain up to the built-in Apple Root CA G3, Apple's markers on intermediate and end certificate, validity at the moment of signing. No live revocation check (OCSP) and no App Store Server API key needed.
- Then: the bundle id must match (`APP_STORE_BUNDLE_ID` in `src/lib/ritora/subscription.ts`; now `nl.manandcam.ritora`; empty would make both routes answer 503), the product must be one of the four in `APP_STORE_PRODUCTS`, only `Production` and `Sandbox` count (not local Xcode purchases), Family Sharing does not count.
- Linking to the account: a purchase with appAccountToken counts only for that account (otherwise 409); a subscription (`originalTransactionId`) belongs to the first account that submits it and cannot be claimed by a second one. A notification from Apple never moves a subscription.
- Storage `ritora_app_store_subscriptions`: one row per subscription with the latest transaction. The newest purchase wins; of the same purchase the last signed copy. Only the server writes, via `ritora_apply_app_store_transaction`; signed-in users read only their own row.
- The state follows from the transaction itself (end date, revocation, replaced by upgrade) plus the renewal details (renews or not, grace period); the kind of notification is only noted.
- Test purchases (Sandbox: TestFlight, App Review) also give access, because Apple reviews the app that way; `environment` shows it.
- Deleting the account removes the subscription rows but does not stop the subscription at Apple.
- The plans do not limit any features yet: there is no iPhone app that can sell yet, so enforcing would lock everyone out.
- Tested with a faked certificate chain and two test accounts (buying, restoring, another account, another app, unknown product, cancelling, upgrade, refund, grace period, expiring, forged notification, direct writing) and with Apple's real intermediate certificate against the built-in root. Not tested with a real App Store purchase.

## Location visits – time on location (2026-12-18)
At the user's request, following the briefing from the iPhone side. Contract version 1.4.0. Briefing for Xcode: `docs/ritora-ios-locatiebezoeken.md`.
- Routes: `PUT` and `DELETE /trips/{trip_id}/location-stays/{stay_id}`, `GET /trips/{trip_id}/location-stays`, `GET /location-stays` (`arrived_after`, `arrived_before` exclusive, `limit`, `offset`; bare list without a total).
- Fields: `id`, `trip_id`, `arrived_at`, `departed_at` (null while open), `latitude`, `longitude`, `address` (null if unknown), `detection_method`, `client_updated_at`, and in the answer `duration_seconds` (calculated by the server; null while open).
- A `PUT` sends the whole visit and is repeatable: 201 when created, 200 afterwards. There is no `expected_version`: only the iPhone writes, and a copy with an older `client_updated_at` is ignored by the database itself. A visit cannot move to another trip (409).
- Deleting is final: the database remembers the visit ID, and a later `PUT` with that ID gives 410.
- Only a signed-in session; keys for external systems get 403.
- Visits are in the account export (`location_stays`) and disappear with the trip or the account.
- The server does not know the home address; the iPhone app does not send home visits.
- Website: trip details show the visits of the trip; `/time-on-location` shows per Dutch calendar month the visits and the total of the visits with a departure time. Open visits do not count.
- State: walked through with test accounts (API and website). The iPhone app does not send visits yet; so no real visit has come in yet.

## Deleting trips permanently (2026-12-18, contract 1.5.0)
- Asked by the user through the briefing from the iPhone side. `DELETE /trips/{trip_id}` always gives 204 (also repeated, also for an unknown ID) and searches only within the signed-in account.
- The database remembers the trip ID in `ritora_trip_deletions`, however the trip was removed, and itself refuses any new row with that ID. `POST /trips`, `PUT /trips/{id}`, classify and `PUT` of a location visit then give 410.
- Route points sit in the trip itself and go with it; location visits disappear through the link to the trip. Reports and totals only count existing trips.
- `GET /trips/deletions` gives the IDs with `deleted_at`, oldest first, with `deleted_after` (inclusive), `limit` and `offset`. The list is not cleaned up while the account exists; it goes away when the account is deleted. Keys for external systems may read this list, not delete.
- There is no `deleted_at` on the trip itself and no change to existing trip fields. The change history of a deleted trip is not kept; only ID and moment remain.
- Website: button with confirmation at the bottom of the trip page. Briefing for Xcode: `docs/ritora-ios-ritten-verwijderen.md`.
- Tested with test accounts in API and website (30 checks, then cleaned up); not yet with a real iPhone.

## Odometer corrections (2026-12-19, contract 1.7.0)
Asked by the user through the briefing from the iPhone side. Reply for Xcode: `docs/ritora-ios-odometer-corrections.md`.
- Routes: `GET /vehicles/{vehicle_id}/odometer-corrections`, `PUT` and `DELETE /vehicles/{vehicle_id}/odometer-corrections/{correction_id}`, `GET /odometer-corrections` (`vehicle_id`, `recorded_after`, `recorded_before` exclusive) and `GET /odometer-corrections/deletions` (`deleted_after` inclusive). Bare lists, oldest first, `limit` and `offset`.
- A correction is an administration line: no trip is created, no total or report changes, and the vehicle's `current_odometer` is not touched by storing or deleting one.
- `PUT` sends the whole correction: 201 new, 200 afterwards. An older `client_updated_at` is refused by the database itself and answered with 409 (`newer_copy_stored`); a correction cannot move to another vehicle (409).
- Deleting always gives 204 and remembers the ID in `ritora_odometer_correction_deletions`, also for a correction that never arrived; a later `PUT` gives 410. Signed-in users cannot delete rows directly, only through `ritora_delete_odometer_correction`.
- Only a signed-in session; keys for external systems and assistant connections get 403.
- In the account export as `odometer_corrections`; removed with the vehicle or the account.
- Website: shown between the trips on `/trips`, each on exactly one page, hidden under a classification filter, with delete after confirmation. The website does not create corrections itself; editing a vehicle's current reading there records no correction.
- Gap: the website has no CSV or PDF export, so corrections are only in the JSON account export.
- Tested with two test accounts in API and website (30 checks, then cleaned up); not with a real iPhone.

## Trials only through the App Store (2026-12-21, contract 1.7.0 unchanged)
- User decision: new trial periods exist only as Apple's StoreKit introductory offer (14 days free for eligible new subscribers). Apple decides eligibility. No free time at registration, pairing, first use or on a new device.
- `ritora_account_trial()` only reads; the database refuses every new or changed row in `ritora_account_trials` (trigger `ritora_account_trials_closed`). Rows that existed on 2026-12-21 count until their original `trial_ends_at`: no extension, restart or stacking.
- An introductory period is an ordinary verified transaction: `active: true`, `status`/`access_status` `active`, `can_sync`/`can_export` true, `expires_at` the end of the free period. The server does not store the offer type, so the website cannot label it as a free period.
- Accounts without a legacy row get `trial_started_at`/`trial_ends_at` null and `access_status` `none` until Apple confirms a subscription for their `app_account_token`.
- Unchanged: sign-in, account management, pairing, `POST /subscription/app-store` (purchase and restore) and the Apple notification route stay reachable without access; the four product ids.
- Not tested with a real App Store or sandbox purchase.

## Access enforced on the server (2026-12-21, contract 1.8.0)
- `accessNeed` in `schemas.ts` names the calls: `POST /trips`, `PUT /trips/{id}`, `POST /trips/{id}/classify`, `PUT` of a location stay and `PUT` of an odometer correction need `can_sync`; `GET /reports/monthly|yearly` need `can_export`. Without it the answer is 402 with `detail`, for sessions, integration keys and assistants alike.
- Open without access (user decisions): sign-in, status, purchase/restore, pairing, vehicles, settings, integration keys, all reads of existing data, deletes, `GET /auth/export`, account deletion.
- The database refuses the same trip-data writes for a signed-in user itself (`ritora_require_access` on trips, stays and odometer corrections, error `P0402`), so a direct database call cannot get around the API. This SQL condition repeats `rowStatus` and the legacy trial test; change both together.
- Plan limits (Personal versus Business) are still not applied. `can_use_website` stays true.
- Tested with fixtures and a rolled-back database check, not with a real purchase or a signed-in browser session without access.
- Because preview and published site share one database, this took effect for the published site at once.

## Account-wide free trial (2026-12-19, contract 1.7.0) — superseded on 2026-12-21, kept as history
- User decisions: 14 days from the account's registration, also for existing accounts; the website does not block anything yet.
- `ritora_account_trials` holds start and end once per account; only the server writes it (backfill for existing accounts, `ritora_account_trial()` for new ones). A client cannot restart it.
- `GET /subscription` adds `trial_started_at`, `trial_ends_at`, `access_status`, `can_use_website` (always true for now), `can_sync` and `can_export`. A paid plan or its grace period wins over the trial.
- Nothing is enforced on the server: uploads are not refused and plan limits are not applied.
- Gap: deleting an account and registering again with the same email address gives a new trial.

## Choices the contract says nothing about
- `POST` on vehicles, customers and projects with an existing id updates that record, so a repeated synchronisation gives no error.
- `POST /trips` with an existing id returns the stored trip unchanged with 200; a new trip gives 201.
- `PUT` changes only the fields that were sent; route points and GPS distance therefore stay in place after a correction from the website.
- `audit_entries` are only added to: what the server already has (same `id`, or same content) is skipped. The server itself adds no rows.
- Classifying fully replaces the previous classification (customer, project, purpose, distances, detour reason).
- A trip asks for an existing vehicle (otherwise 404). Customer and project are not checked.
- A vehicle with trips cannot be deleted (409 with an explanation).
- There is at most one default vehicle.
- The database itself guards the version number of a trip: a new trip starts at 1 and every change must go exactly one version further.
- When deleting the account, the account is first blocked for storing, then the data and the account go away; a synchronisation that is still running can therefore leave nothing behind.
- Reports: period boundaries in Dutch time; distance = correction, otherwise GPS; business = business trips plus the business part of mixed trips; private the same; `missing_data_count` counts trips without an end time or without a distance.
- Password reset: `request` always answers 202 with the message that reset by email is not available yet; `confirm` gives 400, because no reset codes are issued while email does not work.
- An access token stays valid until it expires (1 hour), also after signing out; the refresh token is immediately invalid after signing out.

## Status
- 2026-12-16: the API is built in this project and walked through with a test account: registering, signing in, refreshing, vehicles, customers, projects, trips, version conflict (409, nothing overwritten), classifying, reports, export, shielding between two accounts, signing out and deleting the account. Then the same flow in the website.
- Primary address for the iPhone app: `https://milestobooks.com/api/public/v1`. Use this host directly; do not rely on redirects from older addresses. See `docs/ritora-ios-domein.md`. Publication is required for this contract metadata update to appear publicly.
- These changes were checked in the preview. The public address only delivers this new API version after publishing again; the current public version was not tested this round.

## Missing in the contract
- Deleting trips, customers and projects; only vehicles have a DELETE.
- Version check on vehicles, customers and projects.
- Total number of trips on `GET /trips`.
- Mixed and unclassified kilometres in the reports.
- Account verification does not exist; the website therefore does not promise it either.
- Working hours, company members and roles, linking a car.
- `GET /auth/me`.
- A public status route (health).
- Plan limits (for example one vehicle on Personal) are not enforced yet.

## State of the iPhone synchronisation (18 December 2026)
- The iPhone app synchronises the account, vehicles and the iPhone pairing; trips, route points, customers and projects not yet. Live test and field comparison: `docs/ritora-ios-sync-rapport.md`.

## Work-only location visits (18 December 2026)
Location visits are only stored and returned for explicitly business-classified trips. Private, mixed and pending trips return an empty visit list; PUT answers 403. Restrictive row policies and a write trigger enforce this for direct authenticated access too. Monthly lists and account exports exclude these visits. Historical non-business rows are not erased, but cannot be read by the app; they can become visible if a trip is explicitly reclassified business. The iPhone must stop collecting and sending non-business visits; that requires Xcode changes.

Customers and Projects are removed from website navigation, forms and marketing. Their existing records, export data and contract endpoints remain for compatibility, as requested. Old website addresses redirect to Dashboard.

## Assistant connections (MCP)

Outside the REST contract, the project serves an MCP endpoint at `/mcp` for AI assistants. A caller needs an OAuth access token issued after the user signs in and approves the request on `/.lovable/oauth/consent`; website session tokens and integration keys (`rit_…`) are refused. The four tools (`list_trips`, `get_trip`, `list_vehicles`, `get_mileage_report`) are read-only and call the API handler in-process as that user. Location visits are not offered. No REST endpoint or response field was added for this. The token an assistant receives is refused on the REST API itself (403) and, by the database gate `ritora_assistant_gate`, on everything except reading trips, vehicles and reports; location visits carry an extra policy that excludes assistant connections.
