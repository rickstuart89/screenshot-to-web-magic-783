import { beforeEach, describe, expect, it, vi } from 'vitest';
import { accessNeed, accessRefusal } from '@/lib/ritora/backend/schemas';
import { subscriptionView, type AccountTrial, type SubscriptionRow } from '@/lib/ritora/subscription';

// Isolated fixtures: no database and no real account. The account's purchases and legacy trial are
// set per test; the rest of the API below the router is replaced by recorders.
const state = vi.hoisted(() => ({
  rows: [] as unknown[],
  trial: null as unknown,
  token: 'session' as 'session' | 'key' | 'none',
  calls: [] as string[],
}));
const recorder = vi.hoisted(() => (name: string, result: unknown) => async () => {
  state.calls.push(name);
  return result;
});

vi.mock('@/integrations/supabase/client.server', () => ({
  supabaseAdmin: {
    from: (table: string) => ({
      select: () => ({
        eq: () =>
          table === 'ritora_app_store_subscriptions'
            ? { limit: async () => ({ data: state.rows, error: null }) }
            : { maybeSingle: async () => ({ data: state.trial, error: null }) },
      }),
    }),
  },
}));
vi.mock('@/lib/ritora/backend/supabase.server', async () => {
  class ApiError extends Error {
    constructor(readonly status: number, readonly body: unknown) {
      super('API error');
    }
  }
  const fail = (status: number, detail: string) => new ApiError(status, { detail });
  const caller = { db: {}, userId: 'user-1', email: 'fixture@example.test', fullName: 'Fixture' };
  return {
    ApiError,
    fail,
    requireCaller: async () => {
      if (state.token === 'none') throw fail(401, 'Not signed in.');
      return caller;
    },
  };
});
vi.mock('@/lib/ritora/backend/keys.server', () => ({ requireReader: async () => ({ db: {}, userId: 'user-1', email: '', fullName: '' }) }));
vi.mock('@/lib/ritora/backend/records.server', () => ({
  createTrip: recorder('createTrip', { row: { id: 'T1' }, created: true }),
  updateTrip: recorder('updateTrip', { id: 'T1' }),
  classifyTrip: recorder('classifyTrip', { id: 'T1' }),
  deleteTrip: recorder('deleteTrip', undefined),
  listTrips: recorder('listTrips', { items: [], total: 0 }),
  getTrip: recorder('getTrip', { id: 'T1' }),
  listTripDeletions: recorder('listTripDeletions', { items: [] }),
  listRows: recorder('listRows', []),
  createRow: recorder('createRow', { id: 'V1' }),
  mileageReport: recorder('mileageReport', { trip_count: 0 }),
}));
vi.mock('@/lib/ritora/backend/stays.server', () => ({
  putStay: recorder('putStay', { row: { id: 'S1' }, created: true }),
  deleteStay: recorder('deleteStay', undefined),
  listTripStays: recorder('listTripStays', []),
}));
vi.mock('@/lib/ritora/backend/corrections.server', () => ({
  putCorrection: recorder('putCorrection', { row: { id: 'C1' }, created: true }),
  deleteCorrection: recorder('deleteCorrection', undefined),
  listVehicleCorrections: recorder('listVehicleCorrections', { items: [] }),
}));
vi.mock('@/lib/ritora/backend/auth.server', () => ({ exportAccount: recorder('exportAccount', { trips: [] }) }));
vi.mock('@/lib/ritora/backend/iphone.server', () => ({ createIphoneCode: recorder('createIphoneCode', { code: '123456' }), getIphone: recorder('getIphone', {}) }));
vi.mock('@/lib/ritora/backend/preferences.server', () => ({ getDisplaySettings: recorder('getDisplaySettings', { distance_unit: 'km' }) }));

import { handleRitoraApi } from '@/lib/ritora/backend/router.server';

const day = 86_400_000;
const soon = () => new Date(Date.now() + 5 * day).toISOString();
const past = () => new Date(Date.now() - 5 * day).toISOString();
const row = (over: Partial<SubscriptionRow> = {}): SubscriptionRow => ({
  product_id: 'ritora.persoonlijk.maand', plan: 'personal', period: 'monthly', environment: 'Production',
  expires_at: soon(), revoked_at: null, is_upgraded: false, will_renew: true, grace_expires_at: null, ...over,
});
const trial = (ends: string): AccountTrial => ({ trial_started_at: past(), trial_ends_at: ends });

