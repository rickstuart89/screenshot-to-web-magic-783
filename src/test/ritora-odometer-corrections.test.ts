import { describe, expect, it } from 'vitest';
import {
  assistantAllows,
  integrationKeyAllows,
  odometerCorrectionListQuerySchema,
  odometerCorrectionResponse,
  odometerCorrectionSchema,
  odometerCorrectionValues,
  staleCorrectionBody,
} from '@/lib/ritora/backend/schemas';
import { correctionWindow, tripTimeline } from '@/lib/ritora/contract';
import type { OdometerCorrection, Trip } from '@/lib/ritora/types';

const sent = {
  id: 'C1',
  vehicle_id: 'V1',
  recorded_at: '2026-12-19T10:15:00Z',
  previous_reading_kilometers: 312138,
  reading_kilometers: 312420,
  source: 'Manual correction',
  note: '',
  client_updated_at: '2026-12-19T10:15:03.250Z',
};

const trip = (id: string, startedAt: string) => ({ id, started_at: startedAt }) as Trip;
const correction = (id: string, recordedAt: string) => ({ id, recorded_at: recordedAt }) as OdometerCorrection;

describe('odometer corrections: what the API accepts', () => {
  it('accepts the correction the iPhone sends, with fractional seconds', () => {
    const parsed = odometerCorrectionSchema.parse(sent);
    expect(odometerCorrectionValues(parsed)).toEqual({ ...sent, recorded_at: '2026-12-19T10:15:00.000Z' });
  });

  it('allows an unknown previous reading but needs a new reading of zero or more', () => {
    expect(odometerCorrectionSchema.safeParse({ ...sent, previous_reading_kilometers: null }).success).toBe(true);
    const { previous_reading_kilometers: _previous, ...withoutPrevious } = sent;
    expect(odometerCorrectionValues(odometerCorrectionSchema.parse(withoutPrevious))['previous_reading_kilometers']).toBeNull();
    expect(odometerCorrectionSchema.safeParse({ ...sent, reading_kilometers: 0 }).success).toBe(true);
    expect(odometerCorrectionSchema.safeParse({ ...sent, reading_kilometers: -1 }).success).toBe(false);
    const { reading_kilometers: _reading, ...withoutReading } = sent;
    expect(odometerCorrectionSchema.safeParse(withoutReading).success).toBe(false);
    expect(odometerCorrectionSchema.safeParse({ ...sent, previous_reading_kilometers: -5 }).success).toBe(false);
  });

  it('needs both moments, and fills in source and note when left out', () => {
    expect(odometerCorrectionSchema.safeParse({ ...sent, recorded_at: 'yesterday' }).success).toBe(false);
    const { client_updated_at: _client, ...withoutClient } = sent;
    expect(odometerCorrectionSchema.safeParse(withoutClient).success).toBe(false);
    const { source: _source, note: _note, ...bare } = sent;
    const values = odometerCorrectionValues(odometerCorrectionSchema.parse(bare));
    expect(values['source']).toBe('Manual correction');
    expect(values['note']).toBe('');
  });

  it('never returns the owner, and reports a newer stored copy instead of overwriting it', () => {
    expect(odometerCorrectionResponse({ user_id: 'u', id: 'C1', reading_kilometers: 5 })).toEqual({ id: 'C1', reading_kilometers: 5 });
    expect(staleCorrectionBody('2026-12-19T11:00:00Z').detail).toMatchObject({ code: 'newer_copy_stored', server_client_updated_at: '2026-12-19T11:00:00Z' });
  });

  it('pages the list with at most 500 rows', () => {
    expect(odometerCorrectionListQuerySchema.parse({})).toMatchObject({ limit: 100, offset: 0 });
    expect(odometerCorrectionListQuerySchema.safeParse({ limit: '501' }).success).toBe(false);
  });

  it('is closed to keys for external systems and to assistant connections', () => {
    expect(integrationKeyAllows('GET', 'odometer-corrections')).toBe(false);
    expect(assistantAllows('GET', ['vehicles', 'V1', 'odometer-corrections'])).toBe(false);
    expect(assistantAllows('GET', ['odometer-corrections'])).toBe(false);
    expect(assistantAllows('DELETE', ['vehicles', 'V1', 'odometer-corrections', 'C1'])).toBe(false);
  });
});

describe('odometer corrections between the trips', () => {
  const none = { started_after: '', started_before: '', classification: '' };

  it('shows every correction on the first page when all trips fit on it', () => {
    expect(correctionWindow({ items: [trip('a', '2026-12-10T08:00:00Z')], hasMore: false, offset: 0 }, null, none)).toEqual({});
  });

  it('gives each correction to exactly one page', () => {
    const first = correctionWindow({ items: [trip('a', '2026-12-10T08:00:00Z'), trip('b', '2026-12-08T08:00:00Z')], hasMore: true, offset: 0 }, null, none);
    expect(first).toEqual({ recorded_after: '2026-12-08T08:00:00.000Z' });
    const second = correctionWindow({ items: [trip('c', '2026-12-05T08:00:00Z')], hasMore: false, offset: 2 }, trip('b', '2026-12-08T08:00:00Z'), none);
    expect(second).toEqual({ recorded_before: '2026-12-08T08:00:00.000Z' });
  });

  it('keeps to the chosen dates and shows none under a classification filter or past the last page', () => {
    const page = { items: [trip('a', '2026-12-10T08:00:00Z')], hasMore: false, offset: 0 };
    expect(correctionWindow(page, null, { started_after: '2026-12-01', started_before: '2026-12-20', classification: '' })).toEqual({
      recorded_after: '2026-12-01T00:00:00.000Z',
      recorded_before: '2026-12-20T00:00:00.000Z',
    });
    expect(correctionWindow(page, null, { ...none, classification: 'business' })).toBeNull();
    expect(correctionWindow({ items: [], hasMore: false, offset: 25 }, null, none)).toBeNull();
  });

  it('orders trips and corrections together, newest first', () => {
    const timeline = tripTimeline(
      [trip('new', '2026-12-10T08:00:00Z'), trip('old', '2026-12-08T08:00:00Z')],
      [correction('between', '2026-12-09T12:00:00Z'), correction('before', '2026-12-01T12:00:00Z')],
    );
    expect(timeline.map((entry) => (entry.kind === 'trip' ? entry.trip.id : entry.correction.id))).toEqual(['new', 'between', 'old', 'before']);
  });
});
