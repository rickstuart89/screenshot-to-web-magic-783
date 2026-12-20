# Xcode-briefing — MilesToBooks: nieuwe naam en nieuw domein

Datum: 20 december 2026. Dit document vervangt de eerdere domeinbriefing.

## Opdracht

Pas de **bestaande** iPhone-app aan naar **MilesToBooks**, met de pay-off **Drive. Track. Connect.** Gebruik overal dezelfde Engelse schermteksten als op de website. Bouw geen nieuwe app, API of accountsysteem.

Lovable beheert de bestaande API en de centrale gegevens in Lovable Cloud. De iPhone-app gebruikt die API. Het gedeelde OpenAPI-contract is leidend, niet een afzonderlijke implementatie in Xcode.

## Adressen

| Onderdeel | Nieuw adres |
|---|---|
| Website | `https://milestobooks.com` |
| Productie-API base URL | `https://milestobooks.com/api/public/v1` |
| OpenAPI-contract | `https://milestobooks.com/api/public/ritora-openapi.json` |
| Privacy policy | `https://milestobooks.com/privacy` |
| Terms of use | `https://milestobooks.com/terms` |
| App Store Server Notifications V2 | `https://milestobooks.com/api/public/v1/app-store/notifications` |

Het oude domein was `ritora.online`. Gebruik het nieuwe domein rechtstreeks, zonder `www`. Vertrouw niet op doorsturen vanaf het oude domein. De contractbestandsnaam blijft bewust `ritora-openapi.json`.

## Wat Lovable heeft aangepast

- OpenAPI `servers[0].url`: `https://milestobooks.com`.
- Contracttitel en menselijke foutteksten: MilesToBooks.
- Domeinverwijzingen en zichtbare merknaam in de projectdocumentatie.
- De website en accountmails waren al voorzien van MilesToBooks; afzender is voorbereid als `MilesToBooks <noreply@milestobooks.com>`. Echte ontvangst/verificatie is niet door deze wijziging bevestigd.

**Geen nieuwe contractversie:** `info.version` blijft **1.7.0**, OpenAPI blijft **3.1.0**. Alle routes, velden, validatie, statuscodes en beveiligingsregels blijven gelijk. De gewijzigde menselijke fouttekst is geen stabiele foutcode: laat de app op statuscodes en bestaande gestructureerde codes reageren, niet op het woord RITORA.

## Wat Xcode moet aanpassen

1. Wijzig de zichtbare appnaam en eigen schermteksten van RITORA naar **MilesToBooks**. Gebruik de pay-off waar passend, zonder bestaande schermen of functies te vervangen.
2. Stel de productie-base-URL op één centrale plaats in op `https://milestobooks.com/api/public/v1`. Voeg bijvoorbeeld `/vehicles` daar rechtstreeks achter; voeg niet opnieuw `/api/v1` toe.
3. Zoek naar `ritora.online` en eerdere Lovable-hostnamen in netwerkconfiguratie, tests, website-links en opgeslagen volledige URLs in de synchronisatiewachtrij. Werk alleen relevante domeinverwijzingen bij.
4. Controleer domeinafhankelijke instellingen zoals toegestane hosts, certificate pinning en Associated Domains, als de bestaande app die gebruikt. Versoepel de beveiliging niet om de overgang te laten werken.
5. Behoud accounts, lokale ritten, voertuig-IDs, installatie-ID, synchronisatiecursor en alle nog niet verzonden opdrachten. Wis geen gegevens en dwing niet alleen vanwege de naamswijziging een nieuwe login af.
6. Behoud bestaande tokens en Keychain-toegang. Als een Keychain-sleutel of lokale opslagnaam RITORA bevat, hernoem die niet blind: behoud hem of voer een geteste migratie uit.
7. Stuur bestaande offline opdrachten naar de nieuwe host met dezelfde methode, body, ID en verwachte versie. Verander de rittenregistratie en synchronisatieregels niet voor deze merkovergang.
8. Behandel redirects op API-verzoeken als een adresprobleem; voorkom dat een doorgestuurd schrijfverzoek stilzwijgend als succesvol wordt gezien. Log geen tokens, wachtwoorden of persoonsgegevens.

## Technische namen die NIET veranderen

- Bundle Identifier: **`nl.manandcam.ritora`**. Deze wordt door de server gebruikt bij verificatie van Apple-aankopen; wijzig hem niet voor een zichtbare naamswijziging.
- Bestaande product-IDs:
  - `ritora.persoonlijk.maand`
  - `ritora.persoonlijk.jaar`
  - `ritora.zakelijk.maand`
  - `ritora.zakelijk.jaar`
- Routes `/api/public/v1` en alias `/api/v1`.
- Contractvelden, record-IDs, foutcodes, tokens en `appAccountToken`.
- `ritora_*` tabellen, `rit_` integratiesleutels en technische bestandsnamen.

Maak geen vervangende Apple-producten of nieuwe app-identiteit voor deze overgang. Toegang blijft door de server bepaald; de naamswijziging mag geen proefperiode opnieuw starten.

## Door de eigenaar in App Store Connect

- Pas de zichtbare App Store-naam en beschrijving aan naar MilesToBooks; behoud bestaande app- en aankoopidentificaties.
- Werk bestaande marketing- en privacy-links bij naar het nieuwe domein. Gebruik alleen een support-URL die werkelijk bestaat; maak geen `/support`-adres op basis van een aanname.
- Zet zowel productie- als sandbox-notificaties op het nieuwe notificatieadres uit de tabel. Controleer vervolgens met een Apple-testmelding; de daadwerkelijke ontvangst is hier niet getest.
- Contactadres blijft **info@stu-art.nl**. `noreply@milestobooks.com` is de afzender voor appmails, niet een nieuwe ontvangende helpdesk.

## Volgorde en controles

Publiceer eerst de bijgewerkte website/API-metadata. Deze Lovable-wijziging publiceert niets en wijzigt geen DNS of App Store Connect-instellingen.

| Controle | Verwacht |
|---|---|
| OpenAPI downloaden op het nieuwe domein | 200, `servers[0].url` = `https://milestobooks.com`, `info.version` = `1.7.0` |
| `GET /vehicles` zonder token | 401, JSON, geen redirect |
| Update over bestaande ingelogde installatie | lokale gegevens blijven, sessie behoudt bestaande refresh-mogelijkheid |
| Rit die al offline in de wachtrij stond | eenmaal verwerkt en zichtbaar op de website |
| Voertuigen en iPhone-koppeling ophalen | dezelfde IDs en bestaande koppeling |
| Rit maken, wijzigen, classificeren en verwijderen | bestaande antwoorden en conflict-/verwijderregels blijven gelden |
| Kilometer- en mijlinstelling | bestaande instelling behouden; API-waarden blijven kilometers |
| Sandbox-aankoop/herstel en Apple-testmelding | bestaande producten en accountkoppeling blijven functioneren |
| Zoekactie naar oude merknaam | geen oude zichtbare merknaam; technische IDs mogen blijven |

Rapporteer terug: ingestelde base URL, zichtbare naam, behouden Bundle Identifier/product-IDs, simulator- en echte-iPhone-tests, en eventuele foutstatussen zonder geheimen. Meld ontbrekende contractvelden eerst; wijzig het contract niet zelfstandig.

**Nog niet door Lovable gecontroleerd:** de Xcode-broncode, een bestaande iPhone-installatie na de update en Apple-notificaties/aankopen op het nieuwe domein. Historische featurebriefings blijven hun oorspronkelijke testdatum en versie houden; voor het huidige domein en de huidige contractversie is dit document leidend.
