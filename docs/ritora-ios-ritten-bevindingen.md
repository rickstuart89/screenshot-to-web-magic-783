# MilesToBooks — findings on trips iPhone → website (18 December 2026)

> 20 December 2026: brand and domain references updated to MilesToBooks / milestobooks.com only. Original feature test dates and versions remain historical; those tests were not repeated on the new host. For the current domain migration and contract version 1.7.0, see `ritora-ios-domein.md`.

Measured in the storage behind `https://milestobooks.com/api/public/v1`. The website shows exactly what the server has; the points below must be solved in the iPhone app.

## What the server has at the moment

- One vehicle: VW Transporter, `initial_odometer` = 312138, `current_odometer` = 310000.
- One trip (`1B227263-549E-401B-8B11-1D482EDB0D8D`), received 18 December 14:41 (Dutch time):
  `classification` = `business`, `gps_distance_kilometers` = 2.233, `odometer_start` = 310000, `odometer_end` = empty, `corrected_distance_kilometers` = empty, `business_distance_kilometers` and `private_distance_kilometers` = empty, 72 route points, 3 rows of change history.
- No private trip at all. No customers, no projects.

## To fix in the iPhone app

1. **Not all trips are sent.** The app shows 4.11 km private; that trip is not on the server. Send every finished trip with `POST /trips`, also private and not yet classified trips, and mark a trip locally as synchronised only after 200 or 201. Show or log the answer when it is not 200/201 (422 = field rejected, 404 = `vehicle_id` unknown to this account).
2. **Changes after the first send do not arrive.** A second `POST /trips` with the same `id` changes nothing: the server returns the stored trip with 200. Use `PUT /trips/{id}` with `expected_version` for a change, or `POST /trips/{id}/classify` for the classification only. Send a trip therefore only when it has ended, or send a `PUT` afterwards.
3. **Closing odometer is missing.** `odometer_end` is empty. If the app calculates or shows a closing reading, send it along; otherwise leave it empty and do not show it in the app as measured.
4. **Opening reading and current reading of the vehicle do not match.** `initial_odometer` (312138) is higher than `current_odometer` (310000), and the trip starts at 310000. Check whether the two fields in the app have been swapped and whether `current_odometer` is updated after a trip with `PUT /vehicles/{id}`.
5. **Business/private split.** With `business` or `private`, `business_distance_kilometers` and `private_distance_kilometers` do not need to be sent; the server and the website then count the whole trip to that kind. Only with `mixed` are both fields needed.
6. **Automatically business.** The trip was set to business by the app itself ("recognised location: work address"). The agreement is that a trip only becomes business when the user says so: send such a trip as `pending` with the proposal in the app, and set it to `business` only after confirmation.

## Check after the adjustment

- Drive a private trip and a business trip; both appear within a minute on the website under Trips, with the same kilometres as in the app.
- The Dashboard shows the same business and private totals as the app.
- Change the classification in the app; the website shows the new classification and a higher version.
- The current odometer reading of the vehicle is the same on website and app and not lower than the opening reading.
