import { z } from "zod";
import type { LocationStay } from "./types";

export const locationTimeSearchSchema = z.object({
  year: z.coerce.number().int().optional().catch(undefined),
  month: z.coerce.number().int().optional().catch(undefined),
  from: z.string().default("").catch(""),
  until: z.string().default("").catch(""),
  location: z.string().default("").catch(""),
});
export type LocationTimeState = z.infer<typeof locationTimeSearchSchema>;

/** One day selection also switches to its month; an empty day clears the date range. */
export function selectLocationDay(state: LocationTimeState, day: string): LocationTimeState {
  return {
    ...state,
    ...(day ? { year: Number(day.slice(0, 4)), month: Number(day.slice(5, 7)) } : {}),
    from: day,
    until: day,
  };
}


const localDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Amsterdam",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const workDate = (value: string | Date): string => localDate.format(new Date(value));

export function locationMonth(state: Pick<LocationTimeState, "year" | "month">, now = new Date()) {
  const today = workDate(now);
  return {
    year: Math.max(2000, Math.min(2100, state.year ?? Number(today.slice(0, 4)))),
    month: Math.max(1, Math.min(12, state.month ?? Number(today.slice(5, 7)))),
  };
}

export function shiftWorkDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}

/** Resolve local midnight without assuming that every workday is 24 hours (DST). */
export function workMidnight(date: string): number {
  const utc = Date.parse(`${date}T00:00:00Z`);
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Amsterdam",
    hour: "2-digit",
    hourCycle: "h23",
  });
  const summer = utc - 7200000;
  return hour.format(new Date(summer)) === "00" ? summer : utc - 3600000;
}

export function locationName(stay: LocationStay): string {
  return (
    stay.address?.trim() ||
    `Address not determined (${stay.latitude.toFixed(5)}, ${stay.longitude.toFixed(5)})`
  );
}

export interface WorkDayVisit {
  day: string;
  location: string;
  stay: LocationStay;
  seconds: number | null;
}

/** Clip completed visits to each calendar day; open visits have no known duration. */
export function workDayVisits(
  stays: readonly LocationStay[],
  year: number,
  month: number,
): WorkDayVisit[] {
  const first = `${year}-${String(month).padStart(2, "0")}-01`;
  const next = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  const result: WorkDayVisit[] = [];
  for (let day = first; day < next; day = shiftWorkDate(day, 1)) {
    const start = workMidnight(day);
    const end = workMidnight(shiftWorkDate(day, 1));
    for (const stay of stays) {
      const arrival = Date.parse(stay.arrived_at);
      if (!stay.departed_at || stay.duration_seconds === null) {
        if (arrival >= start && arrival < end)
          result.push({ day, location: locationName(stay), stay, seconds: null });
        continue;
      }
      const departure = Date.parse(stay.departed_at);
      const seconds = Math.max(0, (Math.min(end, departure) - Math.max(start, arrival)) / 1000);
      if (seconds > 0 || (arrival === departure && arrival >= start && arrival < end))
        result.push({ day, location: locationName(stay), stay, seconds });
    }
  }
  return result.sort((a, b) => b.day.localeCompare(a.day) || a.location.localeCompare(b.location));
}

export function filterWorkVisits(
  visits: readonly WorkDayVisit[],
  state: Pick<LocationTimeState, "from" | "until" | "location">,
): WorkDayVisit[] {
  return visits.filter(
    (visit) =>
      (!state.from || visit.day >= state.from) &&
      (!state.until || visit.day <= state.until) &&
      (!state.location || visit.location === state.location),
  );
}

export function dailyLocationTotals(visits: readonly WorkDayVisit[]) {
  const groups = new Map<
    string,
    { day: string; location: string; seconds: number; completed: number; open: number }
  >();
  for (const visit of visits) {
    const key = JSON.stringify([visit.day, visit.location]);
    const group = groups.get(key) ?? {
      day: visit.day,
      location: visit.location,
      seconds: 0,
      completed: 0,
      open: 0,
    };
    if (visit.seconds === null) group.open += 1;
    else {
      group.seconds += visit.seconds;
      group.completed += 1;
    }
    groups.set(key, group);
  }
  return [...groups.values()];
}
