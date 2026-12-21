import { describe, expect, it } from 'vitest';
import { APPLE_ROOT_CA_G3, AppleSignatureError, isSignedBy, verifyAppleJws } from '@/lib/ritora/backend/apple-jws';
import { appStoreRenewal, appStoreTransaction } from '@/lib/ritora/backend/schemas';
import { APP_STORE_PRODUCTS, accessStatus, subscriptionView, type SubscriptionRow } from '@/lib/ritora/subscription';
import {
  APPLE_WWDR_G6,
  OTHER_INTERMEDIATE,
  OTHER_LEAF,
  OTHER_LEAF_KEY,
  OTHER_ROOT,
  TEST_INTERMEDIATE,
  TEST_LEAF,
  TEST_LEAF_KEY,
  TEST_LEAF_UNMARKED,
  TEST_ROOT,
} from './fixtures/apple-chain';

const url = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const text = (value: unknown): string => url(new TextEncoder().encode(JSON.stringify(value)));

async function sign(payload: unknown, chain: string[], keyBase64: string, alg = 'ES256'): Promise<string> {
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(keyBase64), (c) => c.charCodeAt(0)), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = `${text({ alg, x5c: chain })}.${text(payload)}`;
  const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head)));
  return `${head}.${url(signature)}`;
}

const now = new Date();
const payload = { productId: 'ritora.zakelijk.jaar', signedDate: now.getTime() - 1000 };
const chain = [TEST_LEAF, TEST_INTERMEDIATE, TEST_ROOT];

describe('Apple signature check', () => {
  it('accepts a transaction signed by a chain that ends in the trusted root', async () => {
    const jws = await sign(payload, chain, TEST_LEAF_KEY);
    expect(await verifyAppleJws(jws, { root: TEST_ROOT, now })).toEqual(payload);
  });

  it('refuses the same transaction when the trusted root is Apple’s and the chain is not', async () => {
    const jws = await sign(payload, chain, TEST_LEAF_KEY);
    await expect(verifyAppleJws(jws, { now })).rejects.toBeInstanceOf(AppleSignatureError);
  });

  it('refuses a changed payload', async () => {
    const [head, , signature] = (await sign(payload, chain, TEST_LEAF_KEY)).split('.');
    const forged = `${head}.${text({ ...payload, productId: 'ritora.persoonlijk.maand' })}.${signature}`;
    await expect(verifyAppleJws(forged, { root: TEST_ROOT, now })).rejects.toBeInstanceOf(AppleSignatureError);
  });

  it('refuses a full chain from another root, also when it names the trusted root as its last certificate', async () => {
    const other = await sign(payload, [OTHER_LEAF, OTHER_INTERMEDIATE, OTHER_ROOT], OTHER_LEAF_KEY);
    await expect(verifyAppleJws(other, { root: TEST_ROOT, now })).rejects.toBeInstanceOf(AppleSignatureError);
    const disguised = await sign(payload, [OTHER_LEAF, OTHER_INTERMEDIATE, TEST_ROOT], OTHER_LEAF_KEY);
    await expect(verifyAppleJws(disguised, { root: TEST_ROOT, now })).rejects.toBeInstanceOf(AppleSignatureError);
  });

  it('refuses a leaf without the App Store marker, an unsigned token and a token signed with another key', async () => {
    await expect(verifyAppleJws(await sign(payload, [TEST_LEAF_UNMARKED, TEST_INTERMEDIATE, TEST_ROOT], TEST_LEAF_KEY), { root: TEST_ROOT, now })).rejects.toBeInstanceOf(AppleSignatureError);
    await expect(verifyAppleJws(await sign(payload, chain, TEST_LEAF_KEY, 'none'), { root: TEST_ROOT, now })).rejects.toBeInstanceOf(AppleSignatureError);
    await expect(verifyAppleJws(await sign(payload, chain, OTHER_LEAF_KEY), { root: TEST_ROOT, now })).rejects.toBeInstanceOf(AppleSignatureError);
    await expect(verifyAppleJws('a.b.c', { root: TEST_ROOT, now })).rejects.toBeInstanceOf(AppleSignatureError);
  });

  it('refuses a transaction dated before the signing certificate existed', async () => {
    const old = await sign({ ...payload, signedDate: Date.UTC(2015, 0, 1) }, chain, TEST_LEAF_KEY);
    await expect(verifyAppleJws(old, { root: TEST_ROOT, now })).rejects.toBeInstanceOf(AppleSignatureError);
  });

  it('recognises Apple’s real intermediate as issued by the built-in Apple root, and not by another root', async () => {
    expect(await isSignedBy(APPLE_WWDR_G6, APPLE_ROOT_CA_G3)).toBe(true);
    expect(await isSignedBy(APPLE_WWDR_G6, TEST_ROOT)).toBe(false);
  });
});

