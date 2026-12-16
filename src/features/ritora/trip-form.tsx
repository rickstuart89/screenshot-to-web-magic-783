import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { CLASSIFICATIONS, classificationLabel } from '@/lib/ritora/contract';
import { saveTripFn } from './api.functions';
import { customersQuery, projectsQuery, vehiclesQuery } from './queries';
import type { Classification, Trip } from '@/lib/ritora/types';

function numberValue(fields: FormData, key: string): number | null {
  const raw = fields.get(key);
  if (raw === null || String(raw).trim() === '') return null;
  const value = Number(String(raw));
  return Number.isFinite(value) ? value : null;
}

function textValue(fields: FormData, key: string): string {
  const raw = fields.get(key);
  return raw === null ? '' : String(raw).trim();
}

/** Shared editor for a new trip and an existing one. Existing trips carry expected_version so the API can reject a stale write. */
export function TripForm({ trip, onDone }: { trip?: Trip; onDone?: () => void }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { data: vehicles = [] } = useQuery(vehiclesQuery);
  const { data: customers = [] } = useQuery(customersQuery);
  const { data: projects = [] } = useQuery(projectsQuery);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const fields = new FormData(event.currentTarget);

    const vehicleId = textValue(fields, 'vehicle_id');
    const startAt = textValue(fields, 'start_at');
    const endAt = textValue(fields, 'end_at');
    const classification = textValue(fields, 'classification') as Classification;
    const customerId = textValue(fields, 'customer_id');
    const projectId = textValue(fields, 'project_id');
    const corrected = numberValue(fields, 'corrected_distance_km');
    const startOdometer = numberValue(fields, 'start_odometer');
    const endOdometer = numberValue(fields, 'end_odometer');

    if (!vehicleId || !startAt) {
      setError('Kies een voertuig en vul de starttijd in.');
      setBusy(false);
      return;
    }

    const payload = {
      ...(trip ? { id: trip.id, expected_version: trip.expected_version } : {}),
      vehicle_id: vehicleId,
      classification,
      business_purpose: textValue(fields, 'business_purpose'),
      start_at: new Date(startAt).toISOString(),
      ...(endAt ? { end_at: new Date(endAt).toISOString() } : {}),
      start_location: textValue(fields, 'start_location'),
      end_location: textValue(fields, 'end_location'),
      gps_distance_km: numberValue(fields, 'gps_distance_km') ?? 0,
      ...(corrected !== null ? { corrected_distance_km: corrected } : {}),
      ...(startOdometer !== null ? { start_odometer: startOdometer } : {}),
      ...(endOdometer !== null ? { end_odometer: endOdometer } : {}),
      ...(customerId ? { customer_id: customerId } : { customer_id: null }),
      ...(projectId ? { project_id: projectId } : { project_id: null }),
      notes: textValue(fields, 'notes'),
    };

    const result = await saveTripFn({ data: payload });
    setBusy(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    await queryClient.invalidateQueries({ queryKey: ['ritora'] });
    onDone?.();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="form-grid">
        <label className="form-field">
          Voertuig
          <select name="vehicle_id" defaultValue={trip?.vehicle_id ?? ''} required>
            <option value="" disabled>
              Kies een voertuig
            </option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.name}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Classificatie
          <select name="classification" defaultValue={trip?.classification ?? 'unclassified'}>
            {CLASSIFICATIONS.map((value) => (
              <option key={value} value={value}>
                {classificationLabel(value)}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Vertrek
          <input name="start_at" type="datetime-local" defaultValue={trip ? toLocalInput(trip.start_at) : ''} required />
        </label>
        <label className="form-field">
          Aankomst
          <input name="end_at" type="datetime-local" defaultValue={trip?.end_at ? toLocalInput(trip.end_at) : ''} />
        </label>
        <label className="form-field">
          Vertreklocatie
          <input name="start_location" defaultValue={trip?.start_location ?? ''} placeholder="Adres of plaats" />
        </label>
        <label className="form-field">
          Bestemming
          <input name="end_location" defaultValue={trip?.end_location ?? ''} placeholder="Adres of plaats" />
        </label>
        <label className="form-field">
          GPS-afstand (km)
          <input name="gps_distance_km" type="number" min="0" step="0.1" defaultValue={trip?.gps_distance_km ?? 0} />
        </label>
        <label className="form-field">
          Gecorrigeerde afstand (km)
          <input name="corrected_distance_km" type="number" min="0" step="0.1" defaultValue={trip?.corrected_distance_km ?? ''} placeholder="leeg = GPS" />
        </label>
        <label className="form-field">
          Kilometerstand begin
          <input name="start_odometer" type="number" min="0" step="0.1" defaultValue={trip?.start_odometer ?? ''} />
        </label>
        <label className="form-field">
          Kilometerstand eind
          <input name="end_odometer" type="number" min="0" step="0.1" defaultValue={trip?.end_odometer ?? ''} />
        </label>
        <label className="form-field">
          Klant
          <select name="customer_id" defaultValue={trip?.customer_id ?? ''}>
            <option value="">Geen klant</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Project
          <select name="project_id" defaultValue={trip?.project_id ?? ''}>
            <option value="">Geen project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field full">
          Zakelijk doel
          <input name="business_purpose" defaultValue={trip?.business_purpose ?? ''} placeholder="Bijvoorbeeld klantagezoek in Utrecht" />
        </label>
        <label className="form-field full">
          Notities
          <textarea name="notes" defaultValue={trip?.notes ?? ''} />
        </label>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-submit">
        <Button disabled={busy} type="submit">
          {busy ? 'Opslaan…' : trip ? 'Wijzigingen opslaan' : 'Rit opslaan'}
        </Button>
      </div>
    </form>
  );
}

function toLocalInput(value: string): string {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
