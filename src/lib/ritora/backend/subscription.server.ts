import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { APP_STORE_BUNDLE_ID, APP_STORE_PRODUCTS, subscriptionView, type AccountTrial, type Subscription, type SubscriptionRow } from '../subscription';
import { AppleSignatureError, verifyAppleJws } from './apple-jws';
import { accessRefusal, appStoreRenewal, appStoreTransaction, type AccessNeed, type AppStoreTransaction } from './schemas';
import { fail, type Caller } from './supabase.server';

const COLUMNS = 'product_id,plan,period,environment,expires_at,revoked_at,is_upgraded,will_renew,grace_expires_at';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * What a purchase is checked against. The API always uses the defaults (Apple's root and the app's
 * bundle id); only tests pass their own, and no request can.
 */
export interface Trust {
  root?: string;
  bundleId?: string;
}

/** Until the app's bundle id is known, no purchase is accepted: a purchase from another app must never count. */
function bundleId(trust: Trust): string {
  const id = trust.bundleId ?? APP_STORE_BUNDLE_ID;
  if (id === '') throw fail(503, 'Subscriptions through the App Store are not set up yet.');
  return id;
}

export async function getSubscription(caller: Caller): Promise<Subscription> {
  const { data, error } = await caller.db.from('ritora_app_store_subscriptions').select(COLUMNS).eq('user_id', caller.userId).limit(50);
  if (error) throw new Error(`subscription: ${error.message}`);
  // Read only: a trial granted before 2026-12-21 counts until its original end. Nothing is granted here any more.
  const trial = await caller.db.rpc('ritora_account_trial');
  if (trial.error) throw new Error(`account trial: ${trial.error.message}`);
  const found = ((trial.data ?? []) as AccountTrial[])[0];
  const period = found ? { trial_started_at: new Date(found.trial_started_at).toISOString(), trial_ends_at: new Date(found.trial_ends_at).toISOString() } : null;
  return subscriptionView((data ?? []) as SubscriptionRow[], caller.userId, new Date(), period);
}

/**
 * The access of an already verified caller, read with the server's own database access so it is the
 * same for a session, an integration key and an assistant. Every read filters on that account.
 */
export async function accountSubscription(userId: string): Promise<Subscription> {
  const rows = await supabaseAdmin.from('ritora_app_store_subscriptions').select(COLUMNS).eq('user_id', userId).limit(50);
  if (rows.error) throw new Error(`subscription: ${rows.error.message}`);
  const trial = await supabaseAdmin.from('ritora_account_trials').select('trial_started_at,trial_ends_at').eq('user_id', userId).maybeSingle();
  if (trial.error) throw new Error(`account trial: ${trial.error.message}`);
  const period = trial.data ? { trial_started_at: new Date(trial.data.trial_started_at).toISOString(), trial_ends_at: new Date(trial.data.trial_ends_at).toISOString() } : null;
  return subscriptionView((rows.data ?? []) as SubscriptionRow[], userId, new Date(), period);
}

/** Refuses with 402 when the account has no access for this kind of call; calls that need none pass. */
export async function requireAccess(userId: string, need: AccessNeed | null): Promise<void> {
  if (!need) return;
  const refusal = accessRefusal(need, await accountSubscription(userId));
  if (refusal) throw fail(402, refusal);
}

async function verified(jws: string, trust: Trust): Promise<Record<string, unknown>> {
  try {
    return await verifyAppleJws(jws, trust.root ? { root: trust.root } : {});
  } catch (error) {
    if (error instanceof AppleSignatureError) throw fail(400, 'This purchase is not signed by the App Store and has not been processed.');
    throw error;
  }
}

/** Reads a verified transaction and refuses everything that is not one of this app's subscriptions. */
function transaction(payload: Record<string, unknown>, expectedBundle: string): AppStoreTransaction {
  const parsed = appStoreTransaction(payload);
  if (!parsed) throw fail(400, 'This purchase is not a MilesToBooks subscription from the App Store.');
  if (parsed.bundleId !== expectedBundle) throw fail(400, 'This purchase belongs to another app.');
  return parsed;
}

