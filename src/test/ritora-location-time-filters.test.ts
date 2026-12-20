import { describe, expect, it } from "vitest";
import {
  dailyLocationTotals,
  filterWorkVisits,
  locationTimeSearchSchema,
  selectLocationDay,
  workDayVisits,
  workMidnight,
} from "@/lib/ritora/location-time";
import type { LocationStay } from "@/lib/ritora/types";

function stay(id: string, address: string | null, start: string, end: string | null): LocationStay {
  return {
    id,
    address,
    trip_id: "business-trip",
    arrived_at: start,
    departed_at: end,
    duration_seconds: end ? (Date.parse(end) - Date.parse(start)) / 1000 : null,
    latitude: 52.37,
    longitude: 4.89,
    detection_method: null,
    client_updated_at: start,
    created_at: start,
    updated_at: start,
  };
}
const stays = [
  stay("a", "Office A", "2026-12-18T08:00:00Z", "2026-12-18T10:00:00Z"),
  stay("b", "Office A", "2026-12-18T12:00:00Z", "2026-12-18T13:30:00Z"),
  stay("c", "Office B", "2026-12-19T08:00:00Z", "2026-12-19T09:00:00Z"),
  stay("d", "Office A", "2026-12-18T15:00:00Z", null),
];
const filters = { from: "", until: "", location: "" };

describe("location time for invoice preparation", () => {
  it("shows hours at one location on one specific day, adding repeat visits", () => {
    const selected = filterWorkVisits(workDayVisits(stays, 2026, 12), {
      ...filters,
      from: "2026-12-18",
      until: "2026-12-18",
      location: "Office A",
    });
    expect(dailyLocationTotals(selected)).toEqual([
      { day: "2026-12-18", location: "Office A", seconds: 12600, completed: 2, open: 1 },
    ]);
  });
  it("uses inclusive From and To dates", () => {
    expect(
      filterWorkVisits(workDayVisits(stays, 2026, 12), {
        ...filters,
        from: "2026-12-18",
        until: "2026-12-19",
      }),
    ).toHaveLength(4);
    expect(
      filterWorkVisits(workDayVisits(stays, 2026, 12), {
        ...filters,
        from: "2026-12-19",
        until: "2026-12-18",
      }),
    ).toEqual([]);
  });
  it("ignores retired status bookmarks and keeps completed and open visits visible", () => {
    for (const status of ["completed", "open"]) {
      const state = locationTimeSearchSchema.parse({ ...filters, status });
      const selected = filterWorkVisits(workDayVisits(stays, 2026, 12), state);
      expect(selected).toHaveLength(4);
      expect(selected.filter((visit) => visit.seconds === null)).toHaveLength(1);
    }
  });
  it("chooses one day directly, switches its month and retains the work location", () => {
    const state = selectLocationDay({ ...filters, year: 2026, month: 11, location: "Office A" }, "2026-12-18");
    expect(state).toEqual({ year: 2026, month: 12, from: "2026-12-18", until: "2026-12-18", location: "Office A" });
    expect(filterWorkVisits(workDayVisits(stays, state.year ?? 2026, state.month ?? 12), state)).toHaveLength(3);
  });
  it("clears the day without clearing the selected month or location", () => {
    expect(selectLocationDay({ ...filters, year: 2026, month: 12, location: "Office A", from: "2026-12-18", until: "2026-12-18" }, "")).toEqual({ ...filters, year: 2026, month: 12, location: "Office A" });
  });
  it("allocates an overnight visit to the actual workdays instead of the arrival day", () => {
    const visits = workDayVisits(
      [stay("night", "Office A", "2026-12-18T22:00:00Z", "2026-12-19T01:00:00Z")],
      2026,
      12,
    );
    expect(visits.map(({ day, seconds }) => ({ day, seconds }))).toEqual([
      { day: "2026-12-19", seconds: 7200 },
      { day: "2026-12-18", seconds: 3600 },
    ]);
  });
  it("counts only the part inside this month, including a previous-month arrival", () => {
    expect(
      workDayVisits(
        [stay("month", "Office A", "2026-11-30T22:00:00Z", "2026-12-01T01:00:00Z")],
        2026,
        12,
      ).map(({ day, seconds }) => ({ day, seconds })),
    ).toEqual([{ day: "2026-12-01", seconds: 7200 }]);
    expect(
      workDayVisits(
        [stay("end", "Office A", "2026-12-31T22:00:00Z", "2027-01-01T01:00:00Z")],
        2026,
        12,
      )[0]?.seconds,
    ).toBe(3600);
  });
  it("uses actual elapsed time on short and long daylight-saving workdays", () => {
    expect((workMidnight("2026-03-30") - workMidnight("2026-03-29")) / 3600000).toBe(23);
    expect((workMidnight("2026-10-26") - workMidnight("2026-10-25")) / 3600000).toBe(25);
  });
  it("does not merge unknown addresses with different coordinates", () => {
    const a = stay("x", null, "2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z");
    expect(
      dailyLocationTotals(workDayVisits([a, { ...a, id: "y", latitude: 53 }], 2026, 12)),
    ).toHaveLength(2);
  });
  it("accepts bookmarked filters and safely handles invalid month input", () => {
    expect(
      locationTimeSearchSchema.parse({
        year: "2026",
        month: "12",
        ...filters,
        location: "Office A",
      }).location,
    ).toBe("Office A");
    expect(locationTimeSearchSchema.parse({ month: "invalid" }).month).toBeUndefined();
  });
});
