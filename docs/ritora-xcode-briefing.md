# Briefing voor de Xcode-AI — RITORA iPhone-koppeling

## Opdracht
Voeg aan de bestaande RITORA iPhone-app een scherm toe om dit toestel via een code aan het bestaande RITORA-account te koppelen. Werk in de bestaande iOS-architectuur; vervang geen werkende login, ritregistratie of synchronisatie. De website en iPhone communiceren via dezelfde RITORA REST API, niet rechtstreeks met elkaar of tussen AI-assistenten.

De website maakt de code aan bij **Instellingen → iPhone-koppeling → Koppelcode aanmaken**. De gebruiker voert hem in de iPhone-app in. Alleen na succesvolle bevestiging toont de website het toestel als gekoppeld. Eén gekoppelde iPhone per account. Koppelen is een bevestiging, geen Bluetooth-verbinding, live online-indicator of nieuwe loginmethode. De code geeft geen toegang tot een ander account.

## Server en contract
- Gebruik als productie-base-URL: `https://screenshot-to-web-magic-783.lovable.app/api/public/v1`.
- Deze nieuwe endpoints zijn in de Lovable-preview getest. **De eigenaar moet eerst opnieuw publiceren voordat de iPhone deze versie op het publieke adres kan gebruiken.** Geef een 404 op de nieuwe endpoints niet weer als “niet gekoppeld”, maar als een niet-beschikbare API-versie.
- Gebruik niet `api.manandcam.nl`: dat is niet als host voor deze API ingesteld.
- Voeg de paden hieronder toe aan de base-URL zonder nogmaals `/api/v1` of `/api/public/v1` toe te voegen.
- Het volledige OpenAPI-contract is `docs/ritora-openapi.json`, versie 1.1.0. Dat document gebruikt `/api/v1`-paden; `/api/public/v1` is dezelfde API en het aanbevolen pad voor de iPhone-app.
- Alle vier acties vereisen `Authorization: Bearer <access_token>` van het bestaande ingelogde RITORA-account. POST met JSON gebruikt `Content-Type: application/json`.
- Laat de gebruiker eerst met hetzelfde e-mailadres/account als op de website inloggen. Behoud de bestaande `/auth/login` en `/auth/refresh`-flow. Sla tokens veilig op in de iOS Keychain; nooit in logs, analytics of UserDefaults.
- Gebruik alleen deze REST API, niet rechtstreeks de Cloud-opslag. Er zijn geen nieuwe private sleutels nodig.

## API-afspraken

### 1. GET `/devices/iphone`
200, nog niet gekoppeld:
```json
{"linked":false,"device_id":null,"device_name":null,"paired_at":null}
```
200, gekoppeld (voorbeeldwaarden):
```json
{"linked":true,"device_id":"installation-id-voorbeeld","device_name":"Mijn iPhone","paired_at":"2026-12-17T09:00:00Z"}
```
De velden zijn altijd aanwezig; drie zijn nullable. Datums zijn ISO 8601 en kunnen fractionele seconden bevatten. Toon de tijd in lokale notatie. `linked` zegt niets over een live internetverbinding of laatste activiteit. Wanneer de accountkoppeling een ander `device_id` heeft dan dit toestel, toon “Ander toestel gekoppeld”, niet “Dit toestel gekoppeld”.

### 2. POST `/devices/iphone/confirm`
Dit is de actie vanuit de iPhone-app. Voorbeeldbody (geen echte code):
```json
{"code":"ABCD-1234-EF56","device_id":"installation-id-voorbeeld","device_name":"Mijn iPhone"}
```
- Code: 12 hextekens (0–9 en A–F). Kleine letters, spaties en koppeltekens worden door de server genormaliseerd. Gebruik een gewoon tekstveld, geen numeriek toetsenbord: de code bevat ook letters.
- `device_id`: stabiele identificatie van deze app-installatie, 1–100 tekens. Hergebruik een bestaande geschikte installatie-id; anders maak een willekeurige UUID eenmaal en bewaar die veilig. Genereer geen nieuwe id bij elke request. Gebruik geen IMEI, hardware-serienummer of advertising-id.
- `device_name`: 1–100 tekens na trimmen. Laat de gebruiker een vriendelijke toestelnaam opgeven, met “Mijn iPhone” als standaard; geen afhankelijkheid van toegang tot de persoonlijke systeemnaam.
- 200: dezelfde `IphoneLink`-body als bij GET, met `linked: true`.
- De code is tien minuten geldig, werkt uitsluitend binnen hetzelfde ingelogde account en is eenmalig. Bevestiging en verbruik gebeuren atomair.
- Een nieuwe bevestiging vervangt de eerdere iPhone van dat account. Toon vóór verzenden een bevestiging wanneer GET al een ander toestel teruggeeft.
- Bij netwerktime-out na bevestigen kan de server al succesvol gekoppeld hebben. Haal dan GET op en controleer `device_id` voordat je opnieuw POST doet. Een herhaalde bevestiging met dezelfde code geeft 400.

