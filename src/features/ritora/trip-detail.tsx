import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Clock, Route as RouteIcon, Trash2 } from 'lucide-react';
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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { auditSummary, classificationLabel, defaultTripSearch, formatDate, formatDateTime, formatKm, formatTime, formatWholeKm, tripDistance, tripSplit } from '@/lib/ritora/contract';
import { classifyTripFn, deleteTripFn } from './api.functions';
import { PageHeading } from './shell';
import { TripForm } from './trip-form';
import { StayList, StaySummary } from './location-stays';
import type { LocationStay, Trip } from '@/lib/ritora/types';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="detail-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function show(value: number | null): string {
  return value === null ? '—' : `${formatKm(value)} km`;
}

/** An odometer is read in whole kilometres, so it never shows "310.000,0". */
function showOdometer(value: number | null): string {
  return value === null ? '—' : `${formatWholeKm(value)} km`;
}

export function TripDetailPage({ trip, stays }: { trip: Trip; stays: LocationStay[] }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const split = tripSplit(trip);

  async function classify(value: 'business' | 'private') {
    setBusy(true);
    setError('');
    const result = await classifyTripFn({
      data: { id: trip.id, classification: value, expected_version: trip.version },
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['ritora'] });
  }

  async function remove() {
    setBusy(true);
    setError('');
    const result = await deleteTripFn({ data: { id: trip.id } }).catch(() => null);
    if (!result || !result.ok) {
      setBusy(false);
      setError(result ? result.message : 'De rit is niet verwijderd: er is geen verbinding. Controleer je internet en probeer het opnieuw.');
      return;
    }
    // Leave the page first: the trip no longer exists, so reloading it here would only show an error.
    await navigate({ to: '/ritten', search: defaultTripSearch });
    queryClient.removeQueries({ queryKey: ['ritora', 'trip', trip.id] });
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
            <span className={`tag ${trip.classification === 'business' ? 'tag-green' : trip.classification === 'pending' ? 'tag-peach' : 'tag-sky'}`}>
              {classificationLabel(trip.classification)}
            </span>
          </div>
          <div className="trip-body">
            <div className="detail-grid">
              <Row label="Vertrek" value={formatDateTime(trip.started_at)} />
              <Row label="Aankomst" value={formatDateTime(trip.ended_at)} />
              <Row label="Vertreklocatie" value={trip.origin_address || '—'} />
              <Row label="Bestemming" value={trip.destination_address || '—'} />
              <Row label="GPS-afstand" value={show(trip.gps_distance_kilometers)} />
              <Row label="Gecorrigeerde afstand" value={show(trip.corrected_distance_kilometers)} />
              <Row label="Kilometerstand begin" value={showOdometer(trip.odometer_start)} />
              <Row label="Kilometerstand eind" value={showOdometer(trip.odometer_end)} />
              <Row label="Telt mee voor de administratie" value={`${formatKm(tripDistance(trip))} km`} />
              <Row label="Zakelijk doel" value={trip.business_purpose || '—'} />
              <Row label="Zakelijke kilometers" value={show(split.business)} />
              <Row label="Privékilometers" value={show(split.private)} />
              <Row label="Reden van de omweg" value={trip.detour_reason || '—'} />
              <Row label="Manier van vastleggen" value={trip.detection_method || '—'} />
              <Row label="Versie" value={String(trip.version)} />
            </div>

            {trip.classification === 'pending' && (
              <div className="trip-actions">
                <Button disabled={busy} onClick={() => void classify('business')}>
                  Als zakelijk classificeren
                </Button>
                <Button variant="outline" disabled={busy} onClick={() => void classify('private')}>
                  Privé
                </Button>
                <span className="text-xs text-muted-foreground self-center">
                  Voor een gemengde rit vul je de zakelijke en privékilometers in bij &ldquo;Rit bewerken&rdquo; hieronder.
                </span>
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
          {trip.audit_entries.length > 0 ? (
            <div className="trip-body">
              {trip.audit_entries.map((entry, index) => (
                <div className="vehicle-detail" key={index}>
                  <span>{auditSummary(entry)}</span>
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

      <section className="panel activity-panel" aria-label="Tijd op locatie">
        <div className="panel-header">
          <div className="panel-heading">
            <Clock />
            Tijd op locatie
          </div>
          <StaySummary stays={stays} />
        </div>
        {stays.length > 0 ? (
          <StayList stays={stays} />
        ) : (
          <div className="empty-state">
            <Clock />
            <strong>Geen locatiebezoeken ontvangen voor deze rit</strong>
            De iPhone-app stuurt locatiebezoeken pas mee na een update van de app. Een lege lijst betekent niet dat je nergens bent gestopt.
          </div>
        )}
        <div className="trip-bottom">Tijd op locatie staat los van de rijtijd en wordt niet uit pauzes tussen ritten afgeleid.</div>
      </section>

      <section className="panel activity-panel">
        <div className="panel-header">
          <div className="panel-heading">
            <RouteIcon />
            Rit bewerken
          </div>
          <span className="tag">versie {trip.version}</span>
        </div>
        <div className="trip-body">
          <TripForm trip={trip} />
        </div>
      </section>

      <section className="panel activity-panel" aria-label="Rit verwijderen">
        <div className="panel-header">
          <div className="panel-heading">
            <Trash2 />
            Rit verwijderen
          </div>
        </div>
        <div className="trip-body">
          <p className="text-xs text-muted-foreground">
            De rit verdwijnt uit de lijst, de totalen en de rapporten, samen met de route en de tijd op locatie. Dit kan niet ongedaan worden gemaakt.
          </p>
          <div className="mt-4">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" disabled={busy}>
                  <Trash2 className="mr-2 size-4" />
                  Rit verwijderen
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Deze rit definitief verwijderen?</AlertDialogTitle>
                  <AlertDialogDescription>
                    De rit van {formatDateTime(trip.started_at)} ({formatKm(tripDistance(trip))} km) wordt verwijderd, inclusief route en tijd op locatie. Je kunt dit niet
                    terugdraaien en de rit kan daarna niet opnieuw worden opgeslagen.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuleren</AlertDialogCancel>
                  <AlertDialogAction onClick={() => void remove()}>Ja, verwijder de rit</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </section>
    </>
  );
}
