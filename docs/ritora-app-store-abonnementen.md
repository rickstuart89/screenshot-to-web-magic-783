# RITORA — App Store-abonnementen

Stand 18 december 2026. Deel A is voor de eigenaar (App Store Connect), deel B is de opdracht voor de Xcode-AI. De RITORA-server is hiervoor klaar, met twee voorbehouden:

1. **De Bundle Identifier `nl.manandcam.ritora` staat op de server (18 december 2026).** Aankopen van een andere app worden geweigerd met HTTP 400. Op het publieke adres geldt dit pas na opnieuw publiceren; tot dan antwoordt dat adres 503.
2. Deze versie staat nog niet op het gepubliceerde adres. Na opnieuw publiceren zijn de adressen hieronder bereikbaar.

Er is nog geen echte App Store-aankoop mee getest; de server is getest met nagemaakte, op dezelfde manier ondertekende aankopen.

---

## Deel A — Instellingen in App Store Connect

### 1. Vooraf (eenmalig)
- **Zakelijk → Overeenkomsten**: de overeenkomst *Betaalde apps* ondertekenen en bank- en belastinggegevens invullen. Zonder dit kunnen producten niet worden getest of verkocht.
- De app bestaat in App Store Connect met de definitieve **Bundle Identifier**. Die is na de eerste upload niet meer te wijzigen.
- In Xcode bij het app-target de capability **In-App Purchase** aanzetten.

### 2. Abonnementsgroep
App → **Abonnementen** → nieuwe groep.

| Veld | Waarde |
| --- | --- |
| Referentienaam groep | `RITORA` |
| Weergavenaam groep (Nederlands) | `RITORA` |

Eén groep, zodat iemand nooit twee pakketten tegelijk heeft en kan wisselen tussen pakketten.

### 3. De vier abonnementen
De product-ID's moeten **letterlijk** zo worden ingevoerd; de server kent alleen deze vier. Een product-ID kan na aanmaken niet meer worden gewijzigd of hergebruikt.

| Niveau in de groep | Referentienaam | Product-ID | Duur | Prijs Nederland (incl. btw) |
| --- | --- | --- | --- | --- |
| 1 | Zakelijk jaar | `ritora.zakelijk.jaar` | 1 jaar | € 89,00 |
| 1 | Zakelijk maand | `ritora.zakelijk.maand` | 1 maand | € 8,95 |
| 2 | Persoonlijk jaar | `ritora.persoonlijk.jaar` | 1 jaar | € 49,00 |
| 2 | Persoonlijk maand | `ritora.persoonlijk.maand` | 1 maand | € 4,95 |

- **Niveaus**: Zakelijk staat boven Persoonlijk. Van Persoonlijk naar Zakelijk is dan een upgrade (gaat direct in), andersom een downgrade (gaat in bij de volgende verlenging). Maand en jaar van hetzelfde pakket staan op hetzelfde niveau.
- **Prijs**: kies Nederland als basisland en laat Apple de andere landen omrekenen. Staat een van deze bedragen niet in Apple's prijslijst, kies dan het dichtstbijzijnde bedrag en meld dat aan Lovable, zodat de prijzen op de website gelijk blijven.
- **Beschikbaarheid**: minimaal Nederland; andere landen naar keuze.
- **Introductieaanbieding / gratis proefperiode**: geen (er is geen proefperiode afgesproken).
- **Delen met gezin**: uit. De server telt gedeelde aankopen niet mee.

Lokalisatie per abonnement (Nederlands):

| Product-ID | Weergavenaam | Beschrijving |
| --- | --- | --- |
| `ritora.persoonlijk.maand` | Persoonlijk – maand | Eén voertuig, onbeperkt ritten, zakelijk en privé gescheiden. |
| `ritora.persoonlijk.jaar` | Persoonlijk – jaar | Eén voertuig, onbeperkt ritten, zakelijk en privé gescheiden. |
| `ritora.zakelijk.maand` | Zakelijk – maand | Meerdere voertuigen, klanten, projecten en koppelingen. |
| `ritora.zakelijk.jaar` | Zakelijk – jaar | Meerdere voertuigen, klanten, projecten en koppelingen. |

