import { Link } from '@tanstack/react-router';
import { CarFront, Gauge, Route as RouteIcon, ShieldAlert, Users } from 'lucide-react';
import { classificationLabel, defaultTripSearch, formatDateTime, formatDistance, formatWholeDistance, tripDistance, tripSplit, vehicleLabel, vehicleMetadataLabel, vehicleOdometer } from '@/lib/ritora/contract';
import { PageHeading } from './shell';
import { useDistanceUnit } from './distance-unit';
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
  const unit = useDistanceUnit();

  return (
    <>
      <PageHeading title="Good morning" subtitle="An overview of your trips, distance and what still needs a classification." />

      <div className="metrics">
        <div className="metric">
          <div className="metric-top">
            <span>Total distance</span>
            <Gauge />
          </div>
          <div className="metric-value">
            {formatDistance(totalKm, unit)} <small>{unit}</small>
          </div>
          <div className="metric-foot">across the {loaded} most recent trips</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Business</span>
            <RouteIcon />
          </div>
          <div className="metric-value">
            {formatDistance(businessKm, unit)} <small>{unit}</small>
          </div>
          <div className="metric-foot">business trips and the business part of mixed trips</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Private</span>
            <CarFront />
          </div>
          <div className="metric-value">
            {formatDistance(privateKm, unit)} <small>{unit}</small>
          </div>
          <div className="metric-foot">private trips and the private part of mixed trips</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Still to classify</span>
            <ShieldAlert />
          </div>
          <div className="metric-value">
            {unclassified} <small>trips</small>
          </div>
          <div className="metric-foot">a trip only becomes business when you explicitly say so</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <div className="panel-heading">
              <RouteIcon />
              Recent trips
            </div>
            <Link to="/trips" search={defaultTripSearch} className="tag">
              All trips
            </Link>
          </div>
          {trips.length === 0 ? (
            <div className="empty-state">
              <RouteIcon />
              <strong>No trips yet</strong>
              As soon as the API contains trips, they appear here.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Departure</th>
                    <th>Destination</th>
                    <th>Distance</th>
                    <th>Classification</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.slice(0, 8).map((trip) => (
                    <tr key={trip.id}>
                      <td>
                        <Link to="/trips/$tripId" params={{ tripId: trip.id }}>
                          {formatDateTime(trip.started_at)}
                        </Link>
                        <small>{trip.origin_address || 'No starting point'}</small>
                      </td>
                      <td>{trip.destination_address || '—'}</td>
                      <td>{formatDistance(tripDistance(trip), unit)} {unit}</td>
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
              Vehicles
            </div>
            <Link to="/vehicles" className="tag">
              Manage
            </Link>
          </div>
          {data.vehicles.length === 0 ? (
            <div className="empty-state">
              <CarFront />
              <strong>No vehicles yet</strong>
              Add one under Vehicles.
            </div>
          ) : (
            <div className="trip-body">
              {data.vehicles.map((vehicle) => (
                <div className="vehicle-detail" key={vehicle.id}>
                  <span>
                    {vehicleLabel(vehicle)}
                    <small className="block text-[10px] text-muted-foreground">
                      {vehicleMetadataLabel(vehicle.vehicle_type)} {vehicle.fuel_type ? `· ${vehicleMetadataLabel(vehicle.fuel_type)}` : ''}
                    </small>
                  </span>
                  <strong>{vehicleOdometer(vehicle) === null ? '—' : `${formatWholeDistance(vehicleOdometer(vehicle), unit)} ${unit}`}</strong>
                </div>
              ))}
            </div>
          )}
          <div className="trip-bottom">
            <Users className="size-3" />
            {data.customers.length} customers · {data.projects.length} projects
          </div>
        </section>
      </div>
    </>
  );
}
