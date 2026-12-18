import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CarFront, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { distanceInputValue, distanceToKilometres, formatWholeDistance, odometerRunsBackwards, vehicleLabel, vehicleMetadataLabel } from '@/lib/ritora/contract';
import { deleteVehicleFn, saveVehicleFn } from './api.functions';
import { useDistanceUnit } from './distance-unit';
import { PageHeading } from './shell';
import type { Vehicle } from '@/lib/ritora/types';

function text(fields: FormData, key: string): string {
  const value = fields.get(key);
  return value === null ? '' : String(value).trim();
}

function numberOrNull(fields: FormData, key: string): number | null {
  const raw = fields.get(key);
  if (raw === null || String(raw).trim() === '') return null;
  const value = Number(String(raw));
  return Number.isFinite(value) ? value : null;
}

export function VehiclesPage({ vehicles }: { vehicles: Vehicle[] }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const unit = useDistanceUnit();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const fields = new FormData(event.currentTarget);

    const initialOdometer = numberOrNull(fields, 'initial_odometer');
    const currentOdometer = numberOrNull(fields, 'current_odometer');
    const payload = {
      ...(editing ? { id: editing.id } : {}),
      manufacturer: text(fields, 'manufacturer'),
      model_name: text(fields, 'model_name'),
      registration_number: text(fields, 'registration_number'),
      vehicle_type: text(fields, 'vehicle_type') || 'Car',
      fuel_type: text(fields, 'fuel_type') || 'Electric',
      initial_odometer: initialOdometer === null ? null : distanceToKilometres(initialOdometer, unit),
      current_odometer: currentOdometer === null ? null : distanceToKilometres(currentOdometer, unit),
      is_default: fields.get('is_default') !== null,
    };

    const result = await saveVehicleFn({ data: payload });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['ritora'] });
    setShowForm(false);
    setEditing(null);
  }

  async function remove(vehicle: Vehicle) {
    setBusy(true);
    setError('');
    const result = await deleteVehicleFn({ data: { id: vehicle.id } });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['ritora'] });
  }

  return (
    <>
      <PageHeading
        title="Vehicles"
        subtitle="The vehicles your trips are linked to."
        action={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setShowForm((value) => !value);
            }}
          >
            <Plus className="mr-2 size-4" />
            New vehicle
          </Button>
        }
      />

      {error && (
        <div className="conflict-note" role="alert">
          {error}
        </div>
      )}

      {showForm && (
        <section className="panel activity-panel">
          <div className="panel-header">
            <div className="panel-heading">
              <CarFront />
              {editing ? `Edit ${vehicleLabel(editing)}` : 'New vehicle'}
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setShowForm(false); setEditing(null); }}>
              Close
            </Button>
          </div>
          <form onSubmit={submit} className="trip-body">
            <div className="form-grid">
              <label className="form-field">
                Make
                <input name="manufacturer" defaultValue={editing?.manufacturer ?? ''} placeholder="Kia" />
              </label>
              <label className="form-field">
                Model
                <input name="model_name" defaultValue={editing?.model_name ?? ''} placeholder="PV5 Cargo" />
              </label>
              <label className="form-field">
                Registration
                <input name="registration_number" defaultValue={editing?.registration_number ?? ''} placeholder="01-ABC-Z" />
              </label>
              <label className="form-field">
                Vehicle type
                <input name="vehicle_type" defaultValue={vehicleMetadataLabel(editing?.vehicle_type ?? 'Car')} />
              </label>
              <label className="form-field">
                Fuel
                <input name="fuel_type" defaultValue={vehicleMetadataLabel(editing?.fuel_type ?? 'Electric')} />
              </label>
              <label className="form-field">
                Opening reading ({unit})
                <input name="initial_odometer" type="number" min="0" step={unit === 'mi' ? '0.001' : '0.1'} defaultValue={distanceInputValue(editing?.initial_odometer, unit)} />
              </label>
              <label className="form-field">
                Current reading ({unit})
                <input name="current_odometer" type="number" min="0" step={unit === 'mi' ? '0.001' : '0.1'} defaultValue={distanceInputValue(editing?.current_odometer, unit)} />
              </label>
              <label className="form-field">
                <span className="flex items-center gap-2">
                  <input name="is_default" type="checkbox" defaultChecked={editing?.is_default ?? false} />
                  Default vehicle
                </span>
              </label>
            </div>
            <div className="form-submit">
              <Button disabled={busy} type="submit">
                {busy ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        </section>
      )}

      <section className="panel activity-panel">
        <div className="panel-header">
          <div className="panel-heading">
            <CarFront />
            {vehicles.length} vehicles
          </div>
        </div>
        {vehicles.length === 0 ? (
          <div className="empty-state">
            <CarFront />
            <strong>No vehicles yet</strong>
            Add one to be able to log trips.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Type</th>
                  <th>Fuel</th>
                  <th>Opening reading</th>
                  <th>Current reading</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {vehicles.map((vehicle) => (
                  <tr key={vehicle.id}>
                    <td>
                      {vehicleLabel(vehicle)}
                      {vehicle.is_default ? <small>default</small> : null}
                    </td>
                    <td>{vehicle.vehicle_type ? vehicleMetadataLabel(vehicle.vehicle_type) : '—'}</td>
                    <td>{vehicle.fuel_type ? vehicleMetadataLabel(vehicle.fuel_type) : '—'}</td>
                    <td>{vehicle.initial_odometer === null ? '—' : `${formatWholeDistance(vehicle.initial_odometer, unit)} ${unit}`}</td>
                    <td>
                      {vehicle.current_odometer === null ? '—' : `${formatWholeDistance(vehicle.current_odometer, unit)} ${unit}`}
                      {odometerRunsBackwards(vehicle) ? <small role="alert">Lower than the opening reading. Check both readings.</small> : null}
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${vehicleLabel(vehicle)}`}
                          onClick={() => {
                            setEditing(vehicle);
                            setShowForm(true);
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={`Delete ${vehicleLabel(vehicle)}`} disabled={busy} onClick={() => void remove(vehicle)}>
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
