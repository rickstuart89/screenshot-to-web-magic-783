import { useState } from 'react';
import { allowsLocationStays } from '@/lib/ritora/backend/schemas';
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
import { auditSummary, classificationLabel, defaultTripSearch, detectionMethodLabel, formatDate, formatDateTime, formatDistance, formatTime, formatWholeDistance, tripDistance, tripSplit } from '@/lib/ritora/contract';
import { classifyTripFn, deleteTripFn } from './api.functions';
import { useDistanceUnit } from './distance-unit';
import { PageHeading } from './shell';
import { TripForm } from './trip-form';
import { StayList, StaySummary } from './location-stays';
import type { DistanceUnit, LocationStay, Trip } from '@/lib/ritora/types';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="detail-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function show(value: number | null, unit: DistanceUnit): string {
  return value === null ? '—' : `${formatDistance(value, unit)} ${unit}`;
}

/** Odometer readings stay whole in either display unit. */
function showOdometer(value: number | null, unit: DistanceUnit): string {
  return value === null ? '—' : `${formatWholeDistance(value, unit)} ${unit}`;
}

export function TripDetailPage({ trip, stays }: { trip: Trip; stays: LocationStay[] }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const split = tripSplit(trip);
  const unit = useDistanceUnit();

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
      setError(result ? result.message : 'The trip was not deleted: there is no connection. Check your internet and try again.');
      return;
    }
    // Leave the page first: the trip no longer exists, so reloading it here would only show an error.
    await navigate({ to: '/trips', search: defaultTripSearch });
    queryClient.removeQueries({ queryKey: ['ritora', 'trip', trip.id] });
    await queryClient.invalidateQueries({ queryKey: ['ritora'] });
  }

  return (
    <>
      <PageHeading
        title="Trip details"
        subtitle="Departure, arrival, distances and odometer readings are shown separately."
        action={
          <Link to="/trips" search={defaultTripSearch}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 size-4" />
              Back to trips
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
              Recorded data
            </div>
            <span className={`tag ${trip.classification === 'business' ? 'tag-green' : trip.classification === 'pending' ? 'tag-peach' : 'tag-sky'}`}>
              {classificationLabel(trip.classification)}
            </span>
          </div>
          <div className="trip-body">
            <div className="detail-grid">
              <Row label="Departure" value={formatDateTime(trip.started_at)} />
              <Row label="Arrival" value={formatDateTime(trip.ended_at)} />
              <Row label="Starting point" value={trip.origin_address || '—'} />
              <Row label="Destination" value={trip.destination_address || '—'} />
              <Row label="GPS distance" value={show(trip.gps_distance_kilometers, unit)} />
              <Row label="Corrected distance" value={show(trip.corrected_distance_kilometers, unit)} />
              <Row label="Opening odometer" value={showOdometer(trip.odometer_start, unit)} />
              <Row label="Closing odometer" value={showOdometer(trip.odometer_end, unit)} />
              <Row label="Counts for the administration" value={`${formatDistance(tripDistance(trip), unit)} ${unit}`} />
              <Row label="Business purpose" value={trip.business_purpose || '—'} />
              <Row label="Business distance" value={show(split.business, unit)} />
              <Row label="Private distance" value={show(split.private, unit)} />
              <Row label="Detour reason" value={trip.detour_reason || '—'} />
              <Row label="How it was recorded" value={trip.detection_method ? detectionMethodLabel(trip.detection_method) : '—'} />
              <Row label="Version" value={String(trip.version)} />
            </div>

            {trip.classification === 'pending' && (
              <div className="trip-actions">
                <Button disabled={busy} onClick={() => void classify('business')}>
                  Classify as business
                </Button>
                <Button variant="outline" disabled={busy} onClick={() => void classify('private')}>
                  Private
                </Button>
                <span className="text-xs text-muted-foreground self-center">
                  For a mixed trip you enter the business and private distances under &ldquo;Edit trip&rdquo; below.
                </span>
              </div>
            )}
          </div>
          <div className="trip-bottom">
            <RouteIcon className="size-3" />
            Trip {trip.id} · created on {formatDate(trip.created_at)} at {formatTime(trip.created_at)}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div className="panel-heading">
              <RouteIcon />
              History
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
              <strong>No history yet</strong>
              The API does not send a change history for this trip yet.
            </div>
          )}
        </section>
      </div>

      {allowsLocationStays(trip.classification) && <section className="panel activity-panel" aria-label="Time on location">
        <div className="panel-header">
          <div className="panel-heading">
            <Clock />
            Time on location
          </div>
          <StaySummary stays={stays} />
        </div>
        {stays.length > 0 ? (
          <StayList stays={stays} />
        ) : (
          <div className="empty-state">
            <Clock />
            <strong>No location visits received for this trip</strong>
            The iPhone app only sends location visits after an update of the app. An empty list does not mean you never stopped anywhere.
          </div>
        )}
        <div className="trip-bottom">Time on location is for business trips only, separate from driving time.</div>
      </section>}

      <section className="panel activity-panel">
        <div className="panel-header">
          <div className="panel-heading">
            <RouteIcon />
            Edit trip
          </div>
          <span className="tag">version {trip.version}</span>
        </div>
        <div className="trip-body">
          <TripForm trip={trip} />
        </div>
      </section>

      <section className="panel activity-panel" aria-label="Delete trip">
        <div className="panel-header">
          <div className="panel-heading">
            <Trash2 />
            Delete trip
          </div>
        </div>
        <div className="trip-body">
          <p className="text-xs text-muted-foreground">
            The trip disappears from the list, the totals and the reports, together with the route and the time on location. This cannot be undone.
          </p>
          <div className="mt-4">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" disabled={busy}>
                  <Trash2 className="mr-2 size-4" />
                  Delete trip
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this trip for good?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The trip of {formatDateTime(trip.started_at)} ({formatDistance(tripDistance(trip), unit)} {unit}) will be deleted, including its route and time on location. You cannot
                    undo this, and the trip cannot be stored again afterwards.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => void remove()}>Yes, delete the trip</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </section>
    </>
  );
}
