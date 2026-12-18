import { Link } from '@tanstack/react-router';
import { CarFront, Gauge, Route as RouteIcon, ShieldAlert, Users } from 'lucide-react';
import { classificationLabel, defaultTripSearch, formatDateTime, formatKm, formatWholeKm, tripDistance, tripSplit, vehicleLabel, vehicleOdometer } from '@/lib/ritora/contract';
import { PageHeading } from './shell';
import type { Customer, Project, Trip, TripList, Vehicle } from '@/lib/ritora/types';

export interface Overview {
  vehicles: Vehicle[];
  trips: TripList;
  customers: Customer[];
  projects: Project[];
}

function sumBy(trips: Trip[], predicate: (trip: Trip) => boolean): number {
  return trips.reduce((sum, trip) => (predicate(trip) ? sum + tripDistance(trip) : sum), 0);
}

export function Dashboard({ data }: { data: Overview }) {
  const trips = data.trips.items;
  const totalKm = sumBy(trips, () => true);
  const businessKm = trips.reduce((sum, trip) => sum + (tripSplit(trip).business ?? 0), 0);
  const privateKm = trips.reduce((sum, trip) => sum + (tripSplit(trip).private ?? 0), 0);
  const unclassified = trips.filter((trip) => trip.classification === 'pending').length;
  const loaded = trips.length;

  return (
    <>
      <PageHeading title="Goedemorgen" subtitle="Een overzicht van je ritten, kilometers en wat nog classificatie nodig heeft." />

      <div className="metrics">
        <div className="metric">
          <div className="metric-top">
            <span>Totale kilometers</span>
            <Gauge />
          </div>
          <div className="metric-value">
            {formatKm(totalKm)} <small>km</small>
          </div>
          <div className="metric-foot">over de {loaded} meest recente ritten</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Zakelijk</span>
            <RouteIcon />
          </div>
          <div className="metric-value">
            {formatKm(businessKm)} <small>km</small>
          </div>
          <div className="metric-foot">zakelijke ritten en het zakelijke deel van gemengde ritten</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Privé</span>
            <CarFront />
          </div>
          <div className="metric-value">
            {formatKm(privateKm)} <small>km</small>
          </div>
          <div className="metric-foot">privéritten en het privédeel van gemengde ritten</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Nog te classificeren</span>
            <ShieldAlert />
          </div>
          <div className="metric-value">
            {unclassified} <small>ritten</small>
          </div>
          <div className="metric-foot">een rit wordt pas zakelijk als jij dat expliciet doet</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <div className="panel-heading">
              <RouteIcon />
              Recente ritten
            </div>
            <Link to="/ritten" search={defaultTripSearch} className="tag">
              Alle ritten
            </Link>
          </div>
          {trips.length === 0 ? (
            <div className="empty-state">
              <RouteIcon />
              <strong>Nog geen ritten</strong>
              Zodra de API ritten bevat, verschijnen ze hier.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Vertrek</th>
                    <th>Bestemming</th>
                    <th>Afstand</th>
                    <th>Classificatie</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.slice(0, 8).map((trip) => (
                    <tr key={trip.id}>
                      <td>
                        <Link to="/ritten/$tripId" params={{ tripId: trip.id }}>
                          {formatDateTime(trip.started_at)}
                        </Link>
                        <small>{trip.origin_address || 'Geen vertreklocatie'}</small>
                      </td>
                      <td>{trip.destination_address || '—'}</td>
                      <td>{formatKm(tripDistance(trip))} km</td>
                      <td>
                        <span
                          className={`tag ${trip.classification === 'business' ? 'tag-green' : trip.classification === 'pending' ? 'tag-peach' : 'tag-sky'}`}
                        >
                          {classificationLabel(trip.classification)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <div className="panel-heading">
              <CarFront />
              Voertuigen
            </div>
            <Link to="/voertuigen" className="tag">
              Beheren
            </Link>
          </div>
          {data.vehicles.length === 0 ? (
            <div className="empty-state">
              <CarFront />
              <strong>Nog geen voertuigen</strong>
              Voeg er een toe onder Voertuigen.
            </div>
          ) : (
            <div className="trip-body">
              {data.vehicles.map((vehicle) => (
                <div className="vehicle-detail" key={vehicle.id}>
                  <span>
                    {vehicleLabel(vehicle)}
                    <small className="block text-[10px] text-muted-foreground">
                      {vehicle.vehicle_type} {vehicle.fuel_type ? `· ${vehicle.fuel_type}` : ''}
                    </small>
                  </span>
                  <strong>{vehicleOdometer(vehicle) === null ? '—' : `${formatWholeKm(vehicleOdometer(vehicle))} km`}</strong>
                </div>
              ))}
            </div>
          )}
          <div className="trip-bottom">
            <Users className="size-3" />
            {data.customers.length} klanten · {data.projects.length} projecten
          </div>
        </section>
      </div>
    </>
  );
}
