import { describe, expect, it } from 'vitest';
import { iphoneLink } from '@/lib/ritora/iphone';
import { iphoneConfirmSchema } from '@/lib/ritora/backend/schemas';

describe('iPhone pairing', () => {
  it('only a confirmed device is shown as linked, not an outstanding code', () => {
    expect(iphoneLink(null).linked).toBe(false);
    expect(iphoneLink({ device_id: null, device_name: null, paired_at: null }).linked).toBe(false);
    expect(iphoneLink({ device_id: 'phone1', device_name: 'Mijn iPhone', paired_at: '2026-12-17T09:00:00Z' }).linked).toBe(true);
  });
  it('accepts the displayed code and requires a device identifier and name', () => {
    expect(iphoneConfirmSchema.parse({ code: 'abcd-1234-ef56', device_id: 'phone1', device_name: 'Mijn iPhone' }).code).toBe('ABCD1234EF56');
    expect(iphoneConfirmSchema.safeParse({ code: 'ABCD1234EF56', device_id: '', device_name: 'Mijn iPhone' }).success).toBe(false);
    expect(iphoneConfirmSchema.safeParse({ code: '1234', device_id: 'phone1', device_name: 'Mijn iPhone' }).success).toBe(false);
  });
  it('incomplete device data is not a confirmed connection', () => {
    expect(iphoneLink({ device_id: 'phone1', device_name: 'Mijn iPhone', paired_at: null })).toEqual({ linked: false, device_id: null, device_name: null, paired_at: null });
  });
});