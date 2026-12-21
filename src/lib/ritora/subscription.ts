/** Subscriptions are bought in the iPhone app through the App Store; the website only shows the result. */
export type Plan = 'personal' | 'business';
export type Period = 'monthly' | 'yearly';
export type SubscriptionStatus = 'none' | 'active' | 'grace_period' | 'expired' | 'revoked';

export interface Subscription {
  /** True while the account has a paid plan, including Apple's grace period after a failed renewal. */
  active: boolean;
  status: SubscriptionStatus;
  plan: Plan | null;
  period: Period | null;
  product_id: string | null;
  expires_at: string | null;
  will_renew: boolean | null;
  /** "Sandbox" marks a test purchase (TestFlight, App Review). */
  environment: 'Production' | 'Sandbox' | null;
  /** The value the iPhone app passes as appAccountToken when buying, so the purchase belongs to this account. */
  app_account_token: string;
  /**
   * Legacy only: the free period an account was granted from its registration before 2026-12-21.
   * Null for every account without one. New trials are Apple's introductory offer and arrive as an
   * active subscription, never through these fields.
   */
  trial_started_at: string | null;
  trial_ends_at: string | null;
  /** What applies now: a verified subscription wins over a legacy trial; without either, `expired`, `revoked` or `none`. */
  access_status: AccessStatus;
  /** Always true: signing in, viewing existing data and account management stay open without access. */
  can_use_website: boolean;
  /** True for a verified subscription (introductory period included), its grace period or a running legacy trial. When false the server refuses new or changed trip data (402). */
  can_sync: boolean;
  /** Same condition as `can_sync`. When false the server refuses the reports (402); the account export stays open. */
  can_export: boolean;
}

export type AccessStatus = 'trial' | 'active' | 'grace_period' | 'expired' | 'revoked' | 'none';
export interface AccountTrial {
  trial_started_at: string;
  trial_ends_at: string;
}

/**
 * The server decides access from the verified App Store subscription and, for older accounts, the
 * legacy trial that was already granted; never from what a client says. Nothing here grants free time:
 * registering, pairing, first use or a new device give `none` until Apple confirms a subscription.
 */
export function accessStatus(status: SubscriptionStatus, trial: AccountTrial | null, now: Date): AccessStatus {
  if (status === 'active' || status === 'grace_period') return status;
  if (trial && Date.parse(trial.trial_ends_at) > now.getTime()) return 'trial';
  if (status === 'revoked' || status === 'expired') return status;
  return trial ? 'expired' : 'none';
}

function entitlements(status: SubscriptionStatus, trial: AccountTrial | null, now: Date) {
  const access = accessStatus(status, trial, now);
  const allowed = access === 'trial' || access === 'active' || access === 'grace_period';
  return {
    trial_started_at: trial?.trial_started_at ?? null,
    trial_ends_at: trial?.trial_ends_at ?? null,
    access_status: access,
    can_use_website: true,
    can_sync: allowed,
    can_export: allowed,
  };
}

/**
 * Bundle identifier of the RITORA iPhone app, as reported by the iPhone side on 2026-12-18.
 * Purchases and notifications of any other app are refused; left empty, the API refuses all of them.
 */
export const APP_STORE_BUNDLE_ID: string = 'nl.manandcam.ritora';

/** The four App Store products; a product id that is not listed here never gives access. */
export const APP_STORE_PRODUCTS: Readonly<Record<string, { plan: Plan; period: Period }>> = {
  'ritora.persoonlijk.maand': { plan: 'personal', period: 'monthly' },
  'ritora.persoonlijk.jaar': { plan: 'personal', period: 'yearly' },
  'ritora.zakelijk.maand': { plan: 'business', period: 'monthly' },
  'ritora.zakelijk.jaar': { plan: 'business', period: 'yearly' },
};

export const PLAN_LABEL: Record<Plan, string> = { personal: 'Personal', business: 'Business' };
export const PERIOD_LABEL: Record<Period, string> = { monthly: 'per month', yearly: 'per year' };

export interface SubscriptionRow {
  product_id: string;
  plan: Plan;
  period: Period;
  environment: 'Production' | 'Sandbox';
  expires_at: string;
  revoked_at: string | null;
  is_upgraded: boolean;
  will_renew: boolean | null;
  grace_expires_at: string | null;
}

export function rowStatus(row: SubscriptionRow, now: Date): SubscriptionStatus {
  if (row.revoked_at) return 'revoked';
  if (row.is_upgraded) return 'expired';
  if (Date.parse(row.expires_at) > now.getTime()) return 'active';
  if (row.grace_expires_at && Date.parse(row.grace_expires_at) > now.getTime()) return 'grace_period';
  return 'expired';
}

const RANK: Record<SubscriptionStatus, number> = { active: 3, grace_period: 2, expired: 1, revoked: 0, none: 0 };

/**
 * What the account is entitled to right now. A refunded, replaced or lapsed purchase gives nothing;
 * with several purchases the one that gives access wins, then the larger plan, then the latest end date.
 */
export function subscriptionView(rows: readonly SubscriptionRow[], userId: string, now: Date, trial: AccountTrial | null = null): Subscription {
  const none: Subscription = { active: false, status: 'none', plan: null, period: null, product_id: null, expires_at: null, will_renew: null, environment: null, app_account_token: userId, ...entitlements('none', trial, now) };
  let best: { row: SubscriptionRow; status: SubscriptionStatus } | null = null;
  for (const row of rows) {
    const status = rowStatus(row, now);
    const key = [RANK[status], row.plan === 'business' ? 1 : 0, Date.parse(row.expires_at)] as const;
    const bestKey = best ? ([RANK[best.status], best.row.plan === 'business' ? 1 : 0, Date.parse(best.row.expires_at)] as const) : null;
    if (!bestKey || key[0] > bestKey[0] || (key[0] === bestKey[0] && (key[1] > bestKey[1] || (key[1] === bestKey[1] && key[2] > bestKey[2])))) best = { row, status };
  }
  if (!best) return none;
  const { row, status } = best;
  const active = status === 'active' || status === 'grace_period';
  return {
    active,
    status,
    plan: row.plan,
    period: row.period,
    product_id: row.product_id,
    expires_at: status === 'grace_period' && row.grace_expires_at ? row.grace_expires_at : row.expires_at,
    will_renew: active ? row.will_renew : false,
    environment: row.environment,
    app_account_token: userId,
    ...entitlements(status, trial, now),
  };
}
