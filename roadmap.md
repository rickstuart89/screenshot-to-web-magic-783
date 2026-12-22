# MilesToBooks

## Now
- [x] Explain external connections for beginners in Settings and public Support, distinguish iPhone pairing, and check public instructions on mobile/desktop; 136 tests pass. Signed-in Settings not browser-checked; external software setup depends on its provider.
- [x] Apply the supplied iPhone app icon to website navigation, workspace sidebar, sign-in, iPhone pairing, landing flow and favicon; public pages checked on desktop/mobile, 136 tests pass. Signed-in sidebar and pairing not browser-checked; no production test accounts created.
- [x] Easy single-day selection in Time on location; Visit status removed (including legacy URL filtering), range/location filters preserved; desktop/mobile and 110 tests checked.
- [x] Odometer corrections (2026-12-19, contract 1.7.0, briefing from the iPhone side): storage with deletion memory, `GET`/`PUT`/`DELETE /vehicles/{vehicle_id}/odometer-corrections[/{correction_id}]`, `GET /odometer-corrections` and `/odometer-corrections/deletions`, shown between the trips with delete after confirmation, included in the account export. Reply for Xcode: `docs/ritora-ios-odometer-corrections.md`.
- [ ] Sync odometer corrections from the iPhone app — outside this project (Xcode); only after publishing again.
- [ ] Account-wide 14-day trial (briefing 2026-12-19): store trial start/end per account and report access status through the API and Settings. User decision 2026-12-19: do NOT block the website yet; blocking follows once a real purchase has been tested. User decision 2026-12-19: the 14 days count from registration, also for existing accounts (older accounts are expired at once).
- [x] Agent integrations (2026-12-19): assistants connect at /mcp after sign-in and approval on /.lovable/oauth/consent; four read-only tools (trips, one trip, vehicles, mileage reports); two browser tools on the Trips page. Sign-in return, approval, token exchange and tool reads checked end to end against the preview; cancelling a request not exercised.
- [ ] Publish so assistants can reach the connection on milestobooks.com — only on the user's explicit request.
- [x] Create six MilesToBooks-branded authentication email templates and protected managed email routes.
- [x] Connect the existing MilesToBooks authentication templates to the selected milestobooks.com sender domain without replacing their branding.
- [ ] Activate custom auth email delivery — awaits Lovable-managed verification for milestobooks.com and publication. Password reset remains parked in the app.
- [x] Filter Time on location by date, location and visit status; show daily/location totals and decimal hours for invoice preparation. URL persistence, overnight/month-boundary allocation, shortcuts and mobile checked; 92 tests pass.
- [x] Restrict location visits to explicitly business trips in storage access, API and website; test private/mixed/unclassified exclusion.
- [x] Remove Customers and Projects from website navigation, forms and homepage; keep existing data and API compatibility (confirmed by user).
- [x] Update the Xcode briefings: work-only location visits and no Customers/Projects screens.
- [x] Deliver the Xcode briefing with shared English terminology from the web workspace: `docs/ritora-ios-english-copy.md`.
- [ ] Apply the shared English copy in the existing iPhone app — outside this project (Xcode); awaits iOS changes and device checks.
- [x] Kilometres/miles display setting (2026-12-18, contract 1.6.0): `GET` and `PUT /settings`, an account-wide Kilometres (km) / Miles (mi) choice under Settings, conversion in every workspace distance display and form; stored values remain kilometres. Persistence, mile input and mobile checked in the browser.
- [ ] Use the account's `distance_unit` in the iPhone app — outside this project (Xcode); briefing in `docs/ritora-ios-distance-units.md`; the API is available externally only after publishing again.
- [x] Everything in English (2026-12-18): the web environment, the API messages, the OpenAPI contract and the project documents are English; Dutch is removed and there is no language switch. Web addresses are English too: /trips, /trips/{id}, /time-on-location, /customers, /projects, /vehicles, /reports, /settings.
- [x] Trips deleted for good (2026-12-18, contract 1.5.0): `DELETE /trips/{id}`, a list of deletions for other devices, 410 for late uploads, a button with confirmation on the trip page; briefing in `docs/ritora-ios-ritten-verwijderen.md`.
- [ ] Send and fetch deletions in the iPhone app — outside this project (Xcode); only after publishing again. Then check with a real iPhone.
- [x] Time on location: own page and entry in the workspace, with an honest note that the data is not available yet.
- [x] Location visits in the API and on the website (2026-12-18, contract 1.4.0): store, fill in a later departure, repeatable, shown per trip and per month; briefing in `docs/ritora-ios-locatiebezoeken.md`.
- [ ] Implement work-only location stay collection in the iPhone app — outside this project (Xcode), then check on a real device. Do not collect visits for private, mixed or unclassified trips. Publish the changed API before testing public endpoints.
- [x] Pricing section on the landing page (Personal € 4.95, Business € 8.95 per month; proposed by the agent on request, 2026-12-18).
- [x] App Store subscriptions, MilesToBooks side (2026-12-18): check of Apple's signature, linking to the account, notifications from Apple (renewing, cancelling, refunding, expiring), `GET /subscription`, Subscription part under Settings, briefing in `docs/ritora-app-store-abonnementen.md`.
- [x] Bundle Identifier of the iPhone app filled in: `nl.manandcam.ritora` (given by the iPhone side, 2026-12-18). Works on the public address only after publishing again.
- [x] StoreKit 2 is built into the iPhone app (report from the iPhone side 2026-12-18); no Sandbox purchase tested yet.
- [ ] Create products in App Store Connect and build StoreKit into the iPhone app — outside this project (user / Xcode).
- [ ] Check a real test purchase (Sandbox/TestFlight) end to end once the app and the publication are there.
- [ ] Enforce plan limits (Personal: one vehicle; Business: customers, projects, keys) — only when buying in the app works, otherwise everyone is locked out.
- [x] Public Terms of use and Privacy policy pages at /terms and /privacy, with MilesToBooks styling and homepage links; publish before adding the URLs to the app and App Store Connect.
- [x] Use info@stu-art.nl as the contact address on both legal pages.
- [x] Use the user’s existing info@stu-art.nl mailbox instead of provisioning a new MilesToBooks inbox; app-email sending stays on milestobooks.com.
- [x] Settings → Integrations · MilesToBooks API: address, OpenAPI contract, authentication, status and routes (report from Xcode-AI 2026-12-17).
- [x] Read-only keys per connection for external systems (user choice 2026-12-17): create, show once, revoke; only read trips, master data and reports.
- [x] Add and test iPhone pairing through a one-time code (website and API).
- [x] Deliver a briefing for the Xcode-AI with endpoints, error handling and acceptance tests.
- [ ] Adjust the iPhone app — waits for the briefing to be carried out in Xcode; the source code is not in this project.
- [x] User decision 2026-12-16: the MilesToBooks API is built in this project.
- [x] API built according to `docs/ritora-openapi.json` on `/api/public/v1`, with its own storage per user; walked through with a test account and in the website.
- [ ] Publish so the iPhone app and external systems (keys, contract download) can reach the API — only on a separate instruction from the user.
- [x] User decision 2026-12-16: the old Cloud storage (accounts, trips, vehicles, connections, built-in /v1 API) is removed completely.
- [x] User decision 2026-12-16: working hours, company cars and linking a car come later in the API; the pages go away now.
- [x] Web dashboard rebuilt onto the MilesToBooks REST API through a server-side proxy (tokens in httpOnly cookies).
- [x] API contract captured in `docs/ritora-openapi.json` and the adapter, types and forms put on top of it (2026-12-16).
- [x] Full flow walked against a local imitation of the contract: sign in, overview, trip filter, trip details, classify, reports, settings, sign out.
- [x] Old Cloud tables marked as no longer in use; the content is still in the database.
- [ ] Really remove the old Cloud tables and functions — waits for the "Execute backward incompatible database migrations" setting in Settings → Agent permissions.

