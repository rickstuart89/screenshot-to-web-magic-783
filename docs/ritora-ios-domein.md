# Briefing for the Xcode-AI — RITORA moves to ritora.online

Date: 2026-12-18. Contract: `docs/ritora-openapi.json` version **1.5.0** (unchanged; only the address of the server is different).

## What has changed
RITORA has its own domain. Website and API sit at the same address.

| | Old | New |
|---|---|---|
| Website | `https://screenshot-to-web-magic-783.lovable.app` | `https://ritora.online` |
| API base address | `https://screenshot-to-web-magic-783.lovable.app/api/public/v1` | `https://ritora.online/api/public/v1` |
| Contract | `…lovable.app/api/public/ritora-openapi.json` | `https://ritora.online/api/public/ritora-openapi.json` |
| App Store notifications | `…lovable.app/api/public/v1/app-store/notifications` | `https://ritora.online/api/public/v1/app-store/notifications` |

Not changed: all paths, fields, status codes, accounts, passwords, tokens, product IDs and the Bundle Identifier (`nl.manandcam.ritora`). It is the same server and the same storage; only the host name is different.

## Why the app must be adjusted
`ritora.online` is the main address. As soon as the domain is active, the old address and `www.ritora.online` redirect to `https://ritora.online`. Do **not** count on the app following that redirect correctly:

- `URLSession` turns a `POST`, `PUT` or `DELETE` into a `GET` without body on a 301/302: the trip is then not stored while the answer can look fine.
- `URLSession` does not send the `Authorization` header to another host: the request ends in 401.

So use `https://ritora.online` directly, without `www`.

## Assignment
1. Set the production base address to `https://ritora.online/api/public/v1`. Keep it in one place (configuration or build setting), not spread through the code.
2. Search the whole project for `screenshot-to-web-magic-783.lovable.app` and `lovable.app` and replace every occurrence: network code, tests, previews, `Info.plist`, `.xcconfig`, StoreKit configuration, links to the website inside the app.
3. Do not follow redirects for API requests. Implement `urlSession(_:task:willPerformHTTPRedirection:newRequest:completionHandler:)` and return `nil`; treat a 3xx as an error with a clear log line (host and status code, never tokens). That way a wrong address can no longer silently turn a `POST` into a `GET`.
4. Keep the user signed in. Access and refresh tokens in the Keychain stay valid, because they belong to the account and not to the host name. Do not force a sign-out and do not clear local trips or the queue.
5. Keep the queue with trips, location visits and deletions that have not been sent yet intact, and send those to the new address. Store only paths in the queue, not full URLs; if a full URL is in there, rewrite the host when sending.
6. Keep cursors (such as `deleted_after` for `GET /trips/deletions`) unchanged; they stay correct.
7. Check whether the app relies on the host name anywhere: App Transport Security exceptions, certificate pinning, a list of allowed hosts, Associated Domains. Replace the old host with `ritora.online`. No ATS exception is needed: the new address is simply HTTPS.
8. Links in the app to the website (signing in on the website, terms, privacy, help) point to `https://ritora.online`.

## Outside Xcode (by the owner in App Store Connect)
- **App Store Server Notifications V2**, production and sandbox: set the URL to `https://ritora.online/api/public/v1/app-store/notifications`. Do not count on Apple following a redirect (not tested); with the old address renewals and cancellations can be missed.
- Marketing URL, support URL and privacy policy URL: use `https://ritora.online/…` as soon as those pages exist.

## Order
The domain is still being set up at the moment. Only ship the adjusted app when the first check below succeeds. Until then the old address still works as before.

## Acceptance checks
| # | Check | Expected |
|---|---|---|
| 1 | `GET https://ritora.online/api/public/v1/vehicles` without token | 401 with JSON, no 3xx |
| 2 | `GET https://ritora.online/api/public/ritora-openapi.json` | 200, `info.version` = 1.5.0, `servers[0].url` = `https://ritora.online` |
| 3 | Update the app while the user is signed in | stays signed in, no new password needed |
| 4 | Trip that was in the queue before the update | appears on the website after the update |
| 5 | New trip, change, classification and deletion | 201 / 200 / 200 / 204 from host `ritora.online` |
| 6 | Searching the project for `lovable.app` | no hits |
| 7 | Temporarily set the base address to `https://www.ritora.online/...` | the app reports an error and silently sends nothing on |
| 8 | Sandbox purchase or test notification from App Store Connect | notification arrives at the new address (200) |