### 3. DELETE `/devices/iphone`
Geen requestbody. 204 zonder antwoordbody. Verwijdert de accountkoppeling én een eventueel openstaande code. Dit mag ook wanneer er geen koppeling bestaat. Laat eerst bewust bevestigen met “iPhone ontkoppelen”; het account en de ritten blijven bestaan. De actie is accountbreed, ook wanneer een ander toestel gekoppeld is.

### 4. POST `/devices/iphone/pairing`
De website gebruikt dit om een code te maken, zonder requestbody. De iPhone hoeft dit **niet** zelf aan te roepen voor het invoerscherm.
201:
```json
{"code":"ABCD1234EF56","expires_at":"2026-12-17T09:10:00Z"}
```
Een nieuwe code maakt de vorige ongeldig maar verwijdert een bestaande iPhone-koppeling niet. Toon nooit “gekoppeld” uitsluitend omdat een code bestaat. De website bewaart de zichtbare code alleen tijdelijk en heeft een knop “Status vernieuwen” na bevestigen op de telefoon.

## Fouten en offline gedrag
- 400 bij bevestiging: `{"detail":"..."}`. Code ongeldig, verlopen, al gebruikt of niet van het ingelogde account. Laat de gebruiker dezelfde accountlogin controleren en een nieuwe code op de website maken. Toon geen succes.
- 401: gebruik de bestaande tokenverversing één keer en probeer opnieuw. Mislukt dat, vraag opnieuw in te loggen. Een koppelcode kan nooit login vervangen.
- 422: ongeldige invoer; `detail` is een lijst met `loc`, `msg` en `type`. Toon begrijpelijke veldmeldingen.
- 404: nieuwe API-versie mogelijk nog niet gepubliceerd; toon een duidelijke beschikbaarheidsmelding.
- 5xx of netwerkfout: toon “Koppeling kon niet worden gecontroleerd” met opnieuw proberen. Verander onbekende status niet in gekoppeld of niet gekoppeld.
- Zet niet automatisch “niet gekoppeld” na app-uitloggen: uitloggen beëindigt de sessie, maar de bevestigde accountkoppeling blijft totdat de gebruiker ontkoppelt of het account verwijdert.
- Een koppeling activeert geen GPS-tracking, achtergrondtaken, Bluetooth of toestemming voor ritten. Bestaande rittenregels blijven ongewijzigd.

## iPhone-scherm
Voeg bij de bestaande instellingen een sectie **Website koppelen** toe:
1. Bestaande accountgegevens en een status die van GET komt.
2. Uitleg: open de RITORA-website, ga naar Instellingen en maak een koppelcode aan.
3. Tekstveld “Koppelcode”, toestelnaam en knop “Koppelen”. Voorkom dubbele submits en toon voortgang.
4. Alleen na 200 of een gecontroleerde GET na time-out: “Dit toestel gekoppeld”. Toon naam en koppeldatum.
5. “Status vernieuwen” en “iPhone ontkoppelen” met bevestiging.

## Acceptatietests in Xcode
- Zonder sessie is koppelen niet mogelijk; dezelfde bestaande accountlogin wordt gebruikt.
- Alleen code aanmaken op de website laat de status niet gekoppeld.
- Geldige code op hetzelfde account geeft 200; website toont na vernieuwen de opgegeven naam en datum.
- Ander account, ongeldige, verlopen en reeds gebruikte code: geen koppeling en begrijpelijke melding.
- Nieuwe code maakt oude ongeldig; bestaande koppeling blijft tot de nieuwe code is bevestigd.
- Twee gelijktijdige bevestigingen met één code: maximaal één succes.
- Herstart iPhone-app en herlaad website: status blijft uit GET komen.
- Time-out na POST: verifieer GET voordat opnieuw bevestigen; voorkom vals falen na succesvol verbruik.
- Ontkoppelen geeft 204 zonder JSON-parsingfout; GET geeft daarna `linked:false`.
- Account verwijderen verwijdert ook de iPhone-koppeling; geen testaccounts of tokens achterlaten.
- Controleer fout-/offline-status, VoiceOver-labels en toetsenbord met letters.

## Terugrapportage aan de eigenaar / Lovable
Rapporteer welke bestaande iOS-schermen zijn aangepast, welke productie-base-URL is ingesteld en welke acceptatietests op simulator en echt toestel zijn uitgevoerd. Vermeld de exacte HTTP-status bij fouten, zonder tokens, wachtwoorden of actuele koppelcodes. Wijzig het API-contract niet stilzwijgend; meld een ontbrekend endpoint of veld eerst.

De iOS-broncode is niet in dit Lovable-project aanwezig. Deze briefing is de opdracht voor Xcode; een echte iPhone-test is pas afgerond wanneer die app is aangepast en deze API-versie is gepubliceerd.
