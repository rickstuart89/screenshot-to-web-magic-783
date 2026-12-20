import { describe, expect, it } from 'vitest';
import {
  displaySettingsSchema,
  mergeAuditEntries,
  provided,
  registerSchema,
  tripClassificationSchema,
  tripCreateSchema,
  tripInsertValues,
  tripUpdateSchema,
  validationBody,
  versionConflictBody,
} from '@/lib/ritora/backend/schemas';

const base = { id: 'A1', vehicle_id: 'V1', started_at: '2026-12-16T08:00:00Z' };

describe('MilesToBooks API rules', () => {
  it('registration needs a name and a password of at least 12 characters', () => {
    expect(registerSchema.safeParse({ email: 'a@b.nl', full_name: 'Rick', password: 'elfkarakter' }).success).toBe(false);
    expect(registerSchema.safeParse({ email: 'a@b.nl', full_name: '', password: 'twaalftekens!' }).success).toBe(false);
    expect(registerSchema.safeParse({ email: 'a@b.nl', full_name: 'Rick', password: 'twaalftekens!' }).success).toBe(true);
  });

  it('accepts only kilometres or miles as the account display unit', () => {
    expect(displaySettingsSchema.parse({ distance_unit: 'km' })).toEqual({ distance_unit: 'km' });
    expect(displaySettingsSchema.parse({ distance_unit: 'mi' })).toEqual({ distance_unit: 'mi' });
    expect(displaySettingsSchema.safeParse({ distance_unit: 'miles' }).success).toBe(false);
  });

  it('a new trip is pending until the caller classifies it', () => {
    const values = tripInsertValues(tripCreateSchema.parse(base));
    expect(values['classification']).toBe('pending');
    expect(values['detection_method']).toBe('Manual');
    expect(values['audit_entries']).toEqual([]);
    expect(tripInsertValues(tripCreateSchema.parse({ ...base, classification: 'business' }))['classification']).toBe('business');
  });

  it('an update without expected_version is rejected', () => {
    expect(tripUpdateSchema.safeParse(base).success).toBe(false);
    expect(tripUpdateSchema.safeParse({ ...base, expected_version: 1 }).success).toBe(true);
  });

  it('classifying cannot set a trip back to pending', () => {
    expect(tripClassificationSchema.safeParse({ classification: 'pending', expected_version: 1 }).success).toBe(false);
    expect(tripClassificationSchema.safeParse({ classification: 'mixed', expected_version: 1 }).success).toBe(true);
  });

  it('a version conflict names the server version and overwrites nothing', () => {
    expect(versionConflictBody(4).detail).toMatchObject({ code: 'version_conflict', server_version: 4 });
  });

  it('an update only touches the fields that were sent', () => {
    const changes = provided(tripUpdateSchema.parse({ ...base, expected_version: 2, origin_address: 'Utrecht' }), ['id', 'expected_version', 'audit_entries']);
    expect(changes).toEqual({ vehicle_id: 'V1', started_at: base.started_at, origin_address: 'Utrecht' });
    expect('route_points' in changes).toBe(false);
  });

  it('history is only added to, never replaced or duplicated', () => {
    const stored = [{ id: 'e1', note: 'eerste' }, { note: 'zonder id' }];
    const merged = mergeAuditEntries(stored, [{ id: 'e1', note: 'eerste' }, { note: 'zonder id' }, { id: 'e2', note: 'nieuw' }]);
    expect(merged).toEqual([...stored, { id: 'e2', note: 'nieuw' }]);
    expect(mergeAuditEntries(stored, [])).toEqual(stored);
    expect(mergeAuditEntries(stored, undefined)).toEqual(stored);
  });

  it('validation problems come back as a list with a location', () => {
    const parsed = tripCreateSchema.safeParse({ id: 'A1' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const body = validationBody(parsed.error, 'body');
      expect(body.detail.map((item) => item.loc.join('.'))).toEqual(expect.arrayContaining(['body.vehicle_id', 'body.started_at']));
    }
  });
});

describe('integration keys', () => {
  it('are read-only: only GET on trips, vehicles, customers, projects and reports', async () => {
    const { integrationKeyAllows, isIntegrationKey, INTEGRATION_KEY_PATTERN } = await import('@/lib/ritora/backend/schemas');
    for (const area of ['trips', 'vehicles', 'customers', 'projects', 'reports']) expect(integrationKeyAllows('GET', area)).toBe(true);
    for (const method of ['POST', 'PUT', 'DELETE']) expect(integrationKeyAllows(method, 'trips')).toBe(false);
    for (const area of ['auth', 'devices', 'integrations', 'settings', undefined]) expect(integrationKeyAllows('GET', area)).toBe(false);
    expect(isIntegrationKey('rit_' + 'a'.repeat(40))).toBe(true);
    expect(isIntegrationKey('eyJhbGciOi.payload.signature')).toBe(false);
    expect(INTEGRATION_KEY_PATTERN.test('rit_short')).toBe(false);
  });
});

describe('removing trips', () => {
  it('never lets an integration key remove a trip, but lets it read which trips were removed', async () => {
    const { integrationKeyAllows } = await import('@/lib/ritora/backend/schemas');
    expect(integrationKeyAllows('DELETE', 'trips')).toBe(false);
    expect(integrationKeyAllows('GET', 'trips')).toBe(true);
  });
  it('refuses a new trip whose id is the reserved word of the removals list', async () => {
    const { tripCreateSchema } = await import('@/lib/ritora/backend/schemas');
    const trip = { vehicle_id: 'V1', started_at: '2026-12-18T08:00:00Z' };
    expect(tripCreateSchema.safeParse({ ...trip, id: 'deletions' }).success).toBe(false);
    expect(tripCreateSchema.safeParse({ ...trip, id: '1B227263-549E-401B-8B11-1D482EDB0D8D' }).success).toBe(true);
  });
  it('reads the list of removed trips in pages of at most 500', async () => {
    const { tripDeletionListQuerySchema } = await import('@/lib/ritora/backend/schemas');
    expect(tripDeletionListQuerySchema.parse({})).toEqual({ limit: 100, offset: 0 });
    expect(tripDeletionListQuerySchema.safeParse({ limit: '501' }).success).toBe(false);
    expect(tripDeletionListQuerySchema.safeParse({ deleted_after: 'gisteren' }).success).toBe(false);
  });
});

describe('assistant connections', () => {
  it('may only read trips, one trip, vehicles and the two reports', async () => {
    const { assistantAllows } = await import('@/lib/ritora/backend/schemas');
    for (const parts of [['trips'], ['trips', 'abc'], ['vehicles'], ['reports', 'monthly'], ['reports', 'yearly']]) {
      expect(assistantAllows('GET', parts)).toBe(true);
    }
    for (const parts of [['location-stays'], ['trips', 'abc', 'location-stays'], ['trips', 'deletions'], ['auth', 'export'], ['settings'], ['customers'], ['projects'], ['integrations', 'keys'], ['devices', 'iphone'], ['subscription'], []]) {
      expect(assistantAllows('GET', parts)).toBe(false);
    }
    for (const method of ['POST', 'PUT', 'DELETE']) {
      expect(assistantAllows(method, ['trips'])).toBe(false);
      expect(assistantAllows(method, ['trips', 'abc'])).toBe(false);
      expect(assistantAllows(method, ['vehicles'])).toBe(false);
    }
  });
});