Per abonnement vraagt Apple ook een **schermafbeelding voor beoordeling** (het aankoopscherm in de app) en een korte **opmerking voor de beoordelaar**.

### 4. Respijtperiode bij mislukte betaling
Abonnementen → **Respijtperiode voor facturering** → aanzetten.

| Veld | Waarde |
| --- | --- |
| Duur | 16 dagen |
| Geldt voor | Alle verlengingen |
| Omgeving | Productie en Sandbox |

De server houdt de toegang tijdens deze periode open.

### 5. Servermeldingen van Apple
App → **App-informatie** → *App Store-servermeldingen*.

| Veld | Waarde |
| --- | --- |
| Productie-URL | `https://screenshot-to-web-magic-783.lovable.app/api/public/v1/app-store/notifications` |
| Sandbox-URL | dezelfde URL |
| Versie | **Versie 2** |

Via deze meldingen hoort RITORA van verlengingen, opzeggingen, mislukte betalingen en terugbetalingen. Verhuist RITORA later naar een eigen domein, pas dan deze twee URL's aan; het huidige adres blijft werken.

Er is **geen** sleutel voor de App Store Server API en **geen** gedeeld geheim (shared secret) nodig: de server controleert Apple's handtekening zelf.

### 6. Testen
- **Gebruikers en toegang → Sandbox → Testaccounts**: maak een testaccount aan voor aankopen zonder echte betaling.
- Testaankopen (Sandbox en TestFlight) geven op RITORA gewoon toegang; bij Instellingen → Abonnement staat er dan bij dat het een testaankoop is.

### 7. Wat Apple op het aankoopscherm eist
Naam en duur van het abonnement, de prijs per periode, en werkende links naar **gebruiksvoorwaarden** en **privacybeleid**; dezelfde links horen in App Store Connect (privacybeleid-URL en licentieovereenkomst). **De RITORA-website heeft die twee pagina's nog niet**; ze zijn nodig vóór indiening.

---

## Deel B — Briefing voor de Xcode-AI

### Opdracht
Bouw in de bestaande RITORA iPhone-app de aankoop van abonnementen met **StoreKit 2**. Werk in de bestaande architectuur; laat login, voertuigen en de iPhone-koppeling ongemoeid. De RITORA-server is de waarheid over wat een account mag: de app koopt bij Apple, levert het ondertekende bewijs in bij RITORA en leest daarna de status van RITORA. Gebruik geen eigen betaalroute, geen externe kooplink en geen licentiesleutels.

### Server
- Base-URL: `https://screenshot-to-web-magic-783.lovable.app/api/public/v1` (dezelfde als nu).
- Contract: `https://screenshot-to-web-magic-783.lovable.app/api/public/ritora-openapi.json`, versie 1.3.0, tag `subscription`.
- Beide app-routes vragen `Authorization: Bearer <access_token>` van het ingelogde account, met de bestaande tokenverversing bij 401.
- Een 404 op deze routes betekent dat de nieuwe API-versie nog niet is gepubliceerd; een 503 dat de Bundle Identifier nog niet op de server staat. Toon in beide gevallen "Abonnementen zijn nog niet beschikbaar", niet "geen abonnement".

