# RITORA

## Nu
- [ ] Besluit: waar draait de RITORA-API? Opties in `docs/ritora-backend.md` — (1) API in Lovable bouwen, (2) FastAPI extern hosten, (3) eigen server. Wacht op de gebruiker.
- [x] Besluit gebruiker 2026-12-16: oude Cloud-opslag (accounts, ritten, voertuigen, koppelingen, ingebouwde /v1-API) wordt helemaal verwijderd.
- [x] Besluit gebruiker 2026-12-16: werkuren, bedrijfsleden en auto koppelen komen later in de API; pagina's gaan nu weg.
- [x] Webdashboard omgebouwd naar de RITORA REST API via een server-side proxy (tokens in httpOnly cookies).
- [x] API-contract vastgelegd in `docs/ritora-openapi.json` en de adapter, types en formulieren daarop gezet (2026-12-16).
- [x] Volledige flow gelopen tegen een lokale nabootsing van het contract: inloggen, overzicht, rittenfilter, ritdetails, classificeren, rapporten, instellingen, uitloggen.
- [x] Oude Cloud-tabellen gemarkeerd als niet meer in gebruik; de inhoud staat nog in de database.
- [ ] Oude Cloud-tabellen en -functies echt verwijderen — wacht op de instelling "Execute backward incompatible database migrations" in Settings → Agent permissions.

## Wacht op de API (endpoint ontbreekt in het contract)
- [ ] Werkuren.
- [ ] Bedrijfsleden en rollen.
- [ ] Auto koppelen.
- [ ] Ritten, klanten en projecten verwijderen.
- [ ] Versiecontrole op voertuigen, klanten en projecten.
- [ ] Totaal aantal ritten op `GET /trips`.
- [ ] Gemengde en niet-geclassificeerde kilometers in de rapporten.
- [ ] Huidige accountgegevens opvragen (`GET /auth/me`).
- [ ] Levensduur van tokens en of `refresh_token` wordt geroteerd.

## In het contract, nog niet gebouwd
- [ ] Wachtwoord herstellen (`/auth/password-reset/request` en `/auth/password-reset/confirm`).

## Later
- [ ] Dashboard onder mijn.manandcam.nl — publiceren en DNS pas op aparte opdracht.
- [ ] Exportmails — manandcam.nl kan bij Mijndomein geen NS-record aanmaken.
