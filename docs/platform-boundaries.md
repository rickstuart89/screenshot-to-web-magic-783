# Phase 1 platform boundaries

The core is a React/TypeScript web application with a managed PostgreSQL backend. It is not a native iOS, Android or Kia Pleos package and is not yet a Docker/QNAP release.

GPS tracking requires explicit location permission and a visible, active browser tab. Mobile OS suspension and screen lock can interrupt GPS. No background service is assumed. Manual recording remains available. GPS coordinates are identified as GPS, and odometer values are manual in this phase. Work hours are separate from driving duration.

## Official Kia research (1 December 2026)
- Pleos SDK/API access requires a project and access request: https://developers.pleos.ai/playground/discover/developer-journey
- SDK resources: https://developers.pleos.ai/playground/discover/resources
- Kia Korea odometer documentation: https://developers.kia.com/web/v1/kia/specification/data/status_odometer

These documents do not establish approved access, EU PV5 support or compatibility for this account. No Kia endpoint is called by the MVP. The unavailable adapter returns null rather than fake readings. The mock adapter is test-only and never used by production screens.

## Deferred phases
2. Automatic GPS detection, configurable thresholds, destination rules, advanced PDF/Excel reporting.
3. Approved vehicle SDK access and a native driving-safe Pleos client.
4. Docker/QNAP packaging, backup restoration drills, production privacy/legal review and native platform testing.

## Privacy
Records are private to their owner. GPS tracking keeps current/previous points in memory and saves only start/end coordinates and total distance, not a full route trace. Export and record deletion are available; audit records remain for accountability. A complete GDPR policy, retention schedule and processing agreements require owner review before production.