### Producten
```
ritora.persoonlijk.maand   Persoonlijk, per maand
ritora.persoonlijk.jaar    Persoonlijk, per jaar
ritora.zakelijk.maand      Zakelijk, per maand
ritora.zakelijk.jaar       Zakelijk, per jaar
```
Eén abonnementsgroep `RITORA`; Zakelijk staat boven Persoonlijk. Haal namen en prijzen op met `Product.products(for:)` en toon `displayPrice`; zet geen bedragen vast in de app.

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
- Alle velden zijn altijd aanwezig. Zonder aankoop: `active:false`, `status:"none"` en de overige velden `null`, behalve `app_account_token`.
- `active` beslist over toegang. `plan` is `personal` of `business` en blijft gevuld bij een verlopen abonnement; gebruik het alleen samen met `active`.
- `status`: `none`, `active`, `grace_period` (betaling mislukt, toegang loopt door tot `expires_at`), `expired`, `revoked` (terugbetaald of ingetrokken).
- `will_renew` kan `null` zijn zolang Apple het nog niet heeft gemeld.
- `environment`: `Production` of `Sandbox`.
- `app_account_token` is het account-id als UUID. **Haal dit op vóór een aankoop.**

### 2. Kopen
```swift
let token = UUID(uuidString: subscription.appAccountToken)!
let result = try await product.purchase(options: [.appAccountToken(token)])
```
- Geef `appAccountToken` altijd mee. Zo hoort de aankoop bij het ingelogde RITORA-account, ook als de app daarna crasht en Apple de server eerder bereikt dan de app.
- Verwerk alleen `.success(.verified(transaction))`. Bij `.unverified` niets insturen; bij `.pending` (bijvoorbeeld Vraag om te kopen) melden dat de aankoop nog wacht; bij `.userCancelled` niets tonen.
- Koop alleen wanneer de gebruiker is ingelogd.

### 3. POST `/subscription/app-store`
Body:
```json
{
  "signed_transaction": "<jwsRepresentation van de VerificationResult>",
  "signed_renewal_info": "<optioneel: jwsRepresentation van renewalInfo>"
}
```
- `signed_transaction` is `verificationResult.jwsRepresentation` — de JWS van Apple, niet de JSON van de transactie en niet de oude receipt.
- `signed_renewal_info` is optioneel en komt uit `Product.SubscriptionInfo.Status.renewalInfo.jwsRepresentation`.
- 200: dezelfde body als GET `/subscription`, met de status die nu geldt.
- Insturen is herhaalbaar: dezelfde transactie nogmaals sturen geeft opnieuw 200.

Roep `transaction.finish()` aan **na** een 200. Ook na een 400 of 409 afronden (opnieuw sturen verandert het antwoord niet) en de melding tonen. Bij een netwerkfout, 401 na mislukte verversing, 5xx of 503: **niet** afronden; StoreKit biedt de transactie later opnieuw aan.

| Status | Betekenis | In de app |
| --- | --- | --- |
| 200 | Verwerkt | Status uit het antwoord tonen |
| 400 | Niet door de App Store ondertekend, andere app, onbekend product, lokale Xcode-aankoop of gedeeld via gezin | `detail` tonen, geen toegang |
| 401 | Sessie verlopen | Verversen, één keer opnieuw, anders inloggen |
| 409 | De aankoop hoort bij een ander RITORA-account | Uitleggen: log in met het account waarmee is gekocht |
| 422 | Ongeldige invoer (`detail` is een lijst) | Programmeerfout; loggen zonder de JWS |
| 503 | Server nog niet ingesteld | "Abonnementen zijn nog niet beschikbaar"; niet afronden |

Fouten hebben de vorm `{"detail":"…"}`; bij 422 is `detail` een lijst met `loc`, `msg`, `type`.

### 4. Bijhouden
- Start bij het opstarten één langlopende taak op `Transaction.updates` en stuur elke geverifieerde transactie in (verlengingen, aankopen op een ander toestel, afgeronde wachtende aankopen).
- Stuur na het opstarten en na het inloggen alle `Transaction.currentEntitlements` in, en lees daarna GET `/subscription`.
- Lees GET `/subscription` ook wanneer de app naar de voorgrond komt. Verlengen, opzeggen, mislukte betalingen en terugbetalingen bereiken de server rechtstreeks van Apple; de app hoeft die niet zelf te melden.
- Offline: toon de laatst bekende serverstatus met het tijdstip; ontgrendel niets op grond van alleen lokale StoreKit-gegevens wanneer de server eerder "niet actief" zei.

