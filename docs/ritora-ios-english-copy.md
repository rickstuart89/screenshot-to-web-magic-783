# Xcode-briefing — Engelse teksten voor de MilesToBooks iPhone-app

> 20 December 2026: brand and domain references updated to MilesToBooks / milestobooks.com only. Original feature test dates and versions remain historical; those tests were not repeated on the new host. For the current domain migration and contract version 1.7.0, see `ritora-ios-domein.md`.

Datum: 18 december 2026. Referentie: de huidige Engelse webomgeving van MilesToBooks.

## Opdracht voor de Xcode-AI

Vertaal de bestaande iPhone-app naar natuurlijk Engels en gebruik voor gedeelde functies exact dezelfde termen als de webomgeving. Dit is een tekstuele aanpassing aan de bestaande app, geen opdracht om nieuwe schermen of functies te bouwen. Behoud de bestaande iOS-architectuur, registratie, synchronisatie en API-afspraken.

De iOS-broncode staat niet in dit Lovable-project. Inventariseer daarom eerst alle bestaande iPhone-schermen en teksten. De onderstaande webteksten zijn gecontroleerd in de broncode; iPhone-specifieke voorstellen zijn afzonderlijk gemarkeerd en zijn geen bevestiging dat zulke functies al bestaan.

## Taal en stijl

- De interface is Engels, zonder taalwisselaar. Ook op een toestel met Nederlands als systeemtaal zijn de eigen appteksten Engels.
- Gebruik dezelfde Britse spelling als de website: **Kilometres**, **Petrol**, **Cancelled**. Miles blijft beschikbaar voor Amerikaanse gebruikers; vertaal kilometre niet automatisch naar mile.
- Gebruik korte, natuurlijke zinnen en sentence case: **Trip details**, niet **Trip Details**.
- Voor de registratie en de schermen heet een rit **Trip**, niet Ride, Drive of Journey. Journey mag in marketingtekst, niet als alternatieve schermnaam.
- Gebruik **Business**, **Private**, **Mixed**, **Unclassified**. Vervang Private niet door Personal; **Personal** is de naam van een abonnement.
- **Time on location** is geen driving time of working hours.
- Vertaal alleen eigen interface- en systeemteksten. Namen, adressen, klantgegevens, notities en andere door gebruikers ingevoerde inhoud blijven ongewijzigd.
- Geen claims over belastinggoedkeuring, volledige synchronisatie of succesvolle betaling zonder bevestiging.
- Systeemdialogen van iOS vallen buiten de eigen appteksten en kunnen de systeemtaal volgen.

## Aanvullende productkeuze — 18 december 2026

**Time on location is uitsluitend voor werk.** Gebruik: **Work locations only. Private, mixed and unclassified trips are not included.** Verzamel en verstuur geen locatiebezoeken bij privé-, gemengde of ongeclassificeerde ritten. Verberg de sectie op die ritdetails; zie de bijgewerkte locatiebezoeken-briefing voor 403 en herclassificatie. Dit is geen claim dat de bestaande iPhone-app dit al uitvoert.

**Customers en Projects zijn uit de webschermen en formulieren verwijderd.** Neem die schermen en velden niet over in de iPhone-interface. Hun bestaande gegevens en API-afspraken blijven intact. De historische termen hieronder voor deze functies zijn alleen ter referentie, niet meer als schermopdracht.

## 1. Navigatie — exacte webtermen

| Nederlands begrip | Engelse schermnaam |
|---|---|
| Overzicht / dashboard | Dashboard |
| Ritten | Trips |
| Tijd op locatie | Time on location |
| Voertuigen | Vehicles |
| Rapporten | Reports |
| Instellingen | Settings |
| Werkomgeving | Workspace |
| Account en instellingen | Account & settings |

Gebruik alleen de schermnamen die een bestaande tegenhanger in de iPhone-app hebben. Voeg geen Customers- of Projects-scherm toe uitsluitend omdat het hier staat.

## 2. Aanmelden en account — exacte webteksten

| Onderdeel | Engelse tekst |
|---|---|
| Welkomstkop | Welcome back. |
| Registratiekop | Create your MilesToBooks account. |
| Registratie-uitleg | One account for the website and the iPhone app. |
| Naam | Name |
| Naamplaceholder | First and last name |
| E-mail | Email address |
| Wachtwoord | Password |
| Wachtwoorduitleg | The password must be at least 12 characters long. |
| Aanmelden | Sign in |
| Account aanmaken | Create account |
| Terug naar aanmelden | Back to sign in |
| Nog geen account | No account yet? |
| Bezig | One moment… |
| Account gemaakt | Account created. Sign in to continue. |
| Afmelden | Sign out |
| Account | Account |
| Gegevens exporteren | Export your data |
| Alles downloaden | Download everything |
| Exportknop | Export |
| Account verwijderen | Delete account |
| Definitief verwijderen | Delete account for good |

