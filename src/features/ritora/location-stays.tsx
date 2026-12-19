import { getRouteApi, Link } from "@tanstack/react-router";
import type { FormEvent } from "react";
import {
  dailyLocationTotals,
  filterWorkVisits,
  locationName,
  shiftWorkDate,
  workDate,
  workDayVisits,
  workMidnight,
  type LocationTimeState,
} from "@/lib/ritora/location-time";
import { ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatTime,
  monthLabel,
  shiftMonth,
  stayTotals,
} from "@/lib/ritora/contract";
import { PageHeading } from "./shell";
import type { LocationStay, LocationStayMonth } from "@/lib/ritora/types";

const coordinates = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 5,
  maximumFractionDigits: 5,
});

/** Arrival and departure; the date of the departure is only repeated when it differs. */
function period(stay: LocationStay): string {
  if (!stay.departed_at)
    return `Arrival ${formatDateTime(stay.arrived_at)} · departure not received yet`;
  const sameDay = formatDate(stay.arrived_at) === formatDate(stay.departed_at);
  return `${formatDateTime(stay.arrived_at)} – ${sameDay ? formatTime(stay.departed_at) : formatDateTime(stay.departed_at)}`;
}

export function StaySummary({ stays }: { stays: readonly LocationStay[] }) {
  const totals = stayTotals(stays);
  if (stays.length === 0) return <span className="tag">No visits</span>;
  return (
    <span className="tag tag-green" data-testid="stay-total">
      {totals.closed > 0 ? formatDuration(totals.seconds) : "No departure known yet"}
      {totals.open > 0 && totals.closed > 0 ? ` · ${totals.open} open` : ""}
    </span>
  );
}

