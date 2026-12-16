import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CarFront, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatKm } from '@/lib/ritora/contract';
import { deleteVehicleFn, saveVehicleFn } from './api.functions';
import { PageHeading } from './shell';
import type { Vehicle } from '@/lib/ritora/types';

function text(fields: FormData, key: string): string {
  const value = fields.get(key);
  return value === null ? '' : String(value).trim();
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
    const odometer = Number(text(fields, 'odometer') || '0');

    const payload = {
      ...(editing ? { id: editing.id, expected_version: editing.expected_version } : {}),
      name: text(fields, 'name'),
      brand: text(fields, 'brand'),
      model: text(fields, 'model'),
      registration: text(fields, 'registration'),
      fuel: text(fields, 'fuel') || 'Elektrisch',
      odometer: Number.isFinite(odometer) ? odometer : 0,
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
              {editing ? `Bewerk ${editing.name}` : 'Nieuw voertuig'}
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setShowForm(false); setEditing(null); }}>
              Sluiten
            </Button>
          </div>
          <form onSubmit={submit} className="trip-body">
            <div className="form-grid">
              <label className="form-field">
                Naam
                <input name="name" defaultValue={editing?.name ?? ''} required placeholder="Bijvoorbeeld PV5 Cargo" />
              </label>
              <label className="form-field">
                Kenteken
                <input name="registration" defaultValue={editing?.registration ?? ''} placeholder="01-ABC-Z" />
              </label>
              <label className="form-field">
                Merk
                <input name="brand" defaultValue={editing?.brand ?? ''} placeholder="Kia" />
              </label>
              <label className="form-field">
                Model
                <input name="model" defaultValue={editing?.model ?? ''} placeholder="PV5 Cargo" />
              </label>
              <label className="form-field">
                Brandstof
                <input name="fuel" defaultValue={editing?.fuel ?? 'Elektrisch'} />
              </label>
              <label className="form-field">
                Kilometerstand
                <input name="odometer" type="number" min="0" step="0.1" defaultValue={editing?.odometer ?? 0} />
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
                  <th>Naam</th>
                  <th>Merk en model</th>
                  <th>Kenteken</th>
                  <th>Brandstof</th>
                  <th>Kilometerstand</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {vehicles.map((vehicle) => (
                  <tr key={vehicle.id}>
                    <td>{vehicle.name}</td>
                    <td>{[vehicle.brand, vehicle.model].filter(Boolean).join(' ') || '—'}</td>
                    <td>{vehicle.registration || '—'}</td>
                    <td>{vehicle.fuel || '—'}</td>
                    <td>{formatKm(vehicle.odometer)} km</td>
                    <td>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${vehicle.name} bewerken`}
                          onClick={() => {
                            setEditing(vehicle);
                            setShowForm(true);
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={`${vehicle.name} verwijderen`} disabled={busy} onClick={() => void remove(vehicle)}>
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