Beloof geen reset- of exportmail als verzenden niet beschikbaar is. Tekstvertaling verandert de bestaande wachtwoordregels niet.

## 3. Dashboard — exacte webtermen

**Good morning**, **Total distance**, **Business**, **Private**, **Still to classify**, **Recent trips**, **All trips**, **No trips yet**, **No vehicles yet**.

De website licht de business-regel toe met: “a trip only becomes business when you explicitly say so”. Vertaling mag een rit niet automatisch zakelijk maken. Laat een totaal dat alleen recente ritten betreft niet klinken als het totaal van alle ritten.

## 4. Ritten en ritformulier — exacte webteksten

| Onderdeel | Engelse tekst |
|---|---|
| Nieuwe rit | New trip |
| Ritdetails | Trip details |
| Rit bewerken | Edit trip |
| Voertuig | Vehicle |
| Voertuig kiezen | Choose a vehicle |
| Classificatie | Classification |
| Vertrek | Departure |
| Aankomst | Arrival |
| Vertrekadres | Starting point |
| Bestemming | Destination |
| Adresplaceholder | Address or place |
| GPS-afstand | GPS distance |
| Gecorrigeerde afstand | Corrected distance |
| Beginstand kilometerteller | Opening odometer |
| Eindstand kilometerteller | Closing odometer |
| Afstand die meetelt | Counts for the administration |
| Zakelijk doel | Business purpose |
| Zakelijke afstand | Business distance |
| Privéafstand | Private distance |
| Reden omrijden | Detour reason |
| Vastleggingsmethode | How it was recorded |
| Versie | Version |
| Klant | Customer |
| Geen klant | No customer |
| Project | Project |
| Geen project | No project |
| Geschiedenis | History |
| Geen geschiedenis | No history yet |
| Rit opslaan | Save trip |
| Wijzigingen opslaan | Save changes |
| Bezig met opslaan | Saving… |
| Zakelijk classificeren | Classify as business |
| Geen vertrekpunt | No starting point |

Afstands- en tellerinvoer krijgt de gekozen eenheid: bijvoorbeeld **GPS distance (km)** of **GPS distance (mi)**. GPS-afstand, correctie en tellerstanden blijven afzonderlijke waarden.

Exacte formuliermelding: **Choose a vehicle and enter the start time.**

### Classificatie: API-waarde versus zichtbare tekst

| API-waarde — ongewijzigd | Zichtbare tekst |
|---|---|
| `business` | Business |
| `private` | Private |
| `mixed` | Mixed |
| `pending` | Unclassified |

**Still to classify** is de samenvatting op Dashboard/Reports. **Unclassified** is de classificatie van de individuele rit.

### Filters en lege lijst

**From**, **To**, **All vehicles**, **All**, **Filter**, **Previous**, **Next**, **No trips found**.

Lege lijst: **Adjust the filters or add a trip.**

### Rit verwijderen — exacte webteksten

- Actie: **Delete trip**
- Vraag: **Delete this trip for good?**
- Annuleren: **Cancel**
- Bevestigen: **Yes, delete the trip**
- Uitleg: **The trip disappears from the list, the totals and the reports, together with the route and the time on location. This cannot be undone.**

Verwijdering blijft definitief, ook na een late synchronisatie. De tekstwijziging verandert die regel niet.

## 5. Voertuigen — exacte webtermen

**New vehicle**, **Make**, **Model**, **Registration**, **Vehicle type**, **Fuel**, **Opening reading**, **Current reading**, **Default vehicle**, **Save**, **Saving…**, **Close**, **No vehicles yet**.

Waarschuwing bij teruglopende teller: **Lower than the opening reading. Check both readings.**

### Oudere standaardwaarden: toon Engels zonder historische data te herschrijven

| Oudere waarde | Engelse weergave |
|---|---|
| Handmatig | Manual |
| Automatisch | Automatic |
| Personenauto | Car |
| Bestelwagen | Van |
| Motorfiets | Motorcycle |
| Elektrisch | Electric |
| Benzine | Petrol |
| Hybride | Hybrid |

Dit zijn bekende oudere systeem-/standaardlabels. Vertaal geen willekeurige eigen voertuignamen of onbekende waarden. Onbekend is niet automatisch Manual of Automatic.

## 6. Klanten en projecten — historische referentie, niet meer in schermen

