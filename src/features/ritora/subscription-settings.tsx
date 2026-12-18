import { useQuery } from '@tanstack/react-query';
import { CreditCard, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { subscriptionQuery } from './queries';
import { formatDateTime } from '@/lib/ritora/contract';
import { PERIOD_LABEL, PLAN_LABEL, type Subscription } from '@/lib/ritora/subscription';

function summary(data: Subscription): { title: string; detail: string; tag: string; good: boolean } {
  const plan = data.plan ? `${PLAN_LABEL[data.plan]}${data.period ? ` · ${PERIOD_LABEL[data.period]}` : ''}` : '';
  const until = data.expires_at ? formatDateTime(data.expires_at) : '';
  if (data.status === 'active') {
    return { title: plan, detail: data.will_renew === false ? `Opgezegd. Je houdt toegang tot ${until}.` : data.will_renew ? `Wordt automatisch verlengd op ${until}.` : `Loopt tot ${until}.`, tag: 'Actief', good: true };
  }
  if (data.status === 'grace_period') {
    return { title: plan, detail: `De laatste betaling via de App Store is niet gelukt. Je houdt toegang tot ${until}; controleer je betaalgegevens op je iPhone.`, tag: 'Betaling mislukt', good: true };
  }
  if (data.status === 'expired') return { title: plan, detail: `Dit abonnement is verlopen op ${until}.`, tag: 'Verlopen', good: false };
  if (data.status === 'revoked') return { title: plan, detail: 'Deze aankoop is door de App Store terugbetaald of ingetrokken.', tag: 'Ingetrokken', good: false };
  return { title: 'Geen abonnement', detail: 'Bij dit account is geen App Store-abonnement bekend.', tag: 'Geen abonnement', good: false };
}

export function SubscriptionSettings() {
  const status = useQuery(subscriptionQuery);
  const view = status.data ? summary(status.data) : null;

  return (
    <section className="panel mb-6" aria-labelledby="subscription-heading">
      <div className="panel-header">
        <h2 id="subscription-heading" className="panel-heading"><CreditCard />Abonnement</h2>
        <Button variant="ghost" size="sm" disabled={status.isFetching} onClick={() => void status.refetch()}>
          <RefreshCw className="mr-2 size-4" />Abonnement vernieuwen
        </Button>
      </div>
      <div className="trip-body">
        {status.isPending ? <p className="subtitle">Abonnement ophalen…</p> : status.isError || !view ? (
          <p className="form-error" role="alert">Het abonnement kon niet worden opgehaald. Probeer het opnieuw.</p>
        ) : (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <strong className="block text-sm">{view.title}</strong>
                <p className="subtitle">{view.detail}</p>
              </div>
              <span className={`tag self-start shrink-0 ${view.good ? 'tag-green' : ''}`} data-testid="subscription-status">{view.tag}</span>
            </div>
            {status.data.environment === 'Sandbox' && <p className="subtitle mt-3">Dit is een testaankoop uit de App Store-testomgeving; er is niets afgeschreven.</p>}
            <p className="subtitle mt-4">
              Een abonnement sluit je af en beheer je via de App Store in de RITORA-app op je iPhone, met hetzelfde account. Dat onderdeel van de iPhone-app is nog niet beschikbaar. De website heeft geen eigen betaalpagina, en de pakketten beperken hier nu nog geen functies.
            </p>
            {status.data.active && <p className="subtitle mt-2">Opzeggen doe je bij Abonnementen in de App Store. Je account verwijderen stopt het abonnement niet.</p>}
          </>
        )}
      </div>
    </section>
  );
}