## Not in the contract (only build when the user extends the contract)
- [ ] Working hours.
- [ ] Company cars and roles.
- [ ] Linking a car.
- [ ] Deleting customers and projects.
- [ ] Version check on vehicles, customers and projects.
- [ ] Total number of trips on `GET /trips`.
- [ ] Mixed and unclassified kilometres in the reports.
- [ ] Fetching current account details (`GET /auth/me`).
- [ ] Public status route (health) for external checks.

## In the contract, not working yet
- [ ] Password reset — waits for a working sender domain for email; the API returns that honestly now.

## Later
- [ ] Dashboard under mijn.manandcam.nl — publishing and DNS only on a separate instruction.
- [ ] Export emails — manandcam.nl cannot create an NS record at Mijndomein.

## Rename to MilesToBooks (user decision 2026-12-20)
- [x] Visible name on the website, page titles, legal pages, auth emails and assistant title changed to MilesToBooks with "Drive. Track. Connect."; API paths, milestobooks.com, tables, keys and contract untouched.
- [x] Primary domain is milestobooks.com; OpenAPI host and documentation updated, contract version and routes unchanged.
- [ ] Rename the iPhone app in Xcode / App Store Connect — the user's work outside this project.
- [x] API human-readable error texts and contract title use MilesToBooks; technical identifiers remain unchanged.
- [x] Deliver the current domain/rename briefing for Xcode in `docs/ritora-ios-domein.md`.
- [ ] Publish the updated contract metadata — awaits a separate request.
- [ ] Verify rename, retained login and offline queue on a real iPhone — awaits Xcode changes.
