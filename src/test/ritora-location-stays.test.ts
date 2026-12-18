import { describe, expect, it, vi } from 'vitest';
import { listTripStays, putStay } from '@/lib/ritora/backend/stays.server';
import type { Caller } from '@/lib/ritora/backend/supabase.server';
import { allowsLocationStays, integrationKeyAllows, locationStaySchema, stayResponse, staySeconds } from '@/lib/ritora/backend/schemas';
import { formatDuration, monthBounds, shiftMonth, stayTotals } from '@/lib/ritora/contract';
import type { LocationStay } from '@/lib/ritora/types';

const base = { id: 'S1', arrived_at: '2026-12-18T09:00:00Z', latitude: 52.37, longitude: 4.89, client_updated_at: '2026-12-18T09:00:05Z' };
const stay = (duration: number | null): LocationStay => ({
  ...base,
  trip_id: 'T1',
  departed_at: duration === null ? null : new Date(Date.parse(base.arrived_at) + duration * 1000).toISOString(),
  duration_seconds: duration,
  address: null,
  detection_method: null,
  updated_at: base.client_updated_at,
  created_at: base.client_updated_at,
});

describe('location stays', () => {
  it('only explicitly business trips allow location stays', () => {
    expect(allowsLocationStays('business')).toBe(true);
  });
  it.each(['private', 'mixed', 'pending', null, undefined])('excludes %s trips from work locations', (classification) => {
    expect(allowsLocationStays(classification)).toBe(false);
  });
  it('a stay can be stored while the departure is still unknown', () => {
    const parsed = locationStaySchema.parse(base);
    expect(parsed.departed_at ?? null).toBeNull();
    expect(staySeconds(base.arrived_at, null)).toBeNull();
  });

  it('a departure before the arrival is refused', () => {
    expect(locationStaySchema.safeParse({ ...base, departed_at: '2026-12-18T08:59:59Z' }).success).toBe(false);
    expect(locationStaySchema.safeParse({ ...base, departed_at: '2026-12-18T10:35:00Z' }).success).toBe(true);
  });

  it('needs the arrival, the position and the moment of the last change on the phone', () => {
    const { client_updated_at: _changed, ...withoutChange } = base;
    const { latitude: _latitude, ...withoutPosition } = base;
    expect(locationStaySchema.safeParse(withoutChange).success).toBe(false);
    expect(locationStaySchema.safeParse(withoutPosition).success).toBe(false);
    expect(locationStaySchema.safeParse({ ...base, latitude: 91 }).success).toBe(false);
  });

  it('an address that could not be determined is stored as unknown, not as empty text', () => {
    expect(locationStaySchema.parse({ ...base, address: '  ' }).address).toBeNull();
    expect(locationStaySchema.parse(base).address).toBeNull();
    expect(locationStaySchema.parse({ ...base, address: 'Dam 1, Amsterdam' }).address).toBe('Dam 1, Amsterdam');
  });

  it('the duration is the time between arrival and departure', () => {
    expect(staySeconds('2026-12-18T09:00:00Z', '2026-12-18T10:35:00Z')).toBe(5700);
    const row = stayResponse({ user_id: 'u', id: 'S1', arrived_at: '2026-12-18T09:00:00+00:00', departed_at: '2026-12-18T10:35:00+00:00' });
    expect(row['duration_seconds']).toBe(5700);
    expect('user_id' in row).toBe(false);
  });

  it('time on location counts only stays with a departure; open stays add no time', () => {
    expect(stayTotals([stay(5700), stay(null), stay(1500)])).toEqual({ seconds: 7200, closed: 2, open: 1 });
    expect(stayTotals([stay(null)])).toEqual({ seconds: 0, closed: 0, open: 1 });
  });

  it('shows durations in hours and minutes', () => {
    expect(formatDuration(5700)).toBe('1 h 35 min');
    expect(formatDuration(2700)).toBe('45 min');
    expect(formatDuration(7500)).toBe('2 h 05 min');
    expect(formatDuration(20)).toBe('under 1 min');
  });

  it('a month runs from Dutch midnight to Dutch midnight, in winter and summer time', () => {
    expect(monthBounds(2026, 12)).toEqual({ after: '2026-11-30T23:00:00.000Z', before: '2026-12-31T23:00:00.000Z' });
    expect(monthBounds(2026, 7)).toEqual({ after: '2026-06-30T22:00:00.000Z', before: '2026-07-31T22:00:00.000Z' });
    expect(monthBounds(2026, 3)).toEqual({ after: '2026-02-28T23:00:00.000Z', before: '2026-03-31T22:00:00.000Z' });
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });

  it('integration keys get no route to location stays of their own', () => {
    expect(integrationKeyAllows('GET', 'location-stays')).toBe(false);
  });
});


describe('work-only location stay API access', () => {
  it.each(['private', 'mixed', 'pending'])('does not read or store visits for %s trips', async (classification) => {
    const query = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.maybeSingle.mockResolvedValue({ data: { id: 'T1', classification }, error: null });
    const from = vi.fn().mockReturnValue(query);
    const caller = { userId: 'u', db: { from } } as unknown as Caller;
    expect(await listTripStays(caller, 'T1')).toEqual([]);
    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith('ritora_trips');
    from.mockClear();
    await expect(putStay(caller, 'T1', 'S1', locationStaySchema.parse(base))).rejects.toMatchObject({ status: 403 });
    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith('ritora_trips');
  });
});
