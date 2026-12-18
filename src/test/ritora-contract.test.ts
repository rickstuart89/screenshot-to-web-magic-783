import { describe, expect, it } from 'vitest';
import {
  asArray,
  asObject,
  asReport,
  asTripList,
  auditSummary,
  classificationLabel,
  detectionMethodLabel,
  distanceFromKilometres,
  distanceInputValue,
  distanceToKilometres,
  exclusiveUpperBound,
  formatDistance,
  formatWholeDistance,
  formatWholeKm,
  isVersionConflict,
  tripDistance,
  odometerRunsBackwards,
  tripQuery,
  tripSplit,
  vehicleLabel,
  vehicleMetadataLabel,
  vehicleOdometer,
} from '@/lib/ritora/contract';
import type { Trip, Vehicle } from '@/lib/ritora/types';

function trip(overrides: Partial<Trip>): Trip {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    vehicle_id: '22222222-2222-4222-8222-222222222222',
    started_at: '2026-12-16T08:00:00Z',
    ended_at: null,
    origin_address: '',
    destination_address: '',
    start_latitude: null,
    start_longitude: null,
    start_accuracy_meters: null,
    end_latitude: null,
    end_longitude: null,
    end_accuracy_meters: null,
    gps_distance_kilometers: null,
    corrected_distance_kilometers: null,
    odometer_start: null,
    odometer_end: null,
    classification: 'pending',
    customer_id: null,
    project_id: null,
    business_purpose: null,
    business_distance_kilometers: null,
    private_distance_kilometers: null,
    detour_reason: null,
    detection_method: 'Manual',
    route_points: [],
    audit_entries: [],
    version: 1,
    updated_at: '2026-12-16T08:00:00Z',
    created_at: '2026-12-16T08:00:00Z',
    ...overrides,
  };
}

function vehicle(overrides: Partial<Vehicle>): Vehicle {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    manufacturer: '',
    model_name: '',
    registration_number: '',
    vehicle_type: 'Car',
    fuel_type: 'Electric',
    initial_odometer: null,
    current_odometer: null,
    bluetooth_identifier: null,
    is_default: false,
    created_at: '2026-12-16T08:00:00Z',
    ...overrides,
  };
}

