import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, Plus, Route as RouteIcon, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CLASSIFICATIONS, classificationLabel, formatDateTime, formatKm, tripDistance, vehicleLabel } from '@/lib/ritora/contract';
import { PageHeading } from './shell';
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

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void navigate({
      to: '/ritten',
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
    void navigate({ to: '/ritten', search: { ...filters, page } });
  }

  return (
    <>
      <PageHeading
        title="Ritten"
        subtitle="Filter op datum, voertuig en classificatie. Klik op een rit voor de volledige gegevens. Ritten uit de iPhone-app komen hier nog niet allemaal binnen."
        action={
          <Button size="sm" onClick={() => setShowForm((value) => !value)}>
            <Plus className="mr-2 size-4" />
            Nieuwe rit
          </Button>
        }
      />

      {showForm && (
        <section className="panel activity-panel">
          <div className="panel-header">
            <div className="panel-heading">
              <RouteIcon />
              Nieuwe rit
            </div>
            <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
              Sluiten
            </Button>
          </div>
          <div className="trip-body">
            <TripForm onDone={() => setShowForm(false)} />
          </div>
        </section>
      )}

      <form onSubmit={apply} className="filter-bar panel" style={{ padding: '18px 20px', marginTop: showForm ? 22 : 0 }}>
        <label className="form-field">
          Van
          <input name="started_after" type="date" defaultValue={filters.started_after} />
        </label>
        <label className="form-field">
          Tot
          <input name="started_before" type="date" defaultValue={filters.started_before} />
        </label>
        <label className="form-field">
          Voertuig
          <select name="vehicle_id" defaultValue={filters.vehicle_id}>
            <option value="">Alle voertuigen</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicleLabel(vehicle)}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Classificatie
          <select name="classification" defaultValue={filters.classification}>
            <option value="">Alle</option>
            {CLASSIFICATIONS.map((value) => (
              <option key={value} value={value}>
                {classificationLabel(value)}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="outline" className="h-10">
          <SlidersHorizontal className="mr-2 size-4" />
          Filteren
        </Button>
      </form>

      <section className="panel activity-panel">
        <div className="panel-header">
          <div className="panel-heading">
            <RouteIcon />
            {data.items.length} ritten op deze pagina
          </div>
          <span className="tag">Pagina {filters.page}</span>
        </div>
        {data.items.length === 0 ? (
          <div className="empty-state">
            <RouteIcon />
            <strong>Geen ritten gevonden</strong>
            Pas de filters aan of voeg een rit toe.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Vertrek</th>
                  <th>Bestemming</th>
                  <th>GPS</th>
                  <th>Gecorrigeerd</th>
                  <th>Classificatie</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((trip) => (
                  <tr key={trip.id}>
                    <td>
                      <Link to="/ritten/$tripId" params={{ tripId: trip.id }}>
                        {formatDateTime(trip.started_at)}
                      </Link>
                      <small>{trip.origin_address || 'Geen vertreklocatie'}</small>
                    </td>
                    <td>{trip.destination_address || '—'}</td>
                    <td>{trip.gps_distance_kilometers === null ? '—' : `${formatKm(trip.gps_distance_kilometers)} km`}</td>
                    <td>{trip.corrected_distance_kilometers === null ? '—' : `${formatKm(trip.corrected_distance_kilometers)} km`}</td>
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
            {data.hasMore ? 'Er zijn meer ritten dan deze pagina.' : 'Meer ritten dan dit zijn er niet.'}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={filters.page <= 1} onClick={() => go(filters.page - 1)}>
              <ChevronLeft className="mr-1 size-4" />
              Vorige
            </Button>
            <Button variant="outline" size="sm" disabled={!data.hasMore} onClick={() => go(filters.page + 1)}>
              Volgende
              <ChevronRight className="ml-1 size-4" />
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