export function StayList({
  stays,
  linkToTrip = false,
}: {
  stays: readonly LocationStay[];
  linkToTrip?: boolean;
}) {
  return (
    <div>
      {stays.map((stay) => (
        <div className="stay-row" key={stay.id} data-testid="stay-row">
          <div className="stay-place">
            {stay.address ?? "Address not determined"}
            {!stay.address && (
              <small>
                {coordinates.format(stay.latitude)}, {coordinates.format(stay.longitude)}
              </small>
            )}
          </div>
          <div className="stay-duration">
            {stay.duration_seconds === null ? (
              <span className="tag tag-peach">Open</span>
            ) : (
              formatDuration(stay.duration_seconds)
            )}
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

const locationRoute = getRouteApi("/_authenticated/time-on-location");
const decimalHours = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function LocationTimePage({
  month,
  state,
}: {
  month: LocationStayMonth;
  state: LocationTimeState & { year: number; month: number };
}) {
  const navigate = locationRoute.useNavigate();
  const label = monthLabel(state.year, state.month);
  const previous = shiftMonth(state.year, state.month, -1);
  const next = shiftMonth(state.year, state.month, 1);
  const firstDay = `${state.year}-${String(state.month).padStart(2, "0")}-01`;
  const lastDay = new Date(Date.UTC(state.year, state.month, 0)).toISOString().slice(0, 10);
  const allVisits = workDayVisits(month.items, state.year, state.month);
  const visits = filterWorkVisits(allVisits, state);
  const groups = dailyLocationTotals(visits);
  const locations = [...new Set(allVisits.map((visit) => visit.location))].sort();
  const seconds = visits.reduce((total, visit) => total + (visit.seconds ?? 0), 0);
  const completedIds = new Set(
    visits.filter((visit) => visit.seconds !== null).map((visit) => visit.stay.id),
  );
  const openIds = new Set(
    visits.filter((visit) => visit.seconds === null).map((visit) => visit.stay.id),
  );
  const hasFilters = Boolean(state.from || state.until || state.location || state.status !== "all");
  const invalidRange = Boolean(state.from && state.until && state.from > state.until);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void navigate({
      search: {
        ...state,
        from: String(form.get("from") ?? ""),
        until: String(form.get("until") ?? ""),
        location: String(form.get("location") ?? ""),
        status: String(form.get("status") ?? "all"),
      },
    });
  }

  function quickDay(offset: number) {
    const day = shiftWorkDate(workDate(new Date()), offset);
    void navigate({
      search: {
        ...state,
        year: Number(day.slice(0, 4)),
        month: Number(day.slice(5, 7)),
        from: day,
        until: day,
      },
    });
  }

  return (
    <>
      <PageHeading
        title="Time on location"
        subtitle="Find your recorded work hours by day and location when preparing an invoice."
        action={
          <div className="month-switch">
            <Link
              to="/time-on-location"
              search={{ ...state, ...previous, from: "", until: "" }}
              aria-label="Previous month"
            >
              <Button variant="outline" size="icon">
                <ChevronLeft className="size-4" />
              </Button>
            </Link>
            <span>{label}</span>
            <Link
              to="/time-on-location"
              search={{ ...state, ...next, from: "", until: "" }}
              aria-label="Next month"
            >
              <Button variant="outline" size="icon">
                <ChevronRight className="size-4" />
              </Button>
            </Link>
          </div>
        }
      />
      <div className="connection-bar ok" role="note">
        Work locations only. Private, mixed and unclassified trips are not included.
      </div>

      <section className="panel p-5 my-5" aria-label="Filter location visits">
        <div className="flex flex-wrap gap-2 mb-4">
          <Button variant="outline" size="sm" onClick={() => quickDay(0)}>
            Today
          </Button>
          <Button variant="outline" size="sm" onClick={() => quickDay(-1)}>
            Yesterday
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const today = workDate(new Date());
              void navigate({
                search: {
                  ...state,
                  year: Number(today.slice(0, 4)),
                  month: Number(today.slice(5, 7)),
                  from: "",
                  until: "",
                },
              });
            }}
          >
            This month
          </Button>
        </div>
        <form key={JSON.stringify(state)} onSubmit={apply} className="filter-bar">
          <label className="form-field flex-1">
            From date
            <input name="from" type="date" min={firstDay} max={lastDay} defaultValue={state.from} />
          </label>
          <label className="form-field flex-1">
            To date
            <input
              name="until"
              type="date"
              min={firstDay}
              max={lastDay}
              defaultValue={state.until}
            />
          </label>
          <label className="form-field flex-1 min-w-0">
            Work location
            <select name="location" defaultValue={state.location} className="max-w-full">
              <option value="">All work locations</option>
              {state.location && !locations.includes(state.location) && (
                <option value={state.location}>{state.location}</option>
              )}
              {locations.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field flex-1">
            Visit status
            <select name="status" defaultValue={state.status}>
              <option value="all">All visits</option>
              <option value="completed">Completed visits</option>
              <option value="open">Open visits</option>
            </select>
          </label>
          <Button type="submit">Apply filters</Button>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              void navigate({
                search: {
                  year: state.year,
                  month: state.month,
                  from: "",
                  until: "",
                  location: "",
                  status: "all",
                },
              })
            }
          >
            Reset filters
          </Button>
        </form>
        <p className="subtitle">
          Choose a single day by using the same From and To date. Date ranges stay within the
          selected month. Times use Europe/Amsterdam.
        </p>
      </section>
      {invalidRange && (
        <div className="conflict-note" role="alert">
          The To date must be on or after the From date.
        </div>
      )}
      {!month.complete && (
        <div className="conflict-note" role="alert">
          Not all visits could be loaded. These totals are incomplete; do not use them as a final
          invoice total.
        </div>
      )}

      <div className="metrics">
        <div className="metric">
          <div className="metric-top">
            <span>Recorded work time</span>
            <Clock />
          </div>
          <div className="metric-value" data-testid="month-total">
            {completedIds.size ? formatDuration(seconds) : "—"}
          </div>
          <div className="metric-foot" data-testid="decimal-hours">
            {completedIds.size
              ? `${decimalHours.format(seconds / 3600)} decimal hours · ${month.complete ? "matching your filters" : "incomplete total"}`
              : "No completed visits in this selection"}
          </div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Visits</span>
            <MapPin />
          </div>
          <div className="metric-value">{new Set(visits.map((visit) => visit.stay.id)).size}</div>
          <div className="metric-foot">
            {completedIds.size} completed visits · matching your filters
          </div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Open</span>
            <Clock />
          </div>
          <div className="metric-value">{openIds.size}</div>
          <div className="metric-foot">without a departure time; not counted in the total</div>
        </div>
      </div>

      <section className="panel" aria-label="Daily work hours">
        <div className="panel-header">
          <div className="panel-heading">
            <Clock />
            Daily work hours
          </div>
          <span className="tag">{label}</span>
        </div>
        {groups.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Work location</th>
                  <th>Recorded time</th>
                  <th>Decimal hours</th>
                  <th>Visits</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((group) => (
                  <tr
                    key={JSON.stringify([group.day, group.location])}
                    data-testid="daily-hours-row"
                  >
                    <td>
                      <Link
                        to="/time-on-location"
                        search={{ ...state, from: group.day, until: group.day }}
                      >
                        {formatDate(new Date(`${group.day}T12:00:00Z`).toISOString())}
                      </Link>
                    </td>
                    <td className="max-w-80 whitespace-normal!">{group.location}</td>
                    <td>{group.completed ? formatDuration(group.seconds) : "—"}</td>
                    <td>{group.completed ? decimalHours.format(group.seconds / 3600) : "—"}</td>
                    <td>
                      {group.completed} completed
                      {group.open > 0 && <small>{group.open} open · not counted</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <MapPin />
            <strong>
              {hasFilters
                ? "No visits match your filters"
                : `No business location visits received in ${label}`}
            </strong>
            <p>
              {hasFilters
                ? "Try another date, work location or visit status."
                : "The iPhone app only sends location visits after an update of the app."}
            </p>
            <p>No known time is shown as —, not zero work hours.</p>
          </div>
        )}
        <div className="trip-bottom">
          Recorded time is not automatically billable. Open visits and driving time are excluded.
          Visits crossing midnight are split over the actual days.
        </div>
      </section>

      {visits.length > 0 && (
        <section className="panel activity-panel" aria-label="Location visits">
          <div className="panel-header">
            <div className="panel-heading">
              <MapPin />
              Location visits
            </div>
            <span className="tag">Filtered selection</span>
          </div>
          {visits.map((visit) => {
            const start = Math.max(Date.parse(visit.stay.arrived_at), workMidnight(visit.day));
            const end = visit.stay.departed_at
              ? Math.min(
                  Date.parse(visit.stay.departed_at),
                  workMidnight(shiftWorkDate(visit.day, 1)),
                )
              : null;
            return (
              <div
                className="stay-row"
                key={`${visit.day}-${visit.stay.id}`}
                data-testid="stay-row"
              >
                <div className="stay-place">{locationName(visit.stay)}</div>
                <div className="stay-duration">
                  {visit.seconds === null ? (
                    <span className="tag tag-peach">Open</span>
                  ) : (
                    formatDuration(visit.seconds)
                  )}
                </div>
                <div className="stay-times">
                  {formatDateTime(new Date(start).toISOString())}
                  {end === null
                    ? " · departure not received yet"
                    : ` – ${formatDateTime(new Date(end).toISOString())}`}
                  <Link to="/trips/$tripId" params={{ tripId: visit.stay.trip_id }}>
                    View trip
                  </Link>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