### 5. Aankopen herstellen
Knop **Aankopen herstellen** op het aankoopscherm en bij de instellingen: `try await AppStore.sync()`, daarna alle `Transaction.currentEntitlements` insturen en GET `/subscription` lezen. Komt er 409 terug, dan is het abonnement al aan een ander RITORA-account gekoppeld; zeg dat duidelijk.

### 6. Beheren en opzeggen
Knop **Abonnement beheren**: `AppStore.showManageSubscriptions(in:)`. De app zegt zelf niets op en biedt geen terugbetaling aan. Toon bij `will_renew:false` "Opgezegd, toegang tot <datum>" en bij `grace_period` een oproep om de betaalgegevens te controleren.

### 7. Account en Apple ID
- Een abonnement hoort bij één RITORA-account. Logt iemand met dezelfde Apple ID in op een ander RITORA-account, dan geeft insturen 409; bied dan geen tweede aankoop aan zonder uitleg.
- Uitloggen verandert het abonnement niet.
- **Account verwijderen stopt het abonnement bij Apple niet.** Toon vóór het verwijderen een waarschuwing met een knop naar Abonnement beheren wanneer `active` waar is.

### 8. Aankoopscherm (eisen van Apple)
Per product: naam, duur, prijs per periode (`displayPrice`), dat het automatisch verlengt tot opzegging, en links naar gebruiksvoorwaarden en privacybeleid. Verder Aankopen herstellen. Geen verwijzing naar kopen buiten de app. De pakketinhoud:
- Persoonlijk: één voertuig, onbeperkt ritten, zakelijk en privé gescheiden, maand- en jaaroverzichten, website en iPhone-app.
- Zakelijk: alles van Persoonlijk plus meerdere voertuigen, klanten en projecten, wijzigingsgeschiedenis en alleen-lezen sleutels voor externe systemen.

De server dwingt deze grenzen nog niet af. Verberg of blokkeer in de app dus nog geen bestaande functies op grond van het pakket zonder overleg met de eigenaar.

### 9. Testen
- Een **StoreKit-configuratiebestand in Xcode** is bruikbaar voor het scherm, maar die aankopen zijn lokaal ondertekend: de server weigert ze met 400. Dat is bedoeld.
- De serverkoppeling test je met een **Sandbox-testaccount** op een echt toestel of via **TestFlight**. De server accepteert `Sandbox` en `Production`.
- In Sandbox verlengt een maandabonnement elke paar minuten en stopt het na een aantal verlengingen; handig om verlopen te zien.

### Acceptatietests
- Zonder sessie is kopen niet mogelijk.
- GET `/subscription` vóór een aankoop: `active:false`, `status:"none"`, `app_account_token` gevuld.
- Sandbox-aankoop Persoonlijk maand → POST 200 → GET toont `active:true`, `plan:"personal"`, `period:"monthly"`, `environment:"Sandbox"`; de website toont hetzelfde bij Instellingen → Abonnement.
- App afsluiten direct na de aankoop, vóór het insturen: na opnieuw starten wordt de transactie alsnog ingestuurd en afgerond.
- Upgrade naar Zakelijk: GET toont `plan:"business"`.
- Opzeggen in Sandbox: `will_renew:false`, `active` blijft waar tot `expires_at`, daarna `expired`.
- Aankopen herstellen na opnieuw installeren: toegang terug zonder nieuwe aankoop.
- Zelfde Apple ID, ander RITORA-account: 409 en een begrijpelijke melding, geen toegang.
- Lokale Xcode-aankoop: 400, geen toegang.
- Netwerk uit tijdens het insturen: transactie blijft openstaan en wordt later verwerkt.
- Geen JWS, tokens of wachtwoorden in logs of analytics.

### Terugrapportage
Meld welke schermen zijn toegevoegd, de gebruikte Bundle Identifier, en per acceptatietest de uitkomst met de exacte HTTP-status. Wijzig het contract niet stilzwijgend; meld een ontbrekend veld of endpoint eerst.
