# RITORA web

De website is een dunne client voor de losse RITORA REST API. Ze bewaart zelf geen ritten, voertuigen of accounts.

## Onderdelen
- Basisadres: `VITE_RITORA_API_BASE_URL`, standaard `https://api.manandcam.nl/api/v1`.
- Proxy: `src/lib/ritora/api.server.ts` doet elke HTTP-call vanaf de server en bewaart tokens in httpOnly cookies.
- Server functions: `src/features/ritora/api.functions.ts`.
- Contracthelpers en formattering: `src/lib/ritora/contract.ts`; types in `src/lib/ritora/types.ts`.
- Pagina's: `src/routes/` met de gedeelde componenten in `src/features/ritora/`.

## Authenticatie
- Inloggen en registreren gaan naar `POST /auth/login` en `POST /auth/register`.
- De access token (1 uur) en refresh token (30 dagen) staan in httpOnly cookies; de browser ziet ze niet.
- Bij een 401 probeert de proxy één keer te vernieuwen en probeert dan opnieuw.
- Uitloggen roept `POST /auth/logout` en wist de cookies.

## Gegevens
- Overzicht: voertuigen, recentste ritten, klanten en projecten.
- Ritten: filter op datum, voertuig en classificatie, met paginering.
- Ritdetails: GPS-afstand, gecorrigeerde afstand en kilometerstanden apart, plus geschiedenis wanneer de API die geeft.
- Rapporten: per maand en per jaar.

## Botsingen
- Een schrijfpoging draagt `expected_version` mee. Geeft de API 409, dan ziet de gebruiker dat de rit elders is gewijzigd en wordt er niets overschreven.

## Status
- De API op `https://api.manandcam.nl/api/v1` was op 2026-12-16 niet bereikbaar. De website laat dan duidelijk zien dat hij niet verbonden is en laat niemand inloggen alsof het lukt.

## Ontbrekende endpoints
Werkuren, bedrijfsleden en rollen, auto koppelen, wachtwoord herstellen, ritgeschiedenis, filters en een totaal op `GET /trips`, verwijderen van ritten/klanten/projecten, `GET /auth/me`, en de tokenlevensduur.
