import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { CreditCard, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { subscriptionQuery } from './queries';
import { formatDateTime } from '@/lib/ritora/contract';
import { PERIOD_LABEL, PLAN_LABEL, type Subscription } from '@/lib/ritora/subscription';

function summary(data: Subscription): { title: string; detail: string; tag: string; good: boolean } {
  const plan = data.plan ? `${PLAN_LABEL[data.plan]}${data.period ? ` · ${PERIOD_LABEL[data.period]}` : ''}` : '';
  const until = data.expires_at ? formatDateTime(data.expires_at) : '';
  if (data.status === 'active') {
    return { title: plan, detail: data.will_renew === false ? `Cancelled. You keep access until ${until}.` : data.will_renew ? `Renews automatically on ${until}.` : `Runs until ${until}.`, tag: 'Active', good: true };
  }
  if (data.status === 'grace_period') {
    return { title: plan, detail: `The last payment through the App Store failed. You keep access until ${until}; check your payment details on your iPhone.`, tag: 'Payment failed', good: true };
  }
  const trialEnd = data.trial_ends_at ? formatDateTime(data.trial_ends_at) : '';
  if (data.access_status === 'trial') {
    return { title: 'Free trial', detail: `Your earlier 14-day free trial runs until ${trialEnd}. It cannot be extended or restarted.`, tag: 'Free trial', good: true };
  }
  if (data.status === 'expired') return { title: plan, detail: `This subscription expired on ${until}.`, tag: 'Expired', good: false };
  if (data.status === 'revoked') return { title: plan, detail: 'This purchase was refunded or revoked by the App Store.', tag: 'Revoked', good: false };
  if (trialEnd) {
    return { title: 'No subscription', detail: `Your earlier free trial ended on ${trialEnd}. No App Store subscription is known for this account.`, tag: 'Trial ended', good: false };
  }
  return { title: 'No subscription', detail: 'No App Store subscription is known for this account.', tag: 'No subscription', good: false };
}

export function SubscriptionSettings() {
  const status = useQuery(subscriptionQuery);
  const view = status.data ? summary(status.data) : null;

  return (
    <section className="panel mb-6" aria-labelledby="subscription-heading">
      <div className="panel-header">
        <h2 id="subscription-heading" className="panel-heading"><CreditCard />Subscription</h2>
        <Button variant="ghost" size="sm" disabled={status.isFetching} onClick={() => void status.refetch()}>
          <RefreshCw className="mr-2 size-4" />Refresh subscription
        </Button>
      </div>
      <div className="trip-body">
        {status.isPending ? <p className="subtitle">Loading subscription…</p> : status.isError || !view ? (
          <p className="form-error" role="alert">The subscription could not be loaded. Try again.</p>
        ) : (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <strong className="block text-sm">{view.title}</strong>
                <p className="subtitle">{view.detail}</p>
              </div>
              <span className={`tag self-start shrink-0 ${view.good ? 'tag-green' : ''}`} data-testid="subscription-status">{view.tag}</span>
            </div>
            {status.data.environment === 'Sandbox' && <p className="subtitle mt-3">This is a test purchase from the App Store test environment; nothing has been charged.</p>}
            <p className="subtitle mt-4">
              You take out and manage a subscription through the App Store in the MilesToBooks app on your iPhone, with the same account. The iPhone app has not been released yet. The website has no payment page of its own.
            </p>
            <p className="subtitle mt-2">
              Eligible new subscribers get 14 days free, starting only after they confirm a subscription through the App Store on iPhone. It then renews automatically at the price of the selected plan unless cancelled, and is managed under Subscriptions in your Apple account. Creating an account or pairing an iPhone starts no free period.
            </p>
            {!status.data.active && status.data.access_status !== 'trial' && (
              <p className="subtitle mt-2">Without an active subscription you can still sign in, view and delete your existing data, manage vehicles and download your account data. Adding or changing trips and opening reports need an active subscription; the iPhone app keeps new trips on the phone until then.</p>
            )}
            {status.data.active && <p className="subtitle mt-2">You cancel under Subscriptions in your Apple account. Deleting your account does not stop the subscription.</p>}
            <p className="subtitle mt-2">
              Help with purchases, restoring and cancelling: <Link to="/support" className="underline underline-offset-2">Support</Link>.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
