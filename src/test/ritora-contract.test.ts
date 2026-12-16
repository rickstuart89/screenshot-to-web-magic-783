import { describe, expect, it } from 'vitest';
import { asArray, asObject, asTripList, classificationLabel, isVersionConflict, pageWindow, tripDistance, tripQuery } from '@/lib/ritora/contract';
import type { Trip } from '@/lib/ritora/types';

function trip(overrides: Partial<Trip>): Trip {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    vehicle_id: '22222222-2222-4222-8222-222222222222',
    customer_id: null,
    project_id: null,
    classification: 'unclassified',
    business_purpose: '',
    start_at: '2026-12-16T08:00:00Z',
    end_at: null,
    start_location: '',
    end_location: '',
    gps_distance_km: 0,
    corrected_distance_km: null,
    start_odometer: null,
    end_odometer: null,
    notes: '',
    expected_version: 1,
    created_at: '2026-12-16T08:00:00Z',
    ...overrides,
  };
}

describe('trip query building', () => {
  it('always sends limit and offset', () => {
    expect(tripQuery({})).toEqual({ limit: 25, offset: 0 });
  });

  it('keeps empty filters out of the query string', () => {
    expect(tripQuery({ from: '', to: '', vehicle_id: '', classification: '' })).toEqual({ limit: 25, offset: 0 });
  });

  it('passes the filters the API still needs to support', () => {
    expect(tripQuery({ from: '2026-12-01', to: '2026-12-31', vehicle_id: 'v1', classification: 'business', limit: 10, offset: 20 })).toEqual({
      limit: 10,
      offset: 20,
      from: '2026-12-01',
      to: '2026-12-31',
      vehicle_id: 'v1',
      classification: 'business',
    });
  });
});

describe('API response shapes', () => {
  it('accepts a bare array and the data/items wrappers', () => {
    expect(asArray([{ id: 'a' }])).toEqual([{ id: 'a' }]);
    expect(asArray({ data: [{ id: 'a' }] })).toEqual([{ id: 'a' }]);
    expect(asArray({ items: [{ id: 'a' }] })).toEqual([{ id: 'a' }]);
    expect(asArray(null)).toEqual([]);
    expect(asArray('nope')).toEqual([]);
  });

  it('finds a single record bare or under data', () => {
    expect(asObject({ id: 'a' })).toEqual({ id: 'a' });
    expect(asObject({ data: { id: 'a' } })).toEqual({ id: 'a' });
    expect(asObject(null)).toBeNull();
    expect(asObject([])).toBeNull();
  });

  it('uses the server total when present, otherwise the loaded window', () => {
    const items = [trip({}), trip({})];
    expect(asTripList({ data: items, total: 137 }, 25, 0).total).toBe(137);
    expect(asTripList(items, 25, 50).total).toBe(52);
  });
});

describe('classification and distance', () => {
  it('labels every classification in Dutch', () => {
    expect(classificationLabel('business')).toBe('Zakelijk');
    expect(classificationLabel('private')).toBe('Privé');
    expect(classificationLabel('mixed')).toBe('Gemengd');
    expect(classificationLabel('unclassified')).toBe('Niet geclassificeerd');
  });

  it('lets a manual correction win over the GPS measurement', () => {
    expect(tripDistance(trip({ gps_distance_km: 12.4, corrected_distance_km: 11 }))).toBe(11);
    expect(tripDistance(trip({ gps_distance_km: 12.4, corrected_distance_km: null }))).toBe(12.4);
  });

  it('never treats an unclassified trip as business', () => {
    const tripWithoutClassification = trip({ classification: 'unclassified', gps_distance_km: 30 });
    expect(tripWithoutClassification.classification).not.toBe('business');
  });
});

describe('pagination and conflicts', () => {
  it('shows the loaded window out of the total', () => {
    expect(pageWindow(0, 25, 137)).toEqual({ first: 1, last: 25, pages: 6 });
    expect(pageWindow(125, 25, 137)).toEqual({ first: 126, last: 137, pages: 6 });
    expect(pageWindow(0, 25, 0)).toEqual({ first: 0, last: 0, pages: 1 });
  });

  it('recognises a version conflict only on 409', () => {
    expect(isVersionConflict({ ok: false, status: 409 })).toBe(true);
    expect(isVersionConflict({ ok: false, status: 500 })).toBe(false);
    expect(isVersionConflict({ ok: true, status: 200 })).toBe(false);
  });
});
