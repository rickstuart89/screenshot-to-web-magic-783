import { describe, expect, it } from 'vitest';
import {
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

describe('RITORA API rules', () => {
  it('registration needs a name and a password of at least 12 characters', () => {
    expect(registerSchema.safeParse({ email: 'a@b.nl', full_name: 'Rick', password: 'elfkarakter' }).success).toBe(false);
    expect(registerSchema.safeParse({ email: 'a@b.nl', full_name: '', password: 'twaalftekens!' }).success).toBe(false);
    expect(registerSchema.safeParse({ email: 'a@b.nl', full_name: 'Rick', password: 'twaalftekens!' }).success).toBe(true);
  });

  it('a new trip is pending until the caller classifies it', () => {
    const values = tripInsertValues(tripCreateSchema.parse(base));
    expect(values['classification']).toBe('pending');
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
