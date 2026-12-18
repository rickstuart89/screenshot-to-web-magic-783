import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, Plus, Route as RouteIcon, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CLASSIFICATIONS, classificationLabel, formatDateTime, formatDistance, vehicleLabel } from '@/lib/ritora/contract';
import { PageHeading } from './shell';
import { useDistanceUnit } from './distance-unit';
import { TripForm } from './trip-form';
import type { TripList, Vehicle } from '@/lib/ritora/types';

export interface TripFilterState {
  started_after: string;
  started_before: string;
  vehicle_id: string;
  classification: string;
  page: number;
}

export function TripsPage({ data, vehicles, filters }: { data: TripList; vehicles: Vehicle[]; filters: TripFilterState }) {
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const unit = useDistanceUnit();

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void navigate({
      to: '/trips',
      search: {
        started_after: String(fields.get('started_after') ?? ''),
        started_before: String(fields.get('started_before') ?? ''),
        vehicle_id: String(fields.get('vehicle_id') ?? ''),
        classification: String(fields.get('classification') ?? ''),
        page: 1,
      },
    });
  }

  function go(page: number) {
    void navigate({ to: '/trips', search: { ...filters, page } });
  }

  return (
    <>
      <PageHeading
        title="Trips"
        subtitle="Filter on date, vehicle and classification. Click a trip for the full details. Trips from the iPhone app do not all arrive here yet."
        action={
          <Button size="sm" onClick={() => setShowForm((value) => !value)}>
            <Plus className="mr-2 size-4" />
            New trip
          </Button>
        }
      />

      {showForm && (
        <section className="panel activity-panel">
          <div className="panel-header">
            <div className="panel-heading">
              <RouteIcon />
              New trip
            </div>
            <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
              Close
            </Button>
          </div>
          <div className="trip-body">
            <TripForm onDone={() => setShowForm(false)} />
          </div>
        </section>
      )}

      <form onSubmit={apply} className="filter-bar panel" style={{ padding: '18px 20px', marginTop: showForm ? 22 : 0 }}>
        <label className="form-field">
          From
          <input name="started_after" type="date" defaultValue={filters.started_after} />
        </label>
        <label className="form-field">
          To
          <input name="started_before" type="date" defaultValue={filters.started_before} />
        </label>
        <label className="form-field">
          Vehicle
          <select name="vehicle_id" defaultValue={filters.vehicle_id}>
            <option value="">All vehicles</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicleLabel(vehicle)}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Classification
          <select name="classification" defaultValue={filters.classification}>
            <option value="">All</option>
            {CLASSIFICATIONS.map((value) => (
              <option key={value} value={value}>
                {classificationLabel(value)}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="outline" className="h-10">
          <SlidersHorizontal className="mr-2 size-4" />
          Filter
        </Button>
      </form>

      <section className="panel activity-panel">
        <div className="panel-header">
          <div className="panel-heading">
            <RouteIcon />
            {data.items.length} trips on this page
          </div>
          <span className="tag">Page {filters.page}</span>
        </div>
        {data.items.length === 0 ? (
          <div className="empty-state">
            <RouteIcon />
            <strong>No trips found</strong>
            Adjust the filters or add a trip.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Departure</th>
                  <th>Destination</th>
                  <th>GPS</th>
                  <th>Corrected</th>
                  <th>Classification</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((trip) => (
                  <tr key={trip.id}>
                    <td>
                      <Link to="/trips/$tripId" params={{ tripId: trip.id }}>
                        {formatDateTime(trip.started_at)}
                      </Link>
                      <small>{trip.origin_address || 'No starting point'}</small>
                    </td>
                    <td>{trip.destination_address || '—'}</td>
                    <td>{trip.gps_distance_kilometers === null ? '—' : `${formatDistance(trip.gps_distance_kilometers, unit)} ${unit}`}</td>
                    <td>{trip.corrected_distance_kilometers === null ? '—' : `${formatDistance(trip.corrected_distance_kilometers, unit)} ${unit}`}</td>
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
        <div className="pagination">
          <span>
            {data.hasMore ? 'There are more trips than this page.' : 'There are no more trips than these.'}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={filters.page <= 1} onClick={() => go(filters.page - 1)}>
              <ChevronLeft className="mr-1 size-4" />
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={!data.hasMore} onClick={() => go(filters.page + 1)}>
              Next
              <ChevronRight className="ml-1 size-4" />
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
