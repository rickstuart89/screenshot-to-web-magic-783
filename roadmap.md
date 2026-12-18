# RITORA

## Nu
- [x] Ritten definitief verwijderen (2026-12-18, contract 1.5.0): `DELETE /trips/{id}`, lijst van verwijderingen voor andere apparaten, 410 voor late uploads, knop met bevestiging op de ritpagina; briefing in `docs/ritora-ios-ritten-verwijderen.md`.
- [ ] Verwijderingen versturen en ophalen in de iPhone-app — buiten dit project (Xcode); kan pas na opnieuw publiceren. Daarna met een echte iPhone nakijken.
- [x] Tijd op locatie: eigen pagina en ingang in de werkomgeving, met eerlijke melding dat de gegevens nog niet beschikbaar zijn.
- [x] Locatiebezoeken in de API en op de website (2026-12-18, contract 1.4.0): opslaan, later vertrek invullen, herhaalbaar, per rit en per maand getoond; briefing in `docs/ritora-ios-locatiebezoeken.md`.
- [ ] Locatiebezoeken versturen vanuit de iPhone-app — buiten dit project (Xcode); kan pas na opnieuw publiceren. Daarna één echte rit met bezoeken end-to-end nakijken.
- [x] Prijssectie op de landingspagina (Persoonlijk € 4,95, Zakelijk € 8,95 per maand; door de agent voorgesteld op verzoek, 2026-12-18).
- [x] App Store-abonnementen, RITORA-kant (2026-12-18): controle van Apple's handtekening, koppeling aan het account, meldingen van Apple (verlengen, opzeggen, terugbetalen, verlopen), `GET /subscription`, onderdeel Abonnement bij Instellingen, briefing in `docs/ritora-app-store-abonnementen.md`.
- [x] Bundle Identifier van de iPhone-app ingevuld: `nl.manandcam.ritora` (opgegeven door de iPhone-kant, 2026-12-18). Werkt op het publieke adres pas na opnieuw publiceren.
- [x] StoreKit 2 is in de iPhone-app gebouwd (melding iPhone-kant 2026-12-18); nog geen Sandbox-aankoop getest.
- [ ] Producten aanmaken in App Store Connect en StoreKit inbouwen in de iPhone-app — buiten dit project (gebruiker / Xcode).
- [ ] Echte testaankoop (Sandbox/TestFlight) end-to-end controleren zodra app en publicatie er zijn.
- [ ] Pakketgrenzen afdwingen (Persoonlijk: één voertuig; Zakelijk: klanten, projecten, sleutels) — pas wanneer kopen in de app werkt, anders is iedereen buitengesloten.
- [ ] Voorwaarden- en privacypagina op de website — Apple vraagt links daarnaar op het aankoopscherm; inhoud moet van de gebruiker komen.
- [x] Instellingen → Integraties · RITORA API: adres, OpenAPI-contract, authenticatie, status en routes (verslag Xcode-AI 2026-12-17).
- [x] Alleen-lezen sleutels per koppeling voor externe systemen (keuze gebruiker 2026-12-17): aanmaken, eenmalig tonen, intrekken; alleen ritten, stamgegevens en rapporten lezen.
- [x] iPhone-koppeling via een eenmalige code toevoegen en testen (website en API).
- [x] Briefing voor de Xcode-AI leveren met endpoints, foutafhandeling en acceptatietests.
- [ ] iPhone-app aanpassen — wacht op uitvoering van de briefing in Xcode; broncode staat niet in dit project.
- [x] Besluit gebruiker 2026-12-16: de RITORA-API wordt in dit project gebouwd.
- [x] API gebouwd volgens `docs/ritora-openapi.json` op `/api/public/v1`, met eigen opslag per gebruiker; doorlopen met een testaccount en in de website.
- [ ] Publiceren zodat de iPhone-app en externe systemen (sleutels, contract-download) de API kunnen bereiken — alleen op aparte opdracht van de gebruiker.
- [x] Besluit gebruiker 2026-12-16: oude Cloud-opslag (accounts, ritten, voertuigen, koppelingen, ingebouwde /v1-API) wordt helemaal verwijderd.
- [x] Besluit gebruiker 2026-12-16: werkuren, bedrijfsleden en auto koppelen komen later in de API; pagina's gaan nu weg.
- [x] Webdashboard omgebouwd naar de RITORA REST API via een server-side proxy (tokens in httpOnly cookies).
- [x] API-contract vastgelegd in `docs/ritora-openapi.json` en de adapter, types en formulieren daarop gezet (2026-12-16).
- [x] Volledige flow gelopen tegen een lokale nabootsing van het contract: inloggen, overzicht, rittenfilter, ritdetails, classificeren, rapporten, instellingen, uitloggen.
- [x] Oude Cloud-tabellen gemarkeerd als niet meer in gebruik; de inhoud staat nog in de database.
- [ ] Oude Cloud-tabellen en -functies echt verwijderen — wacht op de instelling "Execute backward incompatible database migrations" in Settings → Agent permissions.

## Staat niet in het contract (pas bouwen als de gebruiker het contract uitbreidt)
- [ ] Werkuren.
- [ ] Bedrijfsleden en rollen.
- [ ] Auto koppelen.
- [ ] Klanten en projecten verwijderen.
- [ ] Versiecontrole op voertuigen, klanten en projecten.
- [ ] Totaal aantal ritten op `GET /trips`.
- [ ] Gemengde en niet-geclassificeerde kilometers in de rapporten.
- [ ] Huidige accountgegevens opvragen (`GET /auth/me`).
- [ ] Publieke statusroute (health) voor externe controles.

## In het contract, nog niet werkend
- [ ] Wachtwoord herstellen — wacht op een werkend afzenderdomein voor e-mail; de API geeft dat nu eerlijk terug.

## Later
- [ ] Dashboard onder mijn.manandcam.nl — publiceren en DNS pas op aparte opdracht.
- [ ] Exportmails — manandcam.nl kan bij Mijndomein geen NS-record aanmaken.
