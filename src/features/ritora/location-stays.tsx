import { Link } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate, formatDateTime, formatDuration, formatTime, monthLabel, shiftMonth, stayTotals } from '@/lib/ritora/contract';
import { PageHeading } from './shell';
import type { LocationStay, LocationStayMonth } from '@/lib/ritora/types';

const coordinates = new Intl.NumberFormat('nl-NL', { minimumFractionDigits: 5, maximumFractionDigits: 5 });

/** Arrival and departure; the date of the departure is only repeated when it differs. */
function period(stay: LocationStay): string {
  if (!stay.departed_at) return `Aankomst ${formatDateTime(stay.arrived_at)} · vertrek nog niet ontvangen`;
  const sameDay = formatDate(stay.arrived_at) === formatDate(stay.departed_at);
  return `${formatDateTime(stay.arrived_at)} – ${sameDay ? formatTime(stay.departed_at) : formatDateTime(stay.departed_at)}`;
}

export function StaySummary({ stays }: { stays: readonly LocationStay[] }) {
  const totals = stayTotals(stays);
  if (stays.length === 0) return <span className="tag">Geen bezoeken</span>;
  return (
    <span className="tag tag-green" data-testid="stay-total">
      {totals.closed > 0 ? formatDuration(totals.seconds) : 'Nog geen vertrek bekend'}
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
            {stay.address ?? 'Adres niet bepaald'}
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
              <Link to="/ritten/$tripId" params={{ tripId: stay.trip_id }}>
                Rit bekijken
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
        title="Tijd op locatie"
        subtitle="Hoe lang je op een locatie bent geweest, apart van je rijtijd."
        action={
          <div className="month-switch">
            <Link to="/tijd-op-locatie" search={previous} aria-label="Vorige maand">
              <Button variant="outline" size="icon">
                <ChevronLeft className="size-4" />
              </Button>
            </Link>
            <span>{label}</span>
            <Link to="/tijd-op-locatie" search={next} aria-label="Volgende maand">
              <Button variant="outline" size="icon">
                <ChevronRight className="size-4" />
              </Button>
            </Link>
          </div>
        }
      />

      {!month.complete && (
        <div className="conflict-note" role="alert">
          Niet alle bezoeken van deze maand konden worden geladen. Het totaal hieronder is daardoor onvolledig.
        </div>
      )}

      {hasStays && (
        <div className="metrics">
          <div className="metric">
            <div className="metric-top">
              <span>Tijd op locatie</span>
              <Clock />
            </div>
            <div className="metric-value" data-testid="month-total">
              {totals.closed > 0 ? formatDuration(totals.seconds) : '—'}
            </div>
            <div className="metric-foot">{totals.closed === 1 ? '1 afgerond bezoek' : `${totals.closed} afgeronde bezoeken`}</div>
          </div>
          <div className="metric">
            <div className="metric-top">
              <span>Bezoeken</span>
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
            <div className="metric-foot">zonder vertrektijd; tellen niet mee in het totaal</div>
          </div>
        </div>
      )}

      <section className="panel activity-panel" aria-label="Locatiebezoeken">
        <div className="panel-header">
          <div className="panel-heading">
            <Clock />
            Locatiebezoeken
          </div>
          <span className="tag">{label}</span>
        </div>
        {hasStays ? (
          <StayList stays={month.items} linkToTrip />
        ) : (
          <div className="empty-state">
            <MapPin />
            <strong>Geen locatiebezoeken ontvangen in {label}</strong>
            <p>De iPhone-app stuurt locatiebezoeken pas mee na een update van de app.</p>
            <p>Er wordt daarom geen totaal getoond. Een lege lijst betekent niet dat je nul uur op locatie bent geweest.</p>
          </div>
        )}
        <div className="trip-bottom">Rijtijd telt niet mee als tijd op locatie. Pauzes tussen ritten worden niet als locatiebezoek ingevuld.</div>
      </section>
    </>
  );
}
