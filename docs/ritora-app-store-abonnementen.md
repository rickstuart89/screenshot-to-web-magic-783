# MilesToBooks — App Store subscriptions

> 20 December 2026: brand and domain references updated to MilesToBooks / milestobooks.com only. Original feature test dates and versions remain historical; those tests were not repeated on the new host. For the current domain migration and contract version 1.7.0, see `ritora-ios-domein.md`.

State 18 December 2026. Part A is for the owner (App Store Connect), part B is the assignment for the Xcode-AI. The MilesToBooks server is ready for this, with two reservations:

1. **The Bundle Identifier `nl.manandcam.ritora` is set on the server (18 December 2026).** Purchases from another app are refused with HTTP 400. At the public address this only applies after publishing again; until then that address answers 503.
2. This version is not yet at the published address. After publishing again the addresses below are reachable.

No real App Store purchase has been tested with it yet; the server was tested with faked purchases signed in the same way.

---

## Part A — Settings in App Store Connect

### 1. Beforehand (one-time)
- **Business → Agreements**: sign the *Paid Applications* agreement and fill in bank and tax information. Without this, products cannot be tested or sold.
- The app exists in App Store Connect with the final **Bundle Identifier**. That one can no longer be changed after the first upload.
- In Xcode, on the app target, turn on the **In-App Purchase** capability.

### 2. Subscription group
App → **Subscriptions** → new group.

| Field | Value |
| --- | --- |
| Group reference name | `MilesToBooks` |
| Group display name (English) | `MilesToBooks` |

One group, so someone never has two plans at the same time and can switch between plans.

### 3. The four subscriptions
The product IDs must be entered **literally** like this; the server only knows these four. A product ID can no longer be changed or reused after creation.

| Tier in the group | Reference name | Product ID | Duration | Price Netherlands (incl. VAT) |
| --- | --- | --- | --- | --- |
| 1 | Business year | `ritora.zakelijk.jaar` | 1 year | € 89.00 |
| 1 | Business month | `ritora.zakelijk.maand` | 1 month | € 8.95 |
| 2 | Personal year | `ritora.persoonlijk.jaar` | 1 year | € 49.00 |
| 2 | Personal month | `ritora.persoonlijk.maand` | 1 month | € 4.95 |

- **Tiers**: Business sits above Personal. From Personal to Business is then an upgrade (takes effect directly), the other way around a downgrade (takes effect at the next renewal). Month and year of the same plan sit at the same tier.
- **Price**: choose the Netherlands as the base country and let Apple convert the other countries. If one of these amounts is not in Apple's price list, choose the closest amount and report that to Lovable, so the prices on the website stay the same.
- **Availability**: at least the Netherlands; other countries by choice.
- **Introductory offer / free trial**: 14 days free as an introductory offer for new subscribers on each of the four products (user decision 2026-12-21). Apple decides eligibility; the server grants no free time of its own.
- **Family Sharing**: off. The server does not count shared purchases.

Localisation per subscription (English):

| Product ID | Display name | Description |
| --- | --- | --- |
| `ritora.persoonlijk.maand` | Personal – month | One vehicle, unlimited trips, business and private apart. |
| `ritora.persoonlijk.jaar` | Personal – year | One vehicle, unlimited trips, business and private apart. |
| `ritora.zakelijk.maand` | Business – month | Several vehicles, customers, projects and connections. |
| `ritora.zakelijk.jaar` | Business – year | Several vehicles, customers, projects and connections. |

Per subscription Apple also asks for a **screenshot for review** (the purchase screen in the app) and a short **note for the reviewer**.

### 4. Grace period after a failed payment
Subscriptions → **Billing Grace Period** → turn on.

| Field | Value |
| --- | --- |
| Duration | 16 days |
| Applies to | All renewals |
| Environment | Production and Sandbox |

The server keeps access open during this period.

### 5. Server notifications from Apple
App → **App Information** → *App Store Server Notifications*.

| Field | Value |
| --- | --- |
| Production URL | `https://milestobooks.com/api/public/v1/app-store/notifications` |
| Sandbox URL | the same URL |
| Version | **Version 2** |

Through these notifications MilesToBooks hears about renewals, cancellations, failed payments and refunds. If MilesToBooks later moves to its own domain, adjust these two URLs then; the current address keeps working.

**No** key for the App Store Server API and **no** shared secret are needed: the server checks Apple's signature itself.

