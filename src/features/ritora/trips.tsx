import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Gauge, Plus, Route as RouteIcon, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useWebMCP } from 'use-webmcp-tool';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { runWebMCPTool } from '@/lib/webmcp-telemetry';
import { CLASSIFICATIONS, classificationLabel, formatDateTime, formatDistance, formatWholeDistance, tripTimeline, vehicleLabel } from '@/lib/ritora/contract';
import { deleteOdometerCorrectionFn } from './api.functions';
import { PageHeading } from './shell';
import { useDistanceUnit } from './distance-unit';
import { TripForm } from './trip-form';
import type { OdometerCorrection, TripList, Vehicle } from '@/lib/ritora/types';

export interface TripFilterState {
  started_after: string;
  started_before: string;
  vehicle_id: string;
  classification: string;
  page: number;
}

/** Same acceptance as the date fields themselves: empty, or a date the browser's date input keeps. */
function validDateValue(value: string): boolean {
  if (value === '') return true;
  const probe = document.createElement('input');
  probe.type = 'date';
  probe.value = value;
  return probe.value === value;
}

export function TripsPage({ data, vehicles, filters }: { data: TripList; vehicles: Vehicle[]; filters: TripFilterState }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<OdometerCorrection | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const unit = useDistanceUnit();
  const timeline = tripTimeline(data.items, data.corrections);
  const reading = (value: number | null) => (value === null ? 'Unknown' : `${formatWholeDistance(value, unit)} ${unit}`);
  const vehicleName = (id: string) => {
    const vehicle = vehicles.find((item) => item.id === id);
    return vehicle ? vehicleLabel(vehicle) : 'Vehicle';
  };

  async function removeCorrection(correction: OdometerCorrection) {
    setBusy(true);
    setError('');
    setNotice('');
    const result = await deleteOdometerCorrectionFn({ data: { vehicle_id: correction.vehicle_id, id: correction.id } }).catch(() => null);
    setBusy(false);
    setToDelete(null);
    if (!result || !result.ok) {
      setError(result ? result.message : 'The odometer correction was not deleted: there is no connection. Check your internet and try again.');
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['ritora', 'trips'] });
    setNotice('Odometer correction deleted. The current reading of the vehicle and your trips are unchanged.');
  }

  /** One action for the filter form and the browser assistant: validates, then changes the list. */
  async function applyFilters(values: Omit<TripFilterState, 'page'>) {
    for (const [label, value] of [['From', values.started_after], ['To', values.started_before]] as const) {
      if (typeof value !== 'string' || !validDateValue(value)) throw new Error(`${label} must be a date written as YYYY-MM-DD, or empty.`);
    }
    if (values.vehicle_id !== '' && !vehicles.some((vehicle) => vehicle.id === values.vehicle_id)) throw new Error('Unknown vehicle; use an id from the vehicle list, or leave it empty.');
    if (values.classification !== '' && !(CLASSIFICATIONS as readonly string[]).includes(values.classification)) {
      throw new Error(`Unknown classification; expected ${CLASSIFICATIONS.join(', ')} or empty.`);
    }
    await navigate({ to: '/trips', search: { ...values, page: 1 } });
  }

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void applyFilters({
      started_after: String(fields.get('started_after') ?? ''),
      started_before: String(fields.get('started_before') ?? ''),
      vehicle_id: String(fields.get('vehicle_id') ?? ''),
      classification: String(fields.get('classification') ?? ''),
    }).catch(() => undefined);
  }

  useWebMCP({
    name: 'list_shown_trips',
    description: 'List the trips currently shown on the MilesToBooks Trips page, with the active filters and page number. Distances are in the unit the user chose.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () =>
      runWebMCPTool('list_shown_trips', () => {
        const active = `Page ${filters.page}; from ${filters.started_after || 'any'}; to ${filters.started_before || 'any'}; vehicle ${filters.vehicle_id || 'all'}; classification ${filters.classification || 'all'}.`;
        const vehicleList = vehicles.length === 0 ? 'No vehicles.' : `Vehicles: ${vehicles.map((vehicle) => `${vehicle.id} = ${vehicleLabel(vehicle)}`).join('; ')}.`;
        if (data.items.length === 0) return `${active}\n${vehicleList}\nNo trips shown.`;
        const distance = (value: number | null) => (value === null ? 'none' : `${formatDistance(value, unit)} ${unit}`);
        const rows = data.items.map(
          (trip) =>
            `${trip.id}: ${formatDateTime(trip.started_at)} | ${trip.origin_address || 'No starting point'} -> ${trip.destination_address || 'no destination'} | GPS ${distance(trip.gps_distance_kilometers)} | corrected ${distance(trip.corrected_distance_kilometers)} | ${classificationLabel(trip.classification)}`,
        );
        return `${active}\n${vehicleList}\n${rows.join('\n')}\n${data.hasMore ? 'There are more trips than this page.' : 'There are no more trips than these.'}`;
      }),
  });

  useWebMCP({
    name: 'filter_trips',
    description: 'Change which trips the MilesToBooks Trips page shows: by period, vehicle and classification. Every filter left out is cleared. Changes the view only, never the trips.',
    inputSchema: {
      type: 'object',
      properties: {
        started_after: { type: 'string', description: 'First day to show, YYYY-MM-DD.' },
        started_before: { type: 'string', description: 'Last day to show, YYYY-MM-DD.' },
        vehicle_id: { type: 'string', description: 'A vehicle id from list_shown_trips.' },
        classification: { type: 'string', enum: [...CLASSIFICATIONS], description: 'Trip classification; pending means unclassified.' },
      },
      additionalProperties: false,
    },
    execute: (input: Partial<Omit<TripFilterState, 'page'>>) =>
      runWebMCPTool('filter_trips', async () => {
        await applyFilters({
          started_after: input.started_after ?? '',
          started_before: input.started_before ?? '',
          vehicle_id: input.vehicle_id ?? '',
          classification: input.classification ?? '',
        });
        return 'Filters applied; showing page 1.';
      }),
  });

  function go(page: number) {
    void navigate({ to: '/trips', search: { ...filters, page } });
  }

  return (
    <>
      <PageHeading
        title="Trips"
        subtitle="Filter on date, vehicle and classification. Click a trip for the full details. Odometer corrections appear between the trips. Trips from the iPhone app do not all arrive here yet."
        action={
          <Button size="sm" onClick={() => setShowForm((value) => !value)}>
            <Plus className="mr-2 size-4" />
            New trip
          </Button>
        }
      />

      {error && (
        <div className="conflict-note" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="connection-bar ok" role="status">
          {notice}
        </div>
      )}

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
          <div className="flex items-center gap-2">
            {data.corrections.length > 0 && (
              <span className="tag">
                {data.corrections.length} odometer {data.corrections.length === 1 ? 'correction' : 'corrections'}
              </span>
            )}
            <span className="tag">Page {filters.page}</span>
          </div>
        </div>
        {timeline.length === 0 ? (
          <div className="empty-state">
            <RouteIcon />
            <strong>No trips or odometer corrections found</strong>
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
                {timeline.map((entry) => {
                  if (entry.kind === 'correction') {
                    const { correction } = entry;
                    return (
                      <tr key={`correction-${correction.id}`} className="correction-row">
                        <td>
                          {formatDateTime(correction.recorded_at)}
                          <small>{vehicleName(correction.vehicle_id)}</small>
                        </td>
                        <td colSpan={3}>
                          <Gauge className="mr-2 inline size-4 align-text-bottom text-muted-foreground" aria-hidden="true" />
                          {reading(correction.previous_reading_kilometers)} → {reading(correction.reading_kilometers)}
                          <small>
                            {correction.note ? `${correction.source} · ${correction.note}` : correction.source} · Not a trip; adds no distance to your totals.
                          </small>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="tag">Odometer correction</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busy}
                              aria-label={`Delete odometer correction of ${formatDateTime(correction.recorded_at)}`}
                              onClick={() => setToDelete(correction)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  }
                  const { trip } = entry;
                  return (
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
                  );
                })}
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

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && !busy && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this odometer correction?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete &&
                `The correction of ${formatDateTime(toDelete.recorded_at)} for ${vehicleName(toDelete.vehicle_id)} (${reading(toDelete.previous_reading_kilometers)} → ${reading(toDelete.reading_kilometers)}) will be removed from the history. `}
              The current reading of the vehicle and your trips stay as they are. You cannot undo this.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(event) => {
                event.preventDefault();
                if (toDelete) void removeCorrection(toDelete);
              }}
            >
              Yes, delete the correction
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
