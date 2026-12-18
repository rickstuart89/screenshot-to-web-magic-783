# Briefing voor de Xcode-AI — RITORA verhuist naar ritora.online

Datum: 2026-12-18. Contract: `docs/ritora-openapi.json` versie **1.5.0** (ongewijzigd; alleen het adres van de server is anders).

## Wat is er veranderd
RITORA heeft een eigen domein. Website en API staan op hetzelfde adres.

| | Oud | Nieuw |
|---|---|---|
| Website | `https://screenshot-to-web-magic-783.lovable.app` | `https://ritora.online` |
| API-basisadres | `https://screenshot-to-web-magic-783.lovable.app/api/public/v1` | `https://ritora.online/api/public/v1` |
| Contract | `…lovable.app/api/public/ritora-openapi.json` | `https://ritora.online/api/public/ritora-openapi.json` |
| App Store-meldingen | `…lovable.app/api/public/v1/app-store/notifications` | `https://ritora.online/api/public/v1/app-store/notifications` |

Niet veranderd: alle paden, velden, statuscodes, accounts, wachtwoorden, tokens, product-ID's en de Bundle Identifier (`nl.manandcam.ritora`). Het is dezelfde server en dezelfde opslag; alleen de hostnaam is anders.

## Waarom de app moet worden aangepast
`ritora.online` is het hoofdadres. Zodra het domein actief is, verwijzen het oude adres en `www.ritora.online` door naar `https://ritora.online`. Reken er **niet** op dat de app die doorverwijzing goed volgt:

- `URLSession` maakt van een `POST`, `PUT` of `DELETE` bij een 301/302 een `GET` zonder body: de rit wordt dan niet opgeslagen terwijl het antwoord er goed uit kan zien.
- `URLSession` stuurt de `Authorization`-header niet mee naar een andere host: het verzoek eindigt in 401.

Gebruik dus rechtstreeks `https://ritora.online`, zonder `www`.

## Opdracht
1. Zet het productie-basisadres op `https://ritora.online/api/public/v1`. Houd het op één plek (configuratie of build setting), niet verspreid door de code.
2. Zoek in het hele project naar `screenshot-to-web-magic-783.lovable.app` en `lovable.app` en vervang elk voorkomen: netwerkcode, tests, previews, `Info.plist`, `.xcconfig`, StoreKit-configuratie, links naar de website in de app.
3. Volg geen doorverwijzingen voor API-verzoeken. Implementeer `urlSession(_:task:willPerformHTTPRedirection:newRequest:completionHandler:)` en geef `nil` terug; behandel een 3xx als fout met een duidelijke logregel (host en statuscode, nooit tokens). Zo kan een verkeerd adres nooit meer stil een `POST` in een `GET` veranderen.
4. Laat de gebruiker ingelogd. Access- en refresh-token in de Keychain blijven geldig, want ze horen bij het account en niet bij de hostnaam. Forceer geen uitloggen en wis geen lokale ritten of wachtrij.
5. Laat de wachtrij met nog niet verstuurde ritten, locatiebezoeken en verwijderingen intact en verstuur die naar het nieuwe adres. Sla in de wachtrij alleen paden op, geen volledige URL's; staat er wel een volledige URL in, herschrijf dan de host bij het versturen.
6. Bewaar cursors (zoals `deleted_after` voor `GET /trips/deletions`) ongewijzigd; ze blijven kloppen.
7. Controleer of de app ergens op de hostnaam vertrouwt: App Transport Security-uitzonderingen, certificate pinning, een lijst met toegestane hosts, Associated Domains. Vervang de oude host door `ritora.online`. Er is geen ATS-uitzondering nodig: het nieuwe adres is gewoon HTTPS.
8. Links in de app naar de website (inloggen op de website, voorwaarden, privacy, hulp) wijzen naar `https://ritora.online`.

## Buiten Xcode (door de eigenaar in App Store Connect)
- **App Store Server Notifications V2**, productie én sandbox: zet de URL op `https://ritora.online/api/public/v1/app-store/notifications`. Reken er niet op dat Apple een doorverwijzing volgt (niet getest); met het oude adres kunnen verlengingen en opzeggingen wegblijven.
- Marketing-URL, ondersteunings-URL en privacybeleid-URL: gebruik `https://ritora.online/…` zodra die pagina's bestaan.

## Volgorde
Het domein wordt op dit moment nog ingesteld. Lever de aangepaste app pas uit als de eerste controle hieronder slaagt. Tot dat moment werkt het oude adres nog zoals voorheen.

## Acceptatiecontroles
| # | Controle | Verwacht |
|---|---|---|
| 1 | `GET https://ritora.online/api/public/v1/vehicles` zonder token | 401 met JSON, geen 3xx |
| 2 | `GET https://ritora.online/api/public/ritora-openapi.json` | 200, `info.version` = 1.5.0, `servers[0].url` = `https://ritora.online` |
| 3 | App bijwerken terwijl de gebruiker is ingelogd | blijft ingelogd, geen nieuw wachtwoord nodig |
| 4 | Rit die vóór de update in de wachtrij stond | komt na de update op de website te staan |
| 5 | Nieuwe rit, wijziging, classificatie en verwijdering | 201 / 200 / 200 / 204 van host `ritora.online` |
| 6 | Zoeken in het project naar `lovable.app` | geen treffers |
| 7 | Basisadres tijdelijk op `https://www.ritora.online/...` zetten | de app meldt een fout en stuurt niets stil door |
| 8 | Sandbox-aankoop of testmelding vanuit App Store Connect | melding komt aan op het nieuwe adres (200) |