const trip = { id: 'T1', vehicle_id: 'V1', started_at: '2026-12-21T08:00:00Z' };
const stay = { id: 'S1', arrived_at: '2026-12-21T09:00:00Z', latitude: 52.1, longitude: 5.1, client_updated_at: '2026-12-21T09:05:00Z' };
const correction = { id: 'C1', vehicle_id: 'V1', recorded_at: '2026-12-21T09:00:00Z', previous_reading_kilometers: 1100, reading_kilometers: 1200, client_updated_at: '2026-12-21T09:05:00Z' };

async function api(method: string, path: string, body?: unknown): Promise<{ status: number; detail: string }> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (state.token !== 'none') headers['authorization'] = state.token === 'key' ? `Bearer rit_${'a'.repeat(40)}` : 'Bearer a.b.c';
  const response = await handleRitoraApi(new Request(`https://example.test/api/public/v1${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }));
  const text = await response.text();
  const parsed = text ? (JSON.parse(text) as { detail?: unknown }) : {};
  return { status: response.status, detail: typeof parsed.detail === 'string' ? parsed.detail : '' };
}

const PAID_WRITES: [string, string, unknown][] = [
  ['POST', '/trips', trip],
  ['PUT', '/trips/T1', { ...trip, expected_version: 1 }],
  ['POST', '/trips/T1/classify', { classification: 'private', expected_version: 1 }],
  ['PUT', '/trips/T1/location-stays/S1', stay],
  ['PUT', '/vehicles/V1/odometer-corrections/C1', correction],
];
const REPORTS: [string, string][] = [
  ['GET', '/reports/monthly?year=2026&month=12'],
  ['GET', '/reports/yearly?year=2026'],
];

beforeEach(() => {
  state.rows = [];
  state.trial = null;
  state.token = 'session';
  state.calls = [];
});

describe('which calls need access', () => {
  it('adding or changing trip data needs can_sync and the reports need can_export', () => {
    expect(accessNeed('POST', ['trips'])).toBe('sync');
    expect(accessNeed('PUT', ['trips', 'T1'])).toBe('sync');
    expect(accessNeed('POST', ['trips', 'T1', 'classify'])).toBe('sync');
    expect(accessNeed('PUT', ['trips', 'T1', 'location-stays', 'S1'])).toBe('sync');
    expect(accessNeed('PUT', ['vehicles', 'V1', 'odometer-corrections', 'C1'])).toBe('sync');
    expect(accessNeed('GET', ['reports', 'monthly'])).toBe('export');
    expect(accessNeed('GET', ['reports', 'yearly'])).toBe('export');
  });

  it('sign-in, status, purchase and restore, pairing, vehicles, viewing, deleting and the privacy export need none', () => {
    const open: [string, string[]][] = [
      ['POST', ['auth', 'login']], ['POST', ['auth', 'register']], ['POST', ['auth', 'refresh']], ['GET', ['auth', 'export']], ['POST', ['auth', 'account', 'delete']],
      ['GET', ['subscription']], ['POST', ['subscription', 'app-store']], ['POST', ['app-store', 'notifications']],
      ['POST', ['devices', 'iphone', 'pairing']], ['POST', ['devices', 'iphone', 'confirm']], ['GET', ['devices', 'iphone']],
      ['GET', ['vehicles']], ['POST', ['vehicles']], ['PUT', ['vehicles', 'V1']], ['DELETE', ['vehicles', 'V1']],
      ['GET', ['settings']], ['PUT', ['settings']], ['POST', ['integrations', 'keys']],
      ['GET', ['trips']], ['GET', ['trips', 'T1']], ['GET', ['trips', 'deletions']], ['DELETE', ['trips', 'T1']],
      ['GET', ['trips', 'T1', 'location-stays']], ['DELETE', ['trips', 'T1', 'location-stays', 'S1']], ['GET', ['location-stays']],
      ['GET', ['vehicles', 'V1', 'odometer-corrections']], ['DELETE', ['vehicles', 'V1', 'odometer-corrections', 'C1']], ['GET', ['odometer-corrections']],
    ];
    for (const [method, parts] of open) expect(accessNeed(method, parts), `${method} /${parts.join('/')}`).toBeNull();
  });

  it('refuses per need and lets calls without a need through', () => {
    const none = subscriptionView([], 'u', new Date(), null);
    expect(accessRefusal('sync', none)).toMatch(/subscription is needed to add or change trips/);
    expect(accessRefusal('export', none)).toMatch(/subscription is needed for reports/);
    expect(accessRefusal(null, none)).toBeNull();
    const active = subscriptionView([row()], 'u', new Date(), null);
    expect(accessRefusal('sync', active)).toBeNull();
    expect(accessRefusal('export', active)).toBeNull();
  });
});

describe('the API enforces access', () => {
  const noAccess: [string, () => void][] = [
    ['a new account without a subscription or trial', () => {}],
    ['a legacy trial that has ended', () => { state.trial = trial(past()); }],
    ['a subscription that expired', () => { state.rows = [row({ expires_at: past(), will_renew: false })]; }],
    ['a subscription Apple revoked', () => { state.rows = [row({ revoked_at: past() })]; }],
    ['a grace period that has ended', () => { state.rows = [row({ expires_at: past(), grace_expires_at: new Date(Date.now() - day).toISOString() })]; }],
    ['a purchase replaced by an upgrade that is not known', () => { state.rows = [row({ is_upgraded: true })]; }],
  ];
  for (const [label, arrange] of noAccess) {
    it(`refuses trip uploads, changes and reports for ${label}, and stores nothing`, async () => {
      arrange();
      for (const [method, path, body] of PAID_WRITES) {
        const answer = await api(method, path, body);
        expect(answer.status, `${method} ${path}`).toBe(402);
        expect(answer.detail).toMatch(/active MilesToBooks subscription/);
      }
      for (const [method, path] of REPORTS) expect((await api(method, path)).status, path).toBe(402);
      expect(state.calls).toEqual([]);
    });
  }

  const access: [string, () => void][] = [
    ['a legacy trial that is still running', () => { state.trial = trial(soon()); }],
    ['a verified active subscription (Apple’s introductory period included)', () => { state.rows = [row()]; }],
    ['Apple’s grace period after a failed payment', () => { state.rows = [row({ expires_at: past(), grace_expires_at: soon() })]; }],
    ['a sandbox purchase, as App Review and TestFlight make', () => { state.rows = [row({ environment: 'Sandbox' })]; }],
  ];
  for (const [label, arrange] of access) {
    it(`accepts trip uploads, changes and reports with ${label}`, async () => {
      arrange();
      for (const [method, path, body] of PAID_WRITES) expect((await api(method, path, body)).status, `${method} ${path}`).toBeLessThan(300);
      for (const [method, path] of REPORTS) expect((await api(method, path)).status, path).toBe(200);
      expect(state.calls).toEqual(['createTrip', 'updateTrip', 'classifyTrip', 'putStay', 'putCorrection', 'mileageReport', 'mileageReport']);
    });
  }

  it('keeps viewing, deleting, vehicles, pairing, settings and the privacy export open without access', async () => {
    const open: [string, string, unknown?][] = [
      ['GET', '/trips'], ['GET', '/trips/T1'], ['GET', '/trips/deletions'], ['DELETE', '/trips/T1'],
      ['GET', '/trips/T1/location-stays'], ['DELETE', '/trips/T1/location-stays/S1'],
      ['GET', '/vehicles/V1/odometer-corrections'], ['DELETE', '/vehicles/V1/odometer-corrections/C1'],
      ['GET', '/vehicles'], ['POST', '/vehicles', { id: 'V1', manufacturer: 'Kia' }],
      ['POST', '/devices/iphone/pairing', {}], ['GET', '/devices/iphone'], ['GET', '/settings'], ['GET', '/auth/export'],
    ];
    for (const [method, path, body] of open) expect((await api(method, path, body)).status, `${method} ${path}`).toBeLessThan(300);
    expect(state.calls).toHaveLength(open.length);
  });

  it('refuses reports for an integration key of an account without access, and still lets it read trips', async () => {
    state.token = 'key';
    for (const [method, path] of REPORTS) expect((await api(method, path)).status).toBe(402);
    expect((await api('GET', '/trips')).status).toBe(200);
    state.rows = [row()];
    expect((await api('GET', '/reports/yearly?year=2026')).status).toBe(200);
  });

  it('asks for a session before it says anything about access', async () => {
    state.token = 'none';
    expect((await api('POST', '/trips', trip)).status).toBe(401);
    expect(state.calls).toEqual([]);
  });
});
