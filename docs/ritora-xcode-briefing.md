# Briefing for the Xcode-AI — MilesToBooks iPhone pairing

> 20 December 2026: brand and domain references updated to MilesToBooks / milestobooks.com only. Original feature test dates and versions remain historical; those tests were not repeated on the new host. For the current domain migration and contract version 1.7.0, see `ritora-ios-domein.md`.

## Assignment
Add a screen to the existing MilesToBooks iPhone app that pairs this device with the existing MilesToBooks account through a code. Work in the existing iOS architecture; do not replace a working login, trip registration or synchronisation. The website and iPhone communicate through the same MilesToBooks REST API, not directly with each other or between AI assistants.

The website creates the code under **Settings → iPhone pairing → Create pairing code**. The user enters it in the iPhone app. Only after a successful confirmation does the website show the device as paired. One paired iPhone per account. Pairing is a confirmation, not a Bluetooth connection, a live online indicator or a new login method. The code gives no access to another account.

## Server and contract
- Use as production base URL: `https://milestobooks.com/api/public/v1`.
- These new endpoints were tested in the Lovable preview. **The owner must publish again first before the iPhone can use this version at the public address.** Do not show a 404 on the new endpoints as "not paired", but as an API version that is not available.
- Do not use `api.manandcam.nl`: that is not set up as a host for this API.
- Add the paths below to the base URL without adding `/api/v1` or `/api/public/v1` again.
- The full OpenAPI contract is `docs/ritora-openapi.json`, version 1.1.0. That document uses `/api/v1` paths; `/api/public/v1` is the same API and the recommended path for the iPhone app.
- All four actions require `Authorization: Bearer <access_token>` of the existing signed-in MilesToBooks account. POST with JSON uses `Content-Type: application/json`.
- Let the user sign in first with the same email address/account as on the website. Keep the existing `/auth/login` and `/auth/refresh` flow. Store tokens safely in the iOS Keychain; never in logs, analytics or UserDefaults.
- Use only this REST API, not the Cloud storage directly. No new private keys are needed.

## API agreements

### 1. GET `/devices/iphone`
200, not paired yet:
```json
{"linked":false,"device_id":null,"device_name":null,"paired_at":null}
```
200, paired (example values):
```json
{"linked":true,"device_id":"installation-id-example","device_name":"My iPhone","paired_at":"2026-12-17T09:00:00Z"}
```
The fields are always present; three are nullable. Dates are ISO 8601 and can contain fractional seconds. Show the time in local notation. `linked` says nothing about a live internet connection or last activity. When the account pairing has a different `device_id` than this device, show "Another device paired", not "This device paired".

### 2. POST `/devices/iphone/confirm`
This is the action from the iPhone app. Example body (not a real code):
```json
{"code":"ABCD-1234-EF56","device_id":"installation-id-example","device_name":"My iPhone"}
```
- Code: 12 hex characters (0–9 and A–F). Lowercase letters, spaces and hyphens are normalised by the server. Use a plain text field, not a numeric keyboard: the code also contains letters.
- `device_id`: stable identification of this app installation, 1–100 characters. Reuse an existing suitable installation id; otherwise make a random UUID once and store it safely. Do not generate a new id with every request. Do not use an IMEI, hardware serial number or advertising id.
- `device_name`: 1–100 characters after trimming. Let the user enter a friendly device name, with "My iPhone" as default; no dependency on access to the personal system name.
- 200: the same `IphoneLink` body as with GET, with `linked: true`.
- The code is valid for ten minutes, works only within the same signed-in account and is one-time. Confirmation and consumption happen atomically.
- A new confirmation replaces the earlier iPhone of that account. Show a confirmation before sending when GET already returns another device.
- After a network timeout following confirmation, the server may already have paired successfully. Then fetch GET and check `device_id` before you POST again. A repeated confirmation with the same code gives 400.

### 3. DELETE `/devices/iphone`
No request body. 204 without response body. Removes the account pairing and any outstanding code. This is also allowed when no pairing exists. Let the user confirm deliberately with "Unpair iPhone" first; the account and the trips remain. The action is account-wide, also when another device is paired.

### 4. POST `/devices/iphone/pairing`
The website uses this to create a code, without request body. The iPhone does **not** need to call this itself for the entry screen.
201:
```json
{"code":"ABCD1234EF56","expires_at":"2026-12-17T09:10:00Z"}
```
A new code makes the previous one invalid but does not remove an existing iPhone pairing. Never show "paired" solely because a code exists. The website keeps the visible code only temporarily and has a "Refresh status" button after confirming on the phone.

## Errors and offline behaviour
- 400 on confirmation: `{"detail":"..."}`. Code invalid, expired, already used or not from the signed-in account. Let the user check the same account login and create a new code on the website. Show no success.
- 401: use the existing token refresh once and try again. If that fails, ask to sign in again. A pairing code can never replace a login.
- 422: invalid input; `detail` is a list with `loc`, `msg` and `type`. Show understandable field messages.
- 404: a new API version may not be published yet; show a clear availability message.
- 5xx or network error: show "The pairing could not be checked" with a retry. Do not turn an unknown status into paired or not paired.
- Do not automatically set "not paired" after app sign-out: signing out ends the session, but the confirmed account pairing stays until the user unpairs or deletes the account.
- A pairing activates no GPS tracking, background tasks, Bluetooth or permission for trips. Existing trip rules stay unchanged.

## iPhone screen
Add a section **Link the website** to the existing settings:
1. Existing account details and a status that comes from GET.
2. Explanation: open the MilesToBooks website, go to Settings and create a pairing code.
3. Text field "Pairing code", device name and button "Pair". Prevent double submits and show progress.
4. Only after 200 or a checked GET after a timeout: "This device paired". Show name and pairing date.
5. "Refresh status" and "Unpair iPhone" with confirmation.

## Acceptance tests in Xcode
- Without a session pairing is not possible; the same existing account login is used.
- Only creating a code on the website leaves the status not paired.
- A valid code on the same account gives 200; the website shows the entered name and date after refreshing.
- Another account, invalid, expired and already used code: no pairing and an understandable message.
- A new code makes the old one invalid; an existing pairing stays until the new code is confirmed.
- Two simultaneous confirmations with one code: at most one success.
- Restart the iPhone app and reload the website: the status keeps coming from GET.
- Timeout after POST: verify GET before confirming again; prevent a false failure after successful consumption.
- Unpairing gives 204 without a JSON parsing error; GET then gives `linked:false`.
- Deleting the account also removes the iPhone pairing; leave no test accounts or tokens behind.
- Check the error/offline status, VoiceOver labels and a keyboard with letters.

## Reporting back to the owner / Lovable
Report which existing iOS screens were adjusted, which production base URL was set and which acceptance tests were run on simulator and real device. Mention the exact HTTP status on errors, without tokens, passwords or actual pairing codes. Do not change the API contract silently; report a missing endpoint or field first.

The iOS source code is not present in this Lovable project. This briefing is the assignment for Xcode; a real iPhone test is only finished when that app has been adjusted and this API version has been published.
