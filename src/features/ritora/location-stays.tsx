import { Link } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate, formatDateTime, formatDuration, formatTime, monthLabel, shiftMonth, stayTotals } from '@/lib/ritora/contract';
import { PageHeading } from './shell';
import type { LocationStay, LocationStayMonth } from '@/lib/ritora/types';

const coordinates = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 5, maximumFractionDigits: 5 });

/** Arrival and departure; the date of the departure is only repeated when it differs. */
function period(stay: LocationStay): string {
  if (!stay.departed_at) return `Arrival ${formatDateTime(stay.arrived_at)} · departure not received yet`;
  const sameDay = formatDate(stay.arrived_at) === formatDate(stay.departed_at);
  return `${formatDateTime(stay.arrived_at)} – ${sameDay ? formatTime(stay.departed_at) : formatDateTime(stay.departed_at)}`;
}

export function StaySummary({ stays }: { stays: readonly LocationStay[] }) {
  const totals = stayTotals(stays);
  if (stays.length === 0) return <span className="tag">No visits</span>;
  return (
    <span className="tag tag-green" data-testid="stay-total">
      {totals.closed > 0 ? formatDuration(totals.seconds) : 'No departure known yet'}
      {totals.open > 0 && totals.closed > 0 ? ` · ${totals.open} open` : ''}
    </span>
  );
}

export function StayList({ stays, linkToTrip = false }: { stays: readonly LocationStay[]; linkToTrip?: boolean }) {
  return (
    <div>
      {stays.map((stay) => (
        <div className="stay-row" key={stay.id} data-testid="stay-row">
          <div className="stay-place">
            {stay.address ?? 'Address not determined'}
            {!stay.address && (
              <small>
                {coordinates.format(stay.latitude)}, {coordinates.format(stay.longitude)}
              </small>
            )}
          </div>
          <div className="stay-duration">
            {stay.duration_seconds === null ? <span className="tag tag-peach">Open</span> : formatDuration(stay.duration_seconds)}
          </div>
          <div className="stay-times">
            {period(stay)}
            {linkToTrip && (
              <Link to="/trips/$tripId" params={{ tripId: stay.trip_id }}>
                View trip
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function LocationTimePage({ month, state }: { month: LocationStayMonth; state: { year: number; month: number } }) {
  const totals = stayTotals(month.items);
  const label = monthLabel(state.year, state.month);
  const previous = shiftMonth(state.year, state.month, -1);
  const next = shiftMonth(state.year, state.month, 1);
  const hasStays = month.items.length > 0;

  return (
    <>
      <PageHeading
        title="Time on location"
        subtitle="Time spent at work locations for business trips only, separate from driving time."
        action={
          <div className="month-switch">
            <Link to="/time-on-location" search={previous} aria-label="Previous month">
              <Button variant="outline" size="icon">
                <ChevronLeft className="size-4" />
              </Button>
            </Link>
            <span>{label}</span>
            <Link to="/time-on-location" search={next} aria-label="Next month">
              <Button variant="outline" size="icon">
                <ChevronRight className="size-4" />
              </Button>
            </Link>
          </div>
        }
      />

      <div className="connection-bar ok" role="note">Work locations only. Private, mixed and unclassified trips are not included.</div>

      {!month.complete && (
        <div className="conflict-note" role="alert">
          Not all visits of this month could be loaded. The total below is therefore incomplete.
        </div>
      )}

      {hasStays && (
        <div className="metrics">
          <div className="metric">
            <div className="metric-top">
              <span>Time on location</span>
              <Clock />
            </div>
            <div className="metric-value" data-testid="month-total">
              {totals.closed > 0 ? formatDuration(totals.seconds) : '—'}
            </div>
            <div className="metric-foot">{totals.closed === 1 ? '1 completed visit' : `${totals.closed} completed visits`}</div>
          </div>
          <div className="metric">
            <div className="metric-top">
              <span>Visits</span>
              <MapPin />
            </div>
            <div className="metric-value">{month.items.length}</div>
            <div className="metric-foot">in {label}</div>
          </div>
          <div className="metric">
            <div className="metric-top">
              <span>Open</span>
              <Clock />
            </div>
            <div className="metric-value">{totals.open}</div>
            <div className="metric-foot">without a departure time; not counted in the total</div>
          </div>
        </div>
      )}

      <section className="panel activity-panel" aria-label="Location visits">
        <div className="panel-header">
          <div className="panel-heading">
            <Clock />
            Location visits
          </div>
          <span className="tag">{label}</span>
        </div>
        {hasStays ? (
          <StayList stays={month.items} linkToTrip />
        ) : (
          <div className="empty-state">
            <MapPin />
            <strong>No business location visits received in {label}</strong>
            <p>The iPhone app only sends location visits after an update of the app.</p>
            <p>No total is shown therefore. An empty list does not mean you spent zero hours at work locations.</p>
          </div>
        )}
        <div className="trip-bottom">Driving time does not count as time on location. Pauses between trips are not filled in as location visits.</div>
      </section>
    </>
  );
}