const tx = {
  transactionId: '2', originalTransactionId: '1', bundleId: 'nl.example.ritora', productId: 'ritora.persoonlijk.maand',
  type: 'Auto-Renewable Subscription', environment: 'Production', purchaseDate: 1_800_000_000_000, expiresDate: 1_802_600_000_000, signedDate: 1_800_000_001_000,
};

describe('App Store transaction rules', () => {
  it('only a bought auto-renewing subscription from the App Store or its sandbox counts', () => {
    expect(appStoreTransaction(tx)?.productId).toBe('ritora.persoonlijk.maand');
    expect(appStoreTransaction({ ...tx, environment: 'Sandbox' })?.environment).toBe('Sandbox');
    expect(appStoreTransaction({ ...tx, environment: 'Xcode' })).toBeNull();
    expect(appStoreTransaction({ ...tx, type: 'Non-Consumable' })).toBeNull();
    expect(appStoreTransaction({ ...tx, inAppOwnershipType: 'FAMILY_SHARED' })).toBeNull();
    expect(appStoreTransaction({ ...tx, expiresDate: undefined })).toBeNull();
  });

  it('renewal details of another subscription are ignored', () => {
    expect(appStoreRenewal({ originalTransactionId: '1', autoRenewStatus: 0, signedDate: 5 }, '1')).toEqual({ willRenew: false, gracePeriodExpiresDate: null, signedDate: 5 });
    expect(appStoreRenewal({ originalTransactionId: '9', autoRenewStatus: 1, signedDate: 5 }, '1')).toBeNull();
  });

  it('the four products map to Personal and Business, per month and per year', () => {
    expect(APP_STORE_PRODUCTS).toEqual({
      'ritora.persoonlijk.maand': { plan: 'personal', period: 'monthly' },
      'ritora.persoonlijk.jaar': { plan: 'personal', period: 'yearly' },
      'ritora.zakelijk.maand': { plan: 'business', period: 'monthly' },
      'ritora.zakelijk.jaar': { plan: 'business', period: 'yearly' },
    });
  });
});

describe('what an account is entitled to', () => {
  const at = new Date('2027-01-10T12:00:00Z');
  const row = (over: Partial<SubscriptionRow>): SubscriptionRow => ({
    product_id: 'ritora.persoonlijk.maand', plan: 'personal', period: 'monthly', environment: 'Production',
    expires_at: '2027-02-01T00:00:00Z', revoked_at: null, is_upgraded: false, will_renew: true, grace_expires_at: null, ...over,
  });

  it('no purchase means no plan, and the account id is the token the app buys with', () => {
    expect(subscriptionView([], 'user-1', at)).toMatchObject({ active: false, status: 'none', plan: null, app_account_token: 'user-1' });
  });

  it('a running subscription is active until its end date', () => {
    expect(subscriptionView([row({})], 'u', at)).toMatchObject({ active: true, status: 'active', plan: 'personal', period: 'monthly', will_renew: true });
    expect(subscriptionView([row({ expires_at: '2027-01-10T11:59:59Z' })], 'u', at)).toMatchObject({ active: false, status: 'expired', plan: 'personal', will_renew: false });
  });

  it('a refund ends access at once, even before the end date', () => {
    expect(subscriptionView([row({ revoked_at: '2027-01-05T00:00:00Z' })], 'u', at)).toMatchObject({ active: false, status: 'revoked' });
  });

  it('a purchase replaced by an upgrade gives nothing by itself', () => {
    expect(subscriptionView([row({ is_upgraded: true })], 'u', at).active).toBe(false);
  });

  it('Apple’s grace period after a failed payment keeps access until it ends', () => {
    const lapsed = row({ expires_at: '2027-01-09T00:00:00Z', grace_expires_at: '2027-01-25T00:00:00Z' });
    expect(subscriptionView([lapsed], 'u', at)).toMatchObject({ active: true, status: 'grace_period', expires_at: '2027-01-25T00:00:00Z' });
    expect(subscriptionView([lapsed], 'u', new Date('2027-01-26T00:00:00Z')).active).toBe(false);
  });

  it('with several purchases the one giving access wins, then Business over Personal', () => {
    const expiredBusiness = row({ plan: 'business', product_id: 'ritora.zakelijk.jaar', period: 'yearly', expires_at: '2026-12-01T00:00:00Z' });
    expect(subscriptionView([expiredBusiness, row({})], 'u', at)).toMatchObject({ active: true, plan: 'personal' });
    const business = row({ plan: 'business', product_id: 'ritora.zakelijk.maand' });
    expect(subscriptionView([row({}), business], 'u', at).plan).toBe('business');
  });
});