Klanten: **New customer**, **Name**, **Company name**, **Address**, **Contact details**, **Notes**, **No customers yet**.

Projecten: **New project**, **Name**, **Customer**, **No customer**, **Project number**, **Address**, **No projects yet**.

Gedeelde acties: **Save**, **Saving…**, **Close**. Bewerkkop: **Edit {name}**; `{name}` is de werkelijke, onvertaalde naam.

## 7. Rapporten en locatiebezoeken — exacte webtermen

Rapporten: **Reports**, **Year**, **Month**, **Show**, **Total**, **Business**, **Private**, **Still to classify**, **Missing data**, **No yearly data yet**.

Locatiebezoeken: **Time on location**, **Location visits**, **Visits**, **Open**, **No visits**, **Previous month**, **Next month**.

Uitleg: **How long you were at a location, apart from your driving time.**

Een open bezoek mist een vertrektijd en telt niet mee in de afgeronde tijd. Geen ontvangen bezoeken betekent onbekend, niet nul gewerkte uren. Verzin geen bezoeken uit pauzes tussen ritten.

## 8. Afstandseenheid — exacte webteksten

- Sectie: **Distance units**
- Optie: **Kilometres (km)**
- Optie: **Miles (mi)**
- Optieuitleg: **Distances and odometer readings in kilometres** / **Distances and odometer readings in miles**
- Succes: **Your distance unit has been saved.**
- Fout: **The distance unit could not be saved.**

De webuitleg luidt: **Choose how distances and odometer readings appear across your workspace. Your existing records stay stored in kilometres.**

Voorgestelde iPhone-variant van die uitleg: **Choose how distances and odometer readings appear in the app. Your existing records stay stored in kilometres.**

Zie ook `docs/ritora-ios-distance-units.md` voor `GET /settings`, `PUT /settings` en conversie. **1 mi = 1.609344 km**. API-velden en opgeslagen waarden blijven kilometers; alleen weergave en invoer worden omgerekend. Deze tekstbriefing voegt geen API-velden toe.

## 9. Koppeling en abonnement — exacte webtermen

Koppeling: **iPhone pairing**, **Pairing code**, **One-time pairing code**, **Refresh status**, **Loading pairing…**, **No iPhone paired**, **iPhone paired**, **Not paired**, **Create pairing code**, **Creating code…**, **Pair another iPhone**, **Unpair iPhone**.

Let op: **Create pairing code** is een websiteactie. Kopieer die niet als naam voor het invoeren/bevestigen van een code op de telefoon. Koppeling is geen bewijs van een live verbinding of volledige synchronisatie.

Abonnement: **Subscription**, **Refresh subscription**, **Loading subscription…**, **Personal**, **Business**, **per month**, **per year**, **Active**, **Payment failed**, **Expired**, **Revoked**, **No subscription**.

Exacte fout: **The subscription could not be loaded. Try again.**

Exacte waarschuwing: **You cancel under Subscriptions in the App Store. Deleting your account does not stop the subscription.**

Vertaal alleen zichtbare abonnementsnamen. Bestaande App Store-productcodes, waaronder `ritora.persoonlijk.maand`, `ritora.persoonlijk.jaar`, `ritora.zakelijk.maand` en `ritora.zakelijk.jaar`, blijven exact gelijk. Verander geen prijzen, aankoopregels of productidentifiers voor deze vertaling.

## 10. Alleen voor iPhone — voorgestelde teksten, niet uit de webomgeving

Gebruik deze uitsluitend wanneer de bestaande app de betreffende functie heeft. Dit zijn voorstellen voor mobiele situaties die de website niet zelf uitvoert.

| Situatie | Voorgestelde Engelse tekst |
|---|---|
| Ritregistratie starten | Start trip |
| Ritregistratie stoppen | End trip |
| Rit wordt vastgelegd | Recording trip… |
| Synchronisatie bezig | Syncing… |
| Alleen bij bevestigde synchronisatie | Up to date |
| Offline, lokaal opgeslagen | Saved on this device. Will sync when you’re back online. |
| Synchronisatiefout | Could not sync your changes. Try again. |
| Opnieuw proberen | Try again |
| Code invoeren | Enter pairing code |
| Code bevestigen | Confirm pairing |
| Code bevestigen bezig | Confirming pairing… |
| Locatietoegang nodig | Location access is needed to record your trips. |
| iOS-instellingen openen | Open Settings |

Toon de offline-belofte alleen als de bestaande app wijzigingen daadwerkelijk duurzaam bewaart en later opnieuw verstuurt. Controleer de werkelijke locatietoegang en achtergrondregistratie vóór je een specifieke machtiging belooft. Neem de huidige bedrijfsregels over; voeg ze niet toe via tekst.

