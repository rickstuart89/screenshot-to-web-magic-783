import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { CLASSIFICATIONS, classificationLabel, vehicleLabel } from '@/lib/ritora/contract';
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

/** Shared editor for a new trip and an existing one. An existing trip carries its version so the API can reject a stale write. */
export function TripForm({ trip, onDone }: { trip?: Trip; onDone?: () => void }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [classification, setClassification] = useState<Classification>(trip?.classification ?? 'pending');
  const { data: vehicles = [] } = useQuery(vehiclesQuery);
  const { data: customers = [] } = useQuery(customersQuery);
  const { data: projects = [] } = useQuery(projectsQuery);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const fields = new FormData(event.currentTarget);

    const vehicleId = textValue(fields, 'vehicle_id');
    const startedAt = textValue(fields, 'started_at');
    if (!vehicleId || !startedAt) {
      setError('Kies een voertuig en vul de starttijd in.');
      setBusy(false);
      return;
    }

    const endedAt = textValue(fields, 'ended_at');
    const customerId = textValue(fields, 'customer_id');
    const projectId = textValue(fields, 'project_id');
    const purpose = textValue(fields, 'business_purpose');
    const detour = textValue(fields, 'detour_reason');
    const gps = numberValue(fields, 'gps_distance_kilometers');
    const corrected = numberValue(fields, 'corrected_distance_kilometers');
    const odometerStart = numberValue(fields, 'odometer_start');
    const odometerEnd = numberValue(fields, 'odometer_end');
    const businessKm = numberValue(fields, 'business_distance_kilometers');
    const privateKm = numberValue(fields, 'private_distance_kilometers');

    const payload = {
      ...(trip ? { id: trip.id, expected_version: trip.version } : {}),
      vehicle_id: vehicleId,
      classification,
      started_at: new Date(startedAt).toISOString(),
      ...(endedAt ? { ended_at: new Date(endedAt).toISOString() } : {}),
      origin_address: textValue(fields, 'origin_address'),
      destination_address: textValue(fields, 'destination_address'),
      ...(gps !== null ? { gps_distance_kilometers: gps } : {}),
      ...(corrected !== null ? { corrected_distance_kilometers: corrected } : {}),
      ...(odometerStart !== null ? { odometer_start: odometerStart } : {}),
      ...(odometerEnd !== null ? { odometer_end: odometerEnd } : {}),
      customer_id: customerId || null,
      project_id: projectId || null,
      ...(purpose ? { business_purpose: purpose } : {}),
      ...(classification === 'mixed'
        ? { business_distance_kilometers: businessKm, private_distance_kilometers: privateKm, ...(detour ? { detour_reason: detour } : {}) }
        : {}),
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
                {vehicleLabel(vehicle)}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Classificatie
          <select name="classification" value={classification} onChange={(event) => setClassification(event.target.value as Classification)}>
            {CLASSIFICATIONS.map((value) => (
              <option key={value} value={value}>
                {classificationLabel(value)}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Vertrek
          <input name="started_at" type="datetime-local" defaultValue={trip ? toLocalInput(trip.started_at) : ''} required />
        </label>
        <label className="form-field">
          Aankomst
          <input name="ended_at" type="datetime-local" defaultValue={trip?.ended_at ? toLocalInput(trip.ended_at) : ''} />
        </label>
        <label className="form-field">
          Vertreklocatie
          <input name="origin_address" defaultValue={trip?.origin_address ?? ''} placeholder="Adres of plaats" />
        </label>
        <label className="form-field">
          Bestemming
          <input name="destination_address" defaultValue={trip?.destination_address ?? ''} placeholder="Adres of plaats" />
        </label>
        <label className="form-field">
          GPS-afstand (km)
          <input name="gps_distance_kilometers" type="number" min="0" step="0.1" defaultValue={trip?.gps_distance_kilometers ?? ''} placeholder="leeg = onbekend" />
        </label>
        <label className="form-field">
          Gecorrigeerde afstand (km)
          <input name="corrected_distance_kilometers" type="number" min="0" step="0.1" defaultValue={trip?.corrected_distance_kilometers ?? ''} placeholder="leeg = GPS" />
        </label>
        <label className="form-field">
          Kilometerstand begin
          <input name="odometer_start" type="number" min="0" step="0.1" defaultValue={trip?.odometer_start ?? ''} />
        </label>
        <label className="form-field">
          Kilometerstand eind
          <input name="odometer_end" type="number" min="0" step="0.1" defaultValue={trip?.odometer_end ?? ''} />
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
        {classification === 'mixed' && (
          <>
            <label className="form-field">
              Zakelijke kilometers
              <input name="business_distance_kilometers" type="number" min="0" step="0.1" defaultValue={trip?.business_distance_kilometers ?? ''} />
            </label>
            <label className="form-field">
              Privékilometers
              <input name="private_distance_kilometers" type="number" min="0" step="0.1" defaultValue={trip?.private_distance_kilometers ?? ''} />
            </label>
            <label className="form-field full">
              Reden van de omweg
              <input name="detour_reason" defaultValue={trip?.detour_reason ?? ''} placeholder="Bijvoorbeeld omgereden voor een klantbezoek" />
            </label>
          </>
        )}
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