### 6. Testing
- **Users and Access → Sandbox → Test Accounts**: create a test account for purchases without a real payment.
- Test purchases (Sandbox and TestFlight) give access on MilesToBooks as normal; under Settings → Subscription it then says that it is a test purchase.

### 7. What Apple requires on the purchase screen
Name and duration of the subscription, the price per period, and working links to the **terms of use** and the **privacy policy**; the same links belong in App Store Connect (privacy policy URL and licence agreement). The pages now exist in the preview at `https://milestobooks.com/terms` and `https://milestobooks.com/privacy`. They list `info@stu-art.nl` as the contact address. The user selected this existing contact address. Publish the website before using the pages for submission.

---

## Part B — Briefing for the Xcode-AI

### Assignment
Build the purchase of subscriptions with **StoreKit 2** into the existing MilesToBooks iPhone app. Work in the existing architecture; leave login, vehicles and the iPhone pairing alone. The MilesToBooks server is the truth about what an account may do: the app buys at Apple, submits the signed proof to MilesToBooks and then reads the status from MilesToBooks. Use no payment route of your own, no external purchase link and no licence keys.

### Server
- Base URL: `https://milestobooks.com/api/public/v1` (the same as now).
- Contract: `https://milestobooks.com/api/public/ritora-openapi.json`, version 1.3.0, tag `subscription`.
- Both app routes ask for `Authorization: Bearer <access_token>` of the signed-in account, with the existing token refresh on 401.
- A 404 on these routes means the new API version is not published yet; a 503 means the Bundle Identifier is not on the server yet. In both cases show "Subscriptions are not available yet", not "no subscription".

### Products
```
ritora.persoonlijk.maand   Personal, per month
ritora.persoonlijk.jaar    Personal, per year
ritora.zakelijk.maand      Business, per month
ritora.zakelijk.jaar       Business, per year
```
One subscription group `MilesToBooks`; Business sits above Personal. Fetch names and prices with `Product.products(for:)` and show `displayPrice`; do not fix any amounts in the app.

### 1. GET `/subscription`
```json
{
  "active": true,
  "status": "active",
  "plan": "business",
  "period": "yearly",
  "product_id": "ritora.zakelijk.jaar",
  "expires_at": "2027-12-18T10:00:00.000Z",
  "will_renew": true,
  "environment": "Sandbox",
  "app_account_token": "3f0c9a52-6c1e-4b7a-9a0e-2f6d1c8b7e55"
}
```
- All fields are always present. Without a purchase: `active:false`, `status:"none"` and the other fields `null`, except `app_account_token`.
- `active` decides about access. `plan` is `personal` or `business` and stays filled in for an expired subscription; use it only together with `active`.
- `status`: `none`, `active`, `grace_period` (payment failed, access continues until `expires_at`), `expired`, `revoked` (refunded or revoked).
- `will_renew` can be `null` while Apple has not reported it yet.
- `environment`: `Production` or `Sandbox`.
- `app_account_token` is the account id as a UUID. **Fetch this before a purchase.**

### 2. Buying
```swift
let token = UUID(uuidString: subscription.appAccountToken)!
let result = try await product.purchase(options: [.appAccountToken(token)])
```
- Always pass `appAccountToken`. That way the purchase belongs to the signed-in MilesToBooks account, also when the app crashes afterwards and Apple reaches the server before the app does.
- Only process `.success(.verified(transaction))`. With `.unverified` submit nothing; with `.pending` (for example Ask to Buy) report that the purchase is still waiting; with `.userCancelled` show nothing.
- Only buy when the user is signed in.

### 3. POST `/subscription/app-store`
Body:
```json
{
  "signed_transaction": "<jwsRepresentation of the VerificationResult>",
  "signed_renewal_info": "<optional: jwsRepresentation of renewalInfo>"
}
```
- `signed_transaction` is `verificationResult.jwsRepresentation` — the JWS from Apple, not the JSON of the transaction and not the old receipt.
- `signed_renewal_info` is optional and comes from `Product.SubscriptionInfo.Status.renewalInfo.jwsRepresentation`.
- 200: the same body as GET `/subscription`, with the status that now applies.
- Submitting is repeatable: sending the same transaction again gives 200 again.

