# RITORA – ritten definitief verwijderen: briefing voor de iPhone-app

Contract: `docs/ritora-openapi.json` versie **1.5.0**. Basisadres: `https://screenshot-to-web-magic-783.lovable.app/api/public/v1`.
De routes werken op dat adres pas nadat de website opnieuw is gepubliceerd.

## Wat er in het contract is gewijzigd

| Wijziging | Soort |
|---|---|
| `DELETE /trips/{trip_id}` | nieuw |
| `GET /trips/deletions` | nieuw |
| `410 Gone` op `POST /trips`, `PUT /trips/{trip_id}`, `POST /trips/{trip_id}/classify` | nieuw antwoord op bestaande routes |
| `410 Gone` op `PUT /trips/{trip_id}/location-stays/{stay_id}` als de rit is verwijderd (was 404) | gewijzigd antwoord |

Bestaande velden van ritten zijn **niet** gewijzigd: er is geen `deleted_at` op `TripResponse` bijgekomen, en `GET /trips` en `GET /trips/{trip_id}` geven dezelfde vorm als voorheen. Een verwijderde rit komt daar gewoon niet meer in voor (`GET /trips/{trip_id}` geeft 404).

## `DELETE /trips/{trip_id}`

- Inloggen met het gewone access token. Geen body, geen `expected_version`: verwijderen wint altijd.
- Antwoord: **204 zonder body**. Ook bij herhalen, ook als de rit al weg was, en ook als de server de rit nooit heeft ontvangen.
- Een rit van een ander account wordt nooit geraakt: de server zoekt alleen binnen het ingelogde account. Het antwoord is ook dan 204, zodat het niets verraadt over het bestaan van een ID.
- De GPS-routepunten en de locatiebezoeken van de rit verdwijnen mee.
- Het rit-ID wordt onthouden. Elke latere `POST /trips`, `PUT /trips/{id}`, `POST /trips/{id}/classify` of `PUT` van een locatiebezoek met dat rit-ID geeft **410**.
- Overige antwoorden: 401 (niet ingelogd of token verlopen → vernieuwen en opnieuw), 403 (een sleutel voor externe systemen), 5xx/geen verbinding (in de wachtrij laten en later opnieuw).

## `GET /trips/deletions`

Voor verwijderingen die elders zijn gedaan (website of een ander toestel).

- Parameters: `deleted_after` (ISO 8601 met tijdzone, **inclusief**), `limit` (1–500, standaard 100), `offset`.
- Antwoord: kale lijst `[{ "id": "…", "deleted_at": "2026-12-18T17:20:31.123456+00:00" }]`, oudste verwijdering eerst.
- `deleted_at` heeft microseconden. Gebruik een datumlezer die fracties van seconden accepteert, of bewaar de waarde als tekst en stuur hem ongewijzigd terug.

### Zo synchroniseer je

1. Bewaar lokaal één waarde: de `deleted_at` van het laatst verwerkte item (`lastDeletionCursor`). Eerste keer: leeg.
2. Vraag `GET /trips/deletions?deleted_after=<cursor>&limit=500&offset=0`. Lees door met `offset += aantal ontvangen` tot een pagina minder dan `limit` items heeft.
3. Verwijder elke genoemde rit lokaal, met routepunten en locatiebezoeken, en haal openstaande uploads voor die rit uit de wachtrij. Een ID dat lokaal niet bestaat sla je over.
4. Trek bij het opvragen een marge van een minuut van de cursor af, zodat een verwijdering die net iets later is vastgelegd niet wordt gemist; dubbele items zijn onschadelijk.
5. Zet de cursor pas vooruit nadat de hele reeks pagina's is verwerkt. Omdat de grens inclusief is, komt het laatste item de volgende keer nog eens terug; dat is onschadelijk.
6. Doe dit **vóór** het ophalen van `GET /trips` en vóór het versturen van de eigen wachtrij.

De server ruimt deze lijst niet op zolang het account bestaat. Een toestel dat maanden offline was haalt dus alles in; een nieuwe installatie laat `deleted_after` weg.

## Wachtrij in de app

- Lokaal verwijderen → item "verwijder rit X" in de wachtrij, ook offline. Openstaande uploads en wijzigingen voor rit X mogen meteen uit de wachtrij.
- Verbinding terug → `DELETE /trips/X`. Bij **204**: markeer als gesynchroniseerd.
- **410** op een upload of wijziging betekent: de rit is elders verwijderd. Verwijder hem lokaal, haal het item uit de wachtrij en probeer het niet opnieuw. Toon dit niet als fout.
- 401 → token vernieuwen en opnieuw. 5xx of geen verbinding → later opnieuw.

## Acceptatiecontroles

Aan de RITORA-kant doorlopen op 2026-12-18 met twee proefaccounts (daarna verwijderd), tegen de API in de preview. Controles 1–3 hebben ook een iPhone-deel dat alleen in Xcode kan worden nagekeken.

| # | Controle | Uitkomst RITORA-kant | HTTP |
|---|---|---|---|
| 1 | Verwijderen via de API (zoals de iPhone) | rit weg uit lijst, rapport en export | 204 |
| 2 | Verwijderen via de website | rit weg; ID staat in `GET /trips/deletions` | 204 / 200 |
| 3 | Offline verwijdering later versturen | zelfde route; ook goed als de rit de server nooit bereikte | 204 |
| 4 | Herhaald `DELETE` | geen fout | 204 |
| 5 | Vertraagde upload zet de rit niet terug | `POST`, `PUT`, classify en locatiebezoek geweigerd | 410 |
| 6 | Rit van een ander account | blijft staan; antwoord verraadt niets | 204 |
| 7 | Routepunten en locatiebezoeken | mee verwijderd | – |

Nog te doen in Xcode: `DELETE` versturen vanuit de wachtrij, `GET /trips/deletions` verwerken, en 410 afhandelen. Daarna controles 1–3 met een echte iPhone en de gepubliceerde site.
