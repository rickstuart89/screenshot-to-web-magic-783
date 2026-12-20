import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { describeContract } from '@/lib/ritora/openapi';

const guide = describeContract(JSON.parse(readFileSync('docs/ritora-openapi.json', 'utf8')));
const find = (method: string, path: string) => guide.routes.find((route) => route.method === method && route.path === path);

describe('API guide for integrations', () => {
  it('lists every route of the contract below the API base address', () => {
    expect(guide.routes).toHaveLength(48);
    expect(guide.routes.every((route) => route.path.startsWith('/') && !route.path.startsWith('/api'))).toBe(true);
  });
  it('marks a route as open only when the contract says no token is needed', () => {
    expect(find('POST', '/auth/login')?.requiresSignIn).toBe(false);
    expect(find('GET', '/trips')?.requiresSignIn).toBe(true);
    expect(find('GET', '/reports/monthly')?.requiresSignIn).toBe(true);
    expect(find('POST', '/devices/iphone/confirm')?.requiresSignIn).toBe(true);
    expect(find('GET', '/subscription')?.requiresSignIn).toBe(true);
    expect(find('GET', '/settings')?.requiresSignIn).toBe(true);
    expect(find('PUT', '/settings')?.requiresSignIn).toBe(true);
    expect(find('GET', '/settings')?.acceptsKey).toBe(false);
    expect(find('PUT', '/settings')?.acceptsKey).toBe(false);
    expect(find('POST', '/subscription/app-store')?.requiresSignIn).toBe(true);
    expect(find('POST', '/app-store/notifications')?.requiresSignIn).toBe(false);
    expect(find('PUT', '/trips/{trip_id}/location-stays/{stay_id}')?.requiresSignIn).toBe(true);
    expect(find('GET', '/location-stays')?.requiresSignIn).toBe(true);
    expect(find('DELETE', '/trips/{trip_id}')?.requiresSignIn).toBe(true);
    expect(find('DELETE', '/trips/{trip_id}')?.acceptsKey).toBe(false);
    for (const [method, path] of [
      ['GET', '/vehicles/{vehicle_id}/odometer-corrections'],
      ['PUT', '/vehicles/{vehicle_id}/odometer-corrections/{correction_id}'],
      ['DELETE', '/vehicles/{vehicle_id}/odometer-corrections/{correction_id}'],
      ['GET', '/odometer-corrections'],
      ['GET', '/odometer-corrections/deletions'],
    ] as const) {
      expect(find(method, path)?.requiresSignIn).toBe(true);
      expect(find(method, path)?.acceptsKey).toBe(false);
    }
  });
  it('lets an integration key call only the read routes for trips, master data and reports', () => {
    const withKey = guide.routes.filter((route) => route.acceptsKey).map((route) => `${route.method} ${route.path}`);
    expect(withKey.sort()).toEqual(
      ['GET /customers', 'GET /projects', 'GET /reports/monthly', 'GET /reports/yearly', 'GET /trips', 'GET /trips/deletions', 'GET /trips/{trip_id}', 'GET /vehicles'].sort(),
    );
  });
  it('takes the public address from the contract, never from the page it is shown on', () => {
    expect(guide.publicHost).toBe('https://milestobooks.com');
    expect(describeContract({}).routes).toEqual([]);
  });
});