describe('trials only through the App Store', () => {
  const at = new Date('2026-12-21T12:00:00Z');
  const legacyRunning = { trial_started_at: '2026-12-10T12:00:00.000Z', trial_ends_at: '2026-12-24T12:00:00.000Z' };
  const legacyEnded = { trial_started_at: '2026-12-01T12:00:00.000Z', trial_ends_at: '2026-12-15T12:00:00.000Z' };
  const row = (over: Partial<SubscriptionRow>): SubscriptionRow => ({
    product_id: 'ritora.persoonlijk.maand', plan: 'personal', period: 'monthly', environment: 'Production',
    expires_at: '2027-01-04T12:00:00Z', revoked_at: null, is_upgraded: false, will_renew: true, grace_expires_at: null, ...over,
  });

  it('a new account gets no free time: no trial dates, no sync, no export, and still its purchase token', () => {
    const view = subscriptionView([], 'user-1', at, null);
    expect(view).toMatchObject({ active: false, status: 'none', access_status: 'none', trial_started_at: null, trial_ends_at: null, can_sync: false, can_export: false, app_account_token: 'user-1' });
  });

  it('Apple’s introductory period is a verified active subscription and gives access without trial dates', () => {
    const view = subscriptionView([row({})], 'user-1', at, null);
    expect(view).toMatchObject({ active: true, status: 'active', access_status: 'active', can_sync: true, can_export: true, trial_started_at: null, trial_ends_at: null, expires_at: '2027-01-04T12:00:00Z' });
  });

  it('access ends when the introductory period lapses without renewal, and at once when Apple revokes it', () => {
    const afterTrial = new Date('2027-01-04T12:00:00Z');
    expect(subscriptionView([row({ will_renew: false })], 'u', afterTrial, null)).toMatchObject({ active: false, access_status: 'expired', can_sync: false, can_export: false });
    expect(subscriptionView([row({ revoked_at: '2026-12-21T11:00:00Z' })], 'u', at, null)).toMatchObject({ active: false, access_status: 'revoked', can_sync: false, can_export: false });
  });

  it('Apple’s grace period keeps access until it ends, then nothing', () => {
    const lapsed = row({ expires_at: '2026-12-20T00:00:00Z', grace_expires_at: '2026-12-30T00:00:00Z' });
    expect(subscriptionView([lapsed], 'u', at, null)).toMatchObject({ active: true, access_status: 'grace_period', can_sync: true });
    expect(subscriptionView([lapsed], 'u', new Date('2026-12-30T00:00:00Z'), null)).toMatchObject({ active: false, access_status: 'expired', can_sync: false });
  });

  it('a trial that was already granted runs to its original end date and is not stacked on a subscription', () => {
    expect(subscriptionView([], 'u', at, legacyRunning)).toMatchObject({ access_status: 'trial', can_sync: true, trial_ends_at: legacyRunning.trial_ends_at });
    const withSubscription = subscriptionView([row({})], 'u', at, legacyRunning);
    expect(withSubscription).toMatchObject({ access_status: 'active', trial_ends_at: legacyRunning.trial_ends_at, expires_at: '2027-01-04T12:00:00Z' });
    // After both have ended nothing is left: the legacy days were never added to the subscription.
    expect(subscriptionView([row({ will_renew: false })], 'u', new Date('2027-01-04T12:00:00Z'), legacyRunning)).toMatchObject({ access_status: 'expired', can_sync: false });
    expect(subscriptionView([], 'u', at, legacyEnded)).toMatchObject({ access_status: 'expired', can_sync: false, can_export: false });
  });
});

describe('legacy account trial', () => {
  const at = new Date('2026-12-19T12:00:00Z');
  const running = { trial_started_at: '2026-12-10T12:00:00.000Z', trial_ends_at: '2026-12-24T12:00:00.000Z' };
  const ended = { trial_started_at: '2026-12-01T12:00:00.000Z', trial_ends_at: '2026-12-15T12:00:00.000Z' };

  it('gives access during the 14 days and shows the end date', () => {
    const view = subscriptionView([], 'user', at, running);
    expect(view).toMatchObject({ access_status: 'trial', trial_ends_at: running.trial_ends_at, can_sync: true, can_export: true, active: false, status: 'none', plan: null });
  });

  it('ends on day 14 without a subscription, but does not block the website yet', () => {
    const view = subscriptionView([], 'user', at, ended);
    expect(view).toMatchObject({ access_status: 'expired', can_sync: false, can_export: false, can_use_website: true });
    expect(accessStatus('none', { ...running, trial_ends_at: at.toISOString() }, at)).toBe('expired');
  });

  it('lets a paid plan or its grace period win, and a refund fall back to the trial state', () => {
    expect(accessStatus('active', ended, at)).toBe('active');
    expect(accessStatus('grace_period', ended, at)).toBe('grace_period');
    expect(accessStatus('revoked', ended, at)).toBe('revoked');
    expect(accessStatus('revoked', running, at)).toBe('trial');
    expect(accessStatus('expired', ended, at)).toBe('expired');
    expect(accessStatus('none', null, at)).toBe('none');
  });
});