async function apply(
  userId: string | null,
  strict: boolean,
  tx: AppStoreTransaction,
  renewalJws: string | undefined,
  notification: string | null,
  trust: Trust,
): Promise<string | null> {
  const product = APP_STORE_PRODUCTS[tx.productId];
  if (!product) throw fail(400, 'This App Store product is not a MilesToBooks subscription.');
  // Renewal details are optional extras: when they do not belong to this purchase they are left out.
  const renewal = renewalJws ? appStoreRenewal(await verified(renewalJws, trust), tx.originalTransactionId) : null;
  const iso = (ms: number | null): string | null => (ms === null ? null : new Date(ms).toISOString());

  const { data, error } = await supabaseAdmin.rpc('ritora_apply_app_store_transaction', {
    p_user: userId as string,
    p_strict: strict,
    p_original_transaction_id: tx.originalTransactionId,
    p_transaction_id: tx.transactionId,
    p_product_id: tx.productId,
    p_plan: product.plan,
    p_period: product.period,
    p_environment: tx.environment,
    p_purchased_at: new Date(tx.purchaseDate).toISOString(),
    p_expires_at: new Date(tx.expiresDate).toISOString(),
    p_revoked_at: iso(tx.revocationDate) as string,
    p_is_upgraded: tx.isUpgraded,
    p_signed_at: new Date(tx.signedDate).toISOString(),
    p_has_renewal: renewal !== null,
    p_will_renew: (renewal ? renewal.willRenew : null) as boolean,
    p_grace_expires_at: iso(renewal?.gracePeriodExpiresDate ?? null) as string,
    p_renewal_signed_at: iso(renewal?.signedDate ?? null) as string,
    p_notification: notification as string,
  });
  if (error) {
    if (error.message.includes('owned by another account')) throw fail(409, 'This App Store subscription is already linked to another MilesToBooks account.');
    if (error.message.includes('account is deleted')) throw fail(401, 'This account no longer exists.');
    throw new Error(`apply app store transaction: ${error.message}`);
  }
  return typeof data === 'string' ? data : null;
}

/** The iPhone app sends the signed transaction after a purchase, a restore or a renewal it noticed. */
export async function submitTransaction(caller: Caller, input: { signed_transaction: string; signed_renewal_info?: string | undefined }, trust: Trust = {}): Promise<Subscription> {
  const expectedBundle = bundleId(trust);
  const tx = transaction(await verified(input.signed_transaction, trust), expectedBundle);
  if (tx.appAccountToken && tx.appAccountToken.toLowerCase() !== caller.userId.toLowerCase()) {
    throw fail(409, 'This purchase was made for another MilesToBooks account.');
  }
  await apply(caller.userId, true, tx, input.signed_renewal_info, null, trust);
  return getSubscription(caller);
}

async function existingAccount(token: string | null): Promise<string | null> {
  if (!token || !UUID.test(token)) return null;
  const id = token.toLowerCase();
  const deleted = await supabaseAdmin.from('ritora_deleted_accounts').select('user_id').eq('user_id', id).maybeSingle();
  if (deleted.error) throw new Error(`deleted account lookup: ${deleted.error.message}`);
  if (deleted.data) return null;
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(id);
  return error || !data.user ? null : data.user.id;
}

/**
 * App Store Server Notifications (version 2). Apple calls this without a session, so the only proof
 * is Apple's signature on the notification and on the transaction inside it. Renewals, expiry,
 * refunds and cancellations all arrive as the new state of the transaction, which is stored as it is.
 */
export async function receiveNotification(signedPayload: string, trust: Trust = {}): Promise<void> {
  const expectedBundle = bundleId(trust);
  const payload = await verified(signedPayload, trust);
  const data = (typeof payload['data'] === 'object' && payload['data'] !== null ? payload['data'] : {}) as Record<string, unknown>;
  const type = typeof payload['notificationType'] === 'string' ? payload['notificationType'] : 'UNKNOWN';
  const subtype = typeof payload['subtype'] === 'string' ? `/${payload['subtype']}` : '';
  if (data['bundleId'] !== expectedBundle) throw fail(400, 'This notification belongs to another app.');
  const signedTransaction = data['signedTransactionInfo'];
  if (typeof signedTransaction !== 'string') return; // a TEST notification carries no purchase

  const verifiedTransaction = await verified(signedTransaction, trust);
  const parsed = appStoreTransaction(verifiedTransaction);
  // One-off purchases or products of another kind are not subscriptions of ours: accept and ignore.
  if (!parsed || !APP_STORE_PRODUCTS[parsed.productId]) return;
  const tx = transaction(verifiedTransaction, expectedBundle);
  const renewal = typeof data['signedRenewalInfo'] === 'string' ? data['signedRenewalInfo'] : undefined;
  await apply(await existingAccount(tx.appAccountToken), false, tx, renewal, `${type}${subtype}`.slice(0, 100), trust);
}
