import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Route as RouteIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { classificationLabel, defaultTripSearch, formatDate, formatDateTime, formatKm, formatTime, tripDistance } from '@/lib/ritora/contract';
import { classifyTripFn } from './api.functions';
import { PageHeading } from './shell';
import { TripForm } from './trip-form';
import type { Trip } from '@/lib/ritora/types';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="detail-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function TripDetailPage({ trip }: { trip: Trip }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function classify(value: 'business' | 'private' | 'mixed') {
    setBusy(true);
    setError('');
    const result = await classifyTripFn({
      data: { id: trip.id, classification: value, business_purpose: trip.business_purpose, expected_version: trip.expected_version },
    });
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
        title="Ritdetails"
        subtitle="Vertrek, aankomst, afstanden en kilometerstanden staan apart."
        action={
          <Link to="/ritten" search={defaultTripSearch}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 size-4" />
              Terug naar ritten
            </Button>
          </Link>
        }
      />

      {error && (
        <div className="conflict-note" role="alert">
          {error}
        </div>
      )}

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <div className="panel-heading">
              <RouteIcon />
              Vastgelegde gegevens
            </div>
            <span className={`tag ${trip.classification === 'business' ? 'tag-green' : trip.classification === 'unclassified' ? 'tag-peach' : 'tag-sky'}`}>
              {classificationLabel(trip.classification)}
            </span>
          </div>
          <div className="trip-body">
            <div className="detail-grid">
              <Row label="Vertrek" value={formatDateTime(trip.start_at)} />
              <Row label="Aankomst" value={formatDateTime(trip.end_at)} />
              <Row label="Vertreklocatie" value={trip.start_location || '—'} />
              <Row label="Bestemming" value={trip.end_location || '—'} />
              <Row label="GPS-afstand" value={`${formatKm(trip.gps_distance_km)} km`} />
              <Row label="Gecorrigeerde afstand" value={trip.corrected_distance_km === null || trip.corrected_distance_km === undefined ? '—' : `${formatKm(trip.corrected_distance_km)} km`} />
              <Row label="Kilometerstand begin" value={trip.start_odometer === null || trip.start_odometer === undefined ? '—' : `${formatKm(trip.start_odometer)} km`} />
              <Row label="Kilometerstand eind" value={trip.end_odometer === null || trip.end_odometer === undefined ? '—' : `${formatKm(trip.end_odometer)} km`} />
              <Row label="Telt mee voor de administratie" value={`${formatKm(tripDistance(trip))} km`} />
              <Row label="Zakelijk doel" value={trip.business_purpose || '—'} />
              <Row label="Notities" value={trip.notes || '—'} />
              <Row label="Versie" value={String(trip.expected_version)} />
            </div>

            {trip.classification === 'unclassified' && (
              <div className="trip-actions">
                <Button disabled={busy} onClick={() => void classify('business')}>
                  Als zakelijk classificeren
                </Button>
                <Button variant="outline" disabled={busy} onClick={() => void classify('private')}>
                  Privé
                </Button>
                <Button variant="outline" disabled={busy} onClick={() => void classify('mixed')}>
                  Gemengd
                </Button>
              </div>
            )}
          </div>
          <div className="trip-bottom">
            <RouteIcon className="size-3" />
            Rit {trip.id} · aangemaakt op {formatDate(trip.created_at)} om {formatTime(trip.created_at)}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div className="panel-heading">
              <RouteIcon />
              Geschiedenis
            </div>
          </div>
          {trip.audit_history && trip.audit_history.length > 0 ? (
            <div className="trip-body">
              {trip.audit_history.map((entry) => (
                <div className="vehicle-detail" key={entry.id}>
                  <span>
                    {entry.action}
                    <small className="block text-[10px] text-muted-foreground">
                      {formatDateTime(entry.created_at)}
                      {entry.reason ? ` · ${entry.reason}` : ''}
                    </small>
                  </span>
                  <strong>{entry.actor || '—'}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <RouteIcon />
              <strong>Nog geen geschiedenis</strong>
              De API geeft voor deze rit nog geen wijzigingshistorie mee.
            </div>
          )}
        </section>
      </div>

      <section className="panel activity-panel">
        <div className="panel-header">
          <div className="panel-heading">
            <RouteIcon />
            Rit bewerken
          </div>
          <span className="tag">versie {trip.expected_version}</span>
        </div>
        <div className="trip-body">
          <TripForm trip={trip} />
        </div>
      </section>
    </>
  );
}