## 11. Fouten en eerlijke status

Deze fallbackteksten staan in de webomgeving. De API kan een specifiekere Engelse fout geven; laat de iPhone een veilige, passende melding zien, nooit tokens of interne details.

| Situatie | Webtekst |
|---|---|
| Verlopen sessie | Your session has expired. Sign in again. |
| Geen toegang | You do not have access to this data. |
| Ontbrekend item | This item no longer exists. |
| Ongeldige invoer | The input is not correct. Check the fields. |
| Serverfout | The MilesToBooks API returned a server error. Try again later. |

De webfallback bij versieconflict is: **This record was changed elsewhere in the meantime. The newer data is now in place; nothing was overwritten.** Gebruik die uitsluitend nadat de nieuwere gegevens werkelijk zijn opgehaald. Anders is de voorgestelde mobiele tekst: **This record was changed elsewhere. Reload it before trying again.**

Een bereikbare API is niet hetzelfde als volledige synchronisatie. Toon **Up to date** alleen na bevestiging van de relevante wijzigingen, niet alleen omdat de telefoon internet heeft.

## 12. Uitvoering en acceptatie in Xcode

1. Inventariseer alle eigen teksten: schermen, tabbladen, formulieren, menu’s, lege lijsten, bevestigingen, foutmeldingen, lokale notificaties, widgets (als aanwezig), VoiceOver-labels en eigen uitleg voor locatietoegang.
2. Leg gedeelde termen centraal vast in de bestaande lokalisatiestructuur, bijvoorbeeld een String Catalog als de app die gebruikt. Geen nieuwe architectuur alleen voor vertaling.
3. Pas de bestaande schermen aan met bovenstaande woordkeuze. API-paden, JSON-keys, enums, ids, tijden, auditgegevens en numerieke waarden blijven gelijk.
4. Controleer op simulator met Nederlands én Engels als systeemtaal: alle eigen teksten blijven Engels. Controleer daarnaast een echt toestel.
5. Controleer login/registratie, rittenlijst, ritdetail, bewerken, classificeren, voertuigen, instellingen en alle andere bestaande schermen, inclusief lege en fouttoestanden.
6. Test km en mi: labels zijn consistent; 10 km wordt 6.2 mi. Tijd en locatieprecisie worden niet naar miles omgezet.
7. Controleer bekende oudere waarden: Handmatig → Manual, Personenauto → Car, Elektrisch → Electric; eigen notities en namen blijven onaangetast.
8. Controleer grote tekst, klein scherm en VoiceOver: geen afgesneden knoppen; “6.2 miles” wordt met eenheid gelezen. Gebruik correcte enkelvoud-/meervoudsvormen voor aantallen.
9. Controleer verwijderen, conflict, offline en verlopen sessie zonder succesvolle opslag of synchronisatie te suggereren als die niet bevestigd is.
10. Zoek nogmaals naar Nederlandse systeemteksten. Nederlandse gebruikersinhoud en vaste productcodes zijn geen vertaalfout.

## Terugrapportage

Lever een lijst van aangepaste schermen, screenshots van de belangrijkste schermen en de werkelijk uitgevoerde tests aan. Meld ontbrekende iPhone-functies afzonderlijk; bouw ze niet stilzwijgend. Geef aan welke tests alleen op simulator en welke op een echt toestel zijn uitgevoerd.

Deze briefing is klaar om aan de Xcode-AI te geven. De iPhone-app zelf is hiermee nog niet gewijzigd of getest. Alleen tekstwijzigingen vereisen geen nieuwe API-publicatie; gebruik van nog niet gepubliceerde endpoints, zoals de afstandsinstelling, wel. Een nieuwe iPhone-versie moet via de bestaande distributiewijze worden geleverd.

## Gecontroleerde bronnen

- `src/features/ritora/shell.tsx`, `auth-form.tsx`, `dashboard.tsx`
- `src/features/ritora/trips.tsx`, `trip-form.tsx`, `trip-detail.tsx`
- `src/features/ritora/vehicles.tsx`, `customers.tsx`, `projects.tsx`
- `src/features/ritora/reports.tsx`, `location-stays.tsx`, `settings.tsx`
- `src/features/ritora/distance-settings.tsx`, `iphone-settings.tsx`, `subscription-settings.tsx`
- `src/lib/ritora/contract.ts`, `subscription.ts`, `api.server.ts`
- Aanvullend: `docs/ritora-ios-distance-units.md` en `docs/ritora-openapi.json`.