Call `transaction.finish()` **after** a 200. Also finish after a 400 or 409 (sending again does not change the answer) and show the message. On a network error, 401 after a failed refresh, 5xx or 503: do **not** finish; StoreKit offers the transaction again later.

| Status | Meaning | In the app |
| --- | --- | --- |
| 200 | Processed | Show the status from the answer |
| 400 | Not signed by the App Store, another app, unknown product, local Xcode purchase or shared through Family Sharing | Show `detail`, no access |
| 401 | Session expired | Refresh, try once more, otherwise sign in |
| 409 | The purchase belongs to another MilesToBooks account | Explain: sign in with the account that bought it |
| 422 | Invalid input (`detail` is a list) | Programming error; log without the JWS |
| 503 | Server not set up yet | "Subscriptions are not available yet"; do not finish |

Errors have the shape `{"detail":"…"}`; with 422 `detail` is a list with `loc`, `msg`, `type`.

### 4. Keeping up
- At start-up, start one long-running task on `Transaction.updates` and submit every verified transaction (renewals, purchases on another device, finished pending purchases).
- After start-up and after signing in, submit all `Transaction.currentEntitlements`, then read GET `/subscription`.
- Also read GET `/subscription` when the app comes to the foreground. Renewals, cancellations, failed payments and refunds reach the server directly from Apple; the app does not have to report those itself.
- Offline: show the last known server status with the time; do not unlock anything on the basis of local StoreKit data only when the server earlier said "not active".

### 5. Restoring purchases
**Restore Purchases** button on the purchase screen and in the settings: `try await AppStore.sync()`, then submit all `Transaction.currentEntitlements` and read GET `/subscription`. If a 409 comes back, the subscription is already linked to another MilesToBooks account; say that clearly.

### 6. Managing and cancelling
**Manage Subscription** button: `AppStore.showManageSubscriptions(in:)`. The app itself cancels nothing and offers no refund. With `will_renew:false` show "Cancelled, access until <date>" and with `grace_period` a prompt to check the payment details.

### 7. Account and Apple ID
- A subscription belongs to one MilesToBooks account. If someone signs in with the same Apple ID on another MilesToBooks account, submitting gives 409; then do not offer a second purchase without an explanation.
- Signing out does not change the subscription.
- **Deleting the account does not stop the subscription at Apple.** Show a warning before deleting with a button to Manage Subscription when `active` is true.

### 8. Purchase screen (requirements from Apple)
Per product: name, duration, price per period (`displayPrice`), that it renews automatically until cancelled, and links to the terms of use and the privacy policy. Also Restore Purchases. No reference to buying outside the app. The plan content:
- Personal: one vehicle, unlimited trips, business and private apart, monthly and yearly overviews, website and iPhone app.
- Business: everything in Personal plus several vehicles, customers and projects, change history and read-only keys for external systems.

The server does not enforce these limits yet. So do not hide or block any existing features in the app on the basis of the plan without consulting the owner.

### 9. Testing
- A **StoreKit configuration file in Xcode** is usable for the screen, but those purchases are signed locally: the server refuses them with 400. That is intentional.
- You test the server link with a **Sandbox test account** on a real device or via **TestFlight**. The server accepts `Sandbox` and `Production`.
- In Sandbox a monthly subscription renews every few minutes and stops after a number of renewals; useful to see expiring.

### Acceptance tests
- Without a session buying is not possible.
- GET `/subscription` before a purchase: `active:false`, `status:"none"`, `app_account_token` filled in.
- Sandbox purchase Personal month → POST 200 → GET shows `active:true`, `plan:"personal"`, `period:"monthly"`, `environment:"Sandbox"`; the website shows the same under Settings → Subscription.
- Close the app directly after the purchase, before submitting: after restarting, the transaction is still submitted and finished.
- Upgrade to Business: GET shows `plan:"business"`.
- Cancelling in Sandbox: `will_renew:false`, `active` stays true until `expires_at`, then `expired`.
- Restoring purchases after reinstalling: access back without a new purchase.
- Same Apple ID, another MilesToBooks account: 409 and an understandable message, no access.
- Local Xcode purchase: 400, no access.
- Network off while submitting: the transaction stays open and is processed later.
- No JWS, tokens or passwords in logs or analytics.

### Reporting back
Report which screens were added, the Bundle Identifier used, and per acceptance test the outcome with the exact HTTP status. Do not change the contract silently; report a missing field or endpoint first.
