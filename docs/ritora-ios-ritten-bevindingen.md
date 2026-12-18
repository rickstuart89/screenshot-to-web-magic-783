# RITORA — bevindingen ritten iPhone → website (18 december 2026)

Gemeten in de opslag achter `https://screenshot-to-web-magic-783.lovable.app/api/public/v1`. De website toont precies wat de server heeft; de punten hieronder moeten in de iPhone-app worden opgelost.

## Wat de server op dit moment heeft

- Eén voertuig: VW Transporter, `initial_odometer` = 312138, `current_odometer` = 310000.
- Eén rit (`1B227263-549E-401B-8B11-1D482EDB0D8D`), ontvangen 18 december 14:41 (NL-tijd):
  `classification` = `business`, `gps_distance_kilometers` = 2,233, `odometer_start` = 310000, `odometer_end` = leeg, `corrected_distance_kilometers` = leeg, `business_distance_kilometers` en `private_distance_kilometers` = leeg, 72 routepunten, 3 regels wijzigingshistorie.
- Geen enkele privérit. Geen klanten, geen projecten.

## Te herstellen in de iPhone-app

1. **Niet alle ritten worden verstuurd.** De app toont 4,11 km privé; die rit staat niet op de server. Stuur elke afgeronde rit met `POST /trips`, ook privé- en nog niet geclassificeerde ritten, en markeer een rit lokaal pas als gesynchroniseerd na 200 of 201. Toon of log het antwoord als het geen 200/201 is (422 = veld afgekeurd, 404 = `vehicle_id` onbekend bij dit account).
2. **Wijzigingen na het eerste versturen komen niet aan.** Een tweede `POST /trips` met hetzelfde `id` verandert niets: de server geeft de bewaarde rit terug met 200. Gebruik voor een wijziging `PUT /trips/{id}` met `expected_version`, of `POST /trips/{id}/classify` voor alleen de classificatie. Verstuur een rit daarom pas als hij is beëindigd, of stuur daarna een `PUT`.
3. **Kilometerstand eind ontbreekt.** `odometer_end` is leeg. Als de app een eindstand berekent of toont, stuur die mee; anders leeg laten en niet in de app als gemeten tonen.
4. **Beginstand en huidige stand van het voertuig kloppen niet met elkaar.** `initial_odometer` (312138) is hoger dan `current_odometer` (310000), en de rit begint op 310000. Controleer of de twee velden in de app niet zijn verwisseld en of `current_odometer` na een rit wordt bijgewerkt met `PUT /vehicles/{id}`.
5. **Verdeling zakelijk/privé.** Bij `business` of `private` hoeven `business_distance_kilometers` en `private_distance_kilometers` niet mee; de server en de website tellen de hele rit dan bij die soort. Alleen bij `mixed` zijn beide velden nodig.
6. **Automatisch zakelijk.** De rit is door de app zelf op zakelijk gezet ("herkende locatie: werkadres"). De afspraak is dat een rit pas zakelijk wordt als de gebruiker dat zegt: stuur zo'n rit als `pending` met het voorstel in de app, en zet hem pas op `business` na bevestiging.

## Controle na de aanpassing

- Rij een privérit en een zakelijke rit; beide staan binnen een minuut op de website onder Ritten, met dezelfde kilometers als in de app.
- Het Overzicht toont dezelfde totalen zakelijk en privé als de app.
- Wijzig de classificatie in de app; de website toont de nieuwe classificatie en een hogere versie.
- De huidige kilometerstand van het voertuig is op website en app gelijk en niet lager dan de beginstand.
