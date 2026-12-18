import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CarFront, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatWholeKm, odometerRunsBackwards, vehicleLabel } from '@/lib/ritora/contract';
import { deleteVehicleFn, saveVehicleFn } from './api.functions';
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const fields = new FormData(event.currentTarget);

    const payload = {
      ...(editing ? { id: editing.id } : {}),
      manufacturer: text(fields, 'manufacturer'),
      model_name: text(fields, 'model_name'),
      registration_number: text(fields, 'registration_number'),
      vehicle_type: text(fields, 'vehicle_type') || 'Personenauto',
      fuel_type: text(fields, 'fuel_type') || 'Elektrisch',
      initial_odometer: numberOrNull(fields, 'initial_odometer'),
      current_odometer: numberOrNull(fields, 'current_odometer'),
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
        title="Voertuigen"
        subtitle="De voertuigen waar je ritten aan gekoppeld worden."
        action={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setShowForm((value) => !value);
            }}
          >
            <Plus className="mr-2 size-4" />
            Nieuw voertuig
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
              {editing ? `Bewerk ${vehicleLabel(editing)}` : 'Nieuw voertuig'}
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setShowForm(false); setEditing(null); }}>
              Sluiten
            </Button>
          </div>
          <form onSubmit={submit} className="trip-body">
            <div className="form-grid">
              <label className="form-field">
                Merk
                <input name="manufacturer" defaultValue={editing?.manufacturer ?? ''} placeholder="Kia" />
              </label>
              <label className="form-field">
                Model
                <input name="model_name" defaultValue={editing?.model_name ?? ''} placeholder="PV5 Cargo" />
              </label>
              <label className="form-field">
                Kenteken
                <input name="registration_number" defaultValue={editing?.registration_number ?? ''} placeholder="01-ABC-Z" />
              </label>
              <label className="form-field">
                Voertuigtype
                <input name="vehicle_type" defaultValue={editing?.vehicle_type ?? 'Personenauto'} />
              </label>
              <label className="form-field">
                Brandstof
                <input name="fuel_type" defaultValue={editing?.fuel_type ?? 'Elektrisch'} />
              </label>
              <label className="form-field">
                Beginstand (km)
                <input name="initial_odometer" type="number" min="0" step="0.1" defaultValue={editing?.initial_odometer ?? ''} />
              </label>
              <label className="form-field">
                Huidige stand (km)
                <input name="current_odometer" type="number" min="0" step="0.1" defaultValue={editing?.current_odometer ?? ''} />
              </label>
              <label className="form-field">
                <span className="flex items-center gap-2">
                  <input name="is_default" type="checkbox" defaultChecked={editing?.is_default ?? false} />
                  Standaardvoertuig
                </span>
              </label>
            </div>
            <div className="form-submit">
              <Button disabled={busy} type="submit">
                {busy ? 'Opslaan…' : 'Opslaan'}
              </Button>
            </div>
          </form>
        </section>
      )}

      <section className="panel activity-panel">
        <div className="panel-header">
          <div className="panel-heading">
            <CarFront />
            {vehicles.length} voertuigen
          </div>
        </div>
        {vehicles.length === 0 ? (
          <div className="empty-state">
            <CarFront />
            <strong>Nog geen voertuigen</strong>
            Voeg er een toe om ritten te kunnen registreren.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Voertuig</th>
                  <th>Type</th>
                  <th>Brandstof</th>
                  <th>Beginstand</th>
                  <th>Huidige stand</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {vehicles.map((vehicle) => (
                  <tr key={vehicle.id}>
                    <td>
                      {vehicleLabel(vehicle)}
                      {vehicle.is_default ? <small>standaard</small> : null}
                    </td>
                    <td>{vehicle.vehicle_type || '—'}</td>
                    <td>{vehicle.fuel_type || '—'}</td>
                    <td>{vehicle.initial_odometer === null ? '—' : `${formatWholeKm(vehicle.initial_odometer)} km`}</td>
                    <td>
                      {vehicle.current_odometer === null ? '—' : `${formatWholeKm(vehicle.current_odometer)} km`}
                      {odometerRunsBackwards(vehicle) ? <small role="alert">Lager dan de beginstand. Controleer beide standen.</small> : null}
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${vehicleLabel(vehicle)} bewerken`}
                          onClick={() => {
                            setEditing(vehicle);
                            setShowForm(true);
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={`${vehicleLabel(vehicle)} verwijderen`} disabled={busy} onClick={() => void remove(vehicle)}>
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