describe('trip query building', () => {
  it('always sends limit and offset', () => {
    expect(tripQuery({})).toEqual({ limit: 25, offset: 0 });
  });

  it('keeps empty filters out of the query string', () => {
    expect(tripQuery({ started_after: '', started_before: '', vehicle_id: '', classification: '' })).toEqual({ limit: 25, offset: 0 });
  });

  it('uses the filter names the contract defines', () => {
    expect(
      tripQuery({
        started_after: '2026-12-01',
        started_before: '2027-01-01',
        vehicle_id: 'v1',
        classification: 'business',
        limit: 10,
        offset: 20,
      }),
    ).toEqual({ limit: 10, offset: 20, started_after: '2026-12-01', started_before: '2027-01-01', vehicle_id: 'v1', classification: 'business' });
  });

  it('sends the picked last day as the day after it, because the bound is exclusive', () => {
    expect(exclusiveUpperBound('2026-12-31')).toBe('2027-01-01');
    expect(exclusiveUpperBound('')).toBe('');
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

  it('reads a report by its period, not by an id', () => {
    const report = {
      period: '2026-12',
      trip_count: 2,
      total_kilometers: 108.4,
      business_kilometers: 90,
      private_kilometers: 0,
      pending_count: 0,
      missing_data_count: 0,
    };
    expect(asReport(report)).toEqual(report);
    expect(asReport({ data: report })).toEqual(report);
    expect(asReport(null)).toBeNull();
    expect(asReport({ id: 'x' })).toBeNull();
  });

  it('drops the look-ahead row and says a next page exists', () => {
    const page = asTripList([trip({}), trip({}), trip({})], 2, 0);
    expect(page.items).toHaveLength(2);
    expect(page.hasMore).toBe(true);
  });

  it('says there is no next page when the look-ahead row is missing', () => {
    const page = asTripList([trip({}), trip({})], 2, 0);
    expect(page.items).toHaveLength(2);
    expect(page.hasMore).toBe(false);
  });
});

describe('classification and distance', () => {
  it('labels every classification in English', () => {
    expect(classificationLabel('business')).toBe('Business');
    expect(classificationLabel('private')).toBe('Private');
    expect(classificationLabel('mixed')).toBe('Mixed');
    expect(classificationLabel('pending')).toBe('Unclassified');
  });

  it('shows older Dutch detection methods in English without changing the stored value', () => {
    expect(detectionMethodLabel('Handmatig')).toBe('Manual');
    expect(detectionMethodLabel('Automatisch')).toBe('Automatic');
    expect(detectionMethodLabel('GPS')).toBe('GPS');
  });

  it('lets a manual correction win over the GPS measurement', () => {
    expect(tripDistance(trip({ gps_distance_kilometers: 12.4, corrected_distance_kilometers: 11 }))).toBe(11);
    expect(tripDistance(trip({ gps_distance_kilometers: 12.4, corrected_distance_kilometers: null }))).toBe(12.4);
  });

  it('never treats a pending trip as business', () => {
    expect(trip({ classification: 'pending' }).classification).not.toBe('business');
  });
});

describe('vehicles and audit entries', () => {
  it('shows a vehicle as manufacturer, model and registration', () => {
    expect(vehicleLabel(vehicle({ manufacturer: 'Kia', model_name: 'PV5 Cargo', registration_number: '01-ABC-Z' }))).toBe('Kia PV5 Cargo · 01-ABC-Z');
    expect(vehicleLabel(vehicle({ manufacturer: 'Kia' }))).toBe('Kia');
  });

  it('prefers the latest odometer reading and falls back to the opening one', () => {
    expect(vehicleOdometer(vehicle({ initial_odometer: 10, current_odometer: 250 }))).toBe(250);
    expect(vehicleOdometer(vehicle({ initial_odometer: 10, current_odometer: null }))).toBe(10);
  });

  it('shows legacy Dutch vehicle defaults in English', () => {
    expect(vehicleMetadataLabel('Personenauto')).toBe('Car');
    expect(vehicleMetadataLabel('Elektrisch')).toBe('Electric');
    expect(vehicleMetadataLabel('Benzine')).toBe('Petrol');
    expect(vehicleMetadataLabel('Custom vehicle')).toBe('Custom vehicle');
  });

  it('summarises a free-form audit entry without guessing its keys', () => {
    expect(auditSummary({ action: 'classification', reason: 'klantbezoek' })).toBe('action: classification · reason: klantbezoek');
    expect(auditSummary({})).toBe('Change');
  });
});

describe('conflicts', () => {
  it('recognises a version conflict only on 409', () => {
    expect(isVersionConflict({ ok: false, status: 409 })).toBe(true);
    expect(isVersionConflict({ ok: false, status: 500 })).toBe(false);
    expect(isVersionConflict({ ok: true, status: 200 })).toBe(false);
  });
});

describe('business and private per trip', () => {
  it('counts a business trip fully as business, even when the app sends no split', () => {
    expect(tripSplit(trip({ classification: 'business', gps_distance_kilometers: 2.23 }))).toEqual({ business: 2.23, private: 0 });
  });

  it('counts a private trip fully as private', () => {
    expect(tripSplit(trip({ classification: 'private', gps_distance_kilometers: 4.11 }))).toEqual({ business: 0, private: 4.11 });
  });

  it('uses the corrected distance above the GPS distance', () => {
    expect(tripSplit(trip({ classification: 'private', gps_distance_kilometers: 4.11, corrected_distance_kilometers: 5 })).private).toBe(5);
  });

  it('takes the entered split for a mixed trip', () => {
    expect(
      tripSplit(trip({ classification: 'mixed', gps_distance_kilometers: 10, business_distance_kilometers: 6, private_distance_kilometers: 4 })),
    ).toEqual({ business: 6, private: 4 });
  });

  it('counts an unclassified trip nowhere', () => {
    expect(tripSplit(trip({ classification: 'pending', gps_distance_kilometers: 3 }))).toEqual({ business: null, private: null });
  });
});

describe('distance display units', () => {
  it('uses the exact international mile conversion without changing stored kilometres', () => {
    expect(distanceFromKilometres(1.609344, 'mi')).toBe(1);
    expect(distanceToKilometres(1, 'mi')).toBe(1.609344);
    expect(distanceFromKilometres(12.4, 'km')).toBe(12.4);
  });

  it('formats distances and odometer readings in the selected unit', () => {
    expect(formatDistance(1.609344, 'mi')).toBe('1.0');
    expect(formatDistance(12.34, 'km')).toBe('12.3');
    expect(formatWholeDistance(160934.4, 'mi')).toBe('100,000');
    expect(formatWholeDistance(310000, 'km')).toBe('310,000');
  });

  it('turns an existing kilometre value into an editable mile value', () => {
    expect(distanceInputValue(1.609344, 'mi')).toBe('1');
    expect(distanceInputValue(12.34, 'km')).toBe('12.3');
    expect(distanceInputValue(null, 'mi')).toBe('');
  });
});

describe('a vehicle odometer', () => {
  const reading = (initial: number | null, current: number | null) =>
    ({ initial_odometer: initial, current_odometer: current }) as Vehicle;

  it('reports a current reading lower than the opening one', () => {
    expect(odometerRunsBackwards(reading(312138, 310000))).toBe(true);
  });

  it('reports nothing for a rising or unknown reading', () => {
    expect(odometerRunsBackwards(reading(310000, 312138))).toBe(false);
    expect(odometerRunsBackwards(reading(310000, 310000))).toBe(false);
    expect(odometerRunsBackwards(reading(null, 310000))).toBe(false);
  });

  it('shows an odometer without decimals', () => {
    expect(formatWholeKm(310000)).toBe('310,000');
    expect(formatWholeKm(312138)).toBe('312,138');
    expect(formatWholeKm(310000.4)).toBe('310,000');
    expect(formatWholeKm(null)).toBe('0');
  });
});
