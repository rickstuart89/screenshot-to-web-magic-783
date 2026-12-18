# RITORA – locatiebezoeken (tijd op locatie): briefing voor de iPhone-app

Stand: 18 december 2026 · contractversie **1.4.0** (`docs/ritora-openapi.json`, te downloaden op `/api/public/ritora-openapi.json`).

De RITORA-API kan nu locatiebezoeken (`TripLocationStay`) per rit opslaan en de website toont ze. De iPhone-app verstuurt ze nog niet; dit document beschrijft wat er in Xcode moet gebeuren.

**Belangrijk:** de routes hieronder werken op het publieke adres pas nadat de website opnieuw is gepubliceerd. Controleer vóór het bouwen dat `GET {basis}/location-stays` met een geldige sessie `200` geeft (en geen `404`).

Basisadres: `https://screenshot-to-web-magic-783.lovable.app/api/public/v1`
Authenticatie: `Authorization: Bearer <access_token>` van de ingelogde gebruiker, zoals bij ritten.

## Routes

| Methode | Pad | Doel |
| --- | --- | --- |
| `PUT` | `/trips/{trip_id}/location-stays/{stay_id}` | Bezoek opslaan of bijwerken (herhaalbaar) |
| `GET` | `/trips/{trip_id}/location-stays` | Bezoeken van één rit, in volgorde van aankomst |
| `DELETE` | `/trips/{trip_id}/location-stays/{stay_id}` | Bezoek verwijderen (herhaalbaar) |
| `GET` | `/location-stays?arrived_after=&arrived_before=&limit=&offset=` | Alle bezoeken, nieuwste eerst |

## Velden bij `PUT`

| Veld | Type | Verplicht | Toelichting |
| --- | --- | --- | --- |
| `id` | tekst, 1–100 tekens | ja | Stabiele bezoek-ID uit de app (bijvoorbeeld de UUID van `TripLocationStay`); gelijk aan `stay_id` in het adres |
| `arrived_at` | ISO 8601 met tijdzone | ja | Aankomsttijd |
| `departed_at` | ISO 8601 of `null` | nee | `null` of weglaten zolang het vertrek niet bekend is; mag niet vóór `arrived_at` liggen |
| `latitude` | getal, −90 t/m 90 | ja | |
| `longitude` | getal, −180 t/m 180 | ja | |
| `address` | tekst of `null`, max. 1000 | nee | `null`, leeg of weglaten als reverse geocoding niet lukte |
| `detection_method` | tekst of `null`, max. 100 | nee | Vrije tekst, bijvoorbeeld `CLVisit` of `Werklocatie` |
| `client_updated_at` | ISO 8601 met tijdzone | ja | Moment waarop de app dit bezoek het laatst wijzigde |

Een `PUT` stuurt altijd het **hele** bezoek. Een veld dat ontbreekt, wordt als onbekend opgeslagen.

Voorbeeld (bezoek nog open):

```json
{
  "id": "6F0B0C5E-2E0B-4E5B-9E0B-7C1D2A3B4C5D",
  "arrived_at": "2026-12-18T08:30:00Z",
  "departed_at": null,
  "latitude": 52.373,
  "longitude": 4.893,
  "address": "Dam 1, 1012 JS Amsterdam",
  "detection_method": "CLVisit",
  "client_updated_at": "2026-12-18T08:30:04Z"
}
```

Het antwoord bevat dezelfde velden plus `trip_id`, `duration_seconds` (door de server berekend, `null` zolang het bezoek open is), `created_at` en `updated_at`.

## Regels van de server

- **Eerst de rit, dan het bezoek.** De rit moet al op de server staan (`POST /trips`); anders `404`. Synchroniseer bezoeken daarom na de rit waar ze bij horen.
- **Herhaalbaar.** Dezelfde `stay_id` nogmaals sturen maakt nooit een tweede bezoek: de eerste keer `201`, daarna `200`.
- **Vertrek later invullen.** Stuur hetzelfde bezoek opnieuw met `departed_at` en een nieuwere `client_updated_at`.
- **Nieuwste wint.** Een exemplaar met een oudere `client_updated_at` dan de server al heeft, wordt genegeerd. Het antwoord is dan `200` met het bezoek zoals de server het bewaart; behandel dat als geslaagd. Verhoog `client_updated_at` dus bij elke wijziging en niet bij een herhaalde verzending.
- **Een bezoek blijft bij zijn rit.** Dezelfde `stay_id` onder een andere `trip_id` geeft `409`.
- **Verwijderen** geeft `204`, ook als het bezoek al weg was. Verwijderen is definitief: een latere `PUT` met dezelfde `stay_id` geeft `410`, zodat een oude verzending uit de wachtrij het bezoek niet terugzet.
- **Thuis.** De app registreert het thuisadres niet als bezoek; stuur zulke bezoeken dus ook niet. De server kent het thuisadres niet en kan ze niet wegfilteren.
- Een rit die wordt verwijderd door het account te verwijderen, neemt zijn bezoeken mee.

## Antwoorden

| Status | Betekenis | Wat de app doet |
| --- | --- | --- |
| `200` / `201` | Opgeslagen (of nieuwere versie bewaard) | Markeer het bezoek als gesynchroniseerd |
| `204` | Verwijderd | Markeer de verwijdering als verwerkt |
| `401` | Sessie verlopen | Vernieuw het token en probeer opnieuw |
| `403` | Alleen-lezen sleutel gebruikt | Gebruik de sessie van de gebruiker |
| `404` | Rit staat nog niet op de server | Synchroniseer eerst de rit, daarna het bezoek |
| `409` | Bezoek-ID hoort bij een andere rit | Niet opnieuw proberen; log het |
| `410` | Bezoek is eerder verwijderd | Niet opnieuw proberen; haal het uit de wachtrij |
| `422` | Ongeldige invoer (bijvoorbeeld vertrek vóór aankomst) | Niet opnieuw proberen; log de `detail` |
| `5xx` / geen verbinding | Tijdelijk | Bewaar in de wachtrij en probeer later opnieuw |

## Wachtrij in de app

1. Bewaar per bezoek lokaal of de laatste wijziging is verstuurd (vergelijk met `client_updated_at`).
2. Na een geslaagde ritsynchronisatie: stuur alle niet-verstuurde bezoeken van die rit met `PUT`.
3. Stuur een bezoek direct bij aankomst (open) en opnieuw bij vertrek; offline gemaakte bezoeken gaan mee zodra er verbinding is.
4. Lokaal verwijderde bezoeken: `DELETE`, ook in de wachtrij.

## Acceptatietests

1. Rit met één bezoek zonder vertrek → website toont het bezoek als "Open", zonder duur.
2. Vertrek gedetecteerd → hetzelfde bezoek toont aankomst, vertrek en duur; er is geen tweede regel bijgekomen.
3. Dezelfde `PUT` twee keer → nog steeds één bezoek.
4. Oude open versie na de gesloten versie sturen → het bezoek blijft gesloten.
5. Bezoek zonder adres → website toont "Adres niet bepaald" met de coördinaten.
6. Offline rit met twee bezoeken → na verbinding staan rit en beide bezoeken op de website.
7. Bezoek lokaal verwijderen → verdwijnt van de website.
8. Tweede account → ziet de bezoeken van het eerste account niet.

## Terugmelden

Laat weten welke waarde de app in `detection_method` zet en of `client_updated_at` bij elke wijziging wordt opgehoogd, en stuur van één echte rit de `trip_id` en de `stay_id`'s, zodat de website-kant kan nakijken wat er is aangekomen.
