import { describe, expect, it } from 'vitest';
import { can, pairingBlock, mutationSchema, exportRequestSchema, httpStatusFor, missingFields, PAIRING_MAX_ATTEMPTS, manualCode, normalizeCode } from '@/lib/ritora/rules';

const id = '7d3f4c62-2c0e-4c6b-9f0e-3f6f2c1a9b11';
describe('rollen', () => {
  it('OWNER beheert, EDITOR schrijft, VIEWER leest en exporteert', () => {
    expect(can('OWNER', 'manage')).toBe(true);
    expect(can('EDITOR', 'manage')).toBe(false);
    expect(can('EDITOR', 'write')).toBe(true);
    expect(can('VIEWER', 'write')).toBe(false);
    expect(can('VIEWER', 'export')).toBe(true);
    expect(can(null, 'read')).toBe(false);
  });
});
describe('koppelcode', () => {
  const future = new Date(Date.now() + 60000).toISOString();
  it('verloopt na de vervaltijd', () => expect(pairingBlock({ status: 'pending', expires_at: new Date(Date.now() - 1000).toISOString(), failed_attempts: 0 })).toBe('expired'));
  it('is maar één keer bruikbaar', () => expect(pairingBlock({ status: 'confirmed', expires_at: future, failed_attempts: 0 })).toBe('used'));
  it('blokkeert na te veel pogingen', () => expect(pairingBlock({ status: 'pending', expires_at: future, failed_attempts: PAIRING_MAX_ATTEMPTS })).toBe('locked'));
  it('geldige code is bruikbaar', () => expect(pairingBlock({ status: 'pending', expires_at: future, failed_attempts: 0 })).toBeNull());
  it('handmatige code is ongevoelig voor opmaak', () => { const c = manualCode(); expect(normalizeCode(c.toLowerCase().replace('-', ' '))).toBe(normalizeCode(c)); });
});
describe('mutaties', () => {
  const base = { mutation_id: id, idempotency_key: 'key-12345678', entity: 'trip' as const };
  it('vereist een idempotency key', () => expect(mutationSchema.safeParse({ ...base, idempotency_key: 'kort', op: 'create', data: { vehicle_id: id, start_at: '2026-12-01T08:00:00Z' } }).success).toBe(false));
  it('update vereist base_revision', () => expect(mutationSchema.safeParse({ ...base, op: 'update', id, data: { notes: 'x' } }).success).toBe(false));
  it('verwijderen vereist een reden', () => expect(mutationSchema.safeParse({ ...base, op: 'delete', id, base_revision: 2, data: {} }).success).toBe(false));
  it('eindstand lager dan beginstand wordt geweigerd', () => expect(mutationSchema.safeParse({ ...base, op: 'create', data: { vehicle_id: id, start_at: '2026-12-01T08:00:00Z', start_odometer: 200, end_odometer: 100 } }).success).toBe(false));
  it('onbekende velden worden geweigerd', () => expect(mutationSchema.safeParse({ ...base, op: 'create', data: { vehicle_id: id, start_at: '2026-12-01T08:00:00Z', tenant_id: id } }).success).toBe(false));
  it('conflict geeft 409, herhaling 200, nieuw 201', () => {
    const r = { mutation_id: id, entity: 'trip', id, revision: 3, record: null };
    expect(httpStatusFor({ ...r, status: 'conflict' })).toBe(409);
    expect(httpStatusFor({ ...r, status: 'applied', replayed: true })).toBe(200);
    expect(httpStatusFor({ ...r, status: 'applied' })).toBe(201);
  });
});
describe('exports', () => {
  it('periode moet kloppen', () => expect(exportRequestSchema.safeParse({ format: 'pdf', period_from: '2026-12-10', period_to: '2026-12-01', vehicle_ids: [id], recipient_email: 'a@b.nl' }).success).toBe(false));
  it('meldt ontbrekende gegevens', () => expect(missingFields({ start_location: 'Utrecht', end_location: '', start_odometer: null, end_odometer: 10, classification: 'business', business_purpose: '', end_at: '2026-12-01T09:00:00Z' })).toEqual(['bestemming', 'tellerstand', 'zakelijk doel']));
});
