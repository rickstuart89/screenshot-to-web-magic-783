import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Smartphone, Unplug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createIphoneCodeFn, unlinkIphoneFn } from './api.functions';
import { iphoneQuery } from './queries';
import { formatDateTime } from '@/lib/ritora/contract';
import type { IphonePairingCode } from '@/lib/ritora/iphone';

export function IphoneSettings() {
  const client = useQueryClient();
  const status = useQuery(iphoneQuery);
  const [code, setCode] = useState<IphonePairingCode | null>(null);
  const [error, setError] = useState('');
  const create = useServerFn(createIphoneCodeFn);
  const unlink = useServerFn(unlinkIphoneFn);
  const createMutation = useMutation({
    mutationFn: create,
    onMutate: () => { setError(''); setCode(null); },
    onSuccess: (result) => {
      if (!result.ok) { setError(result.message); return; }
      setCode(result.data);
      void client.invalidateQueries({ queryKey: iphoneQuery.queryKey });
    },
    onError: () => setError('De koppelcode kon niet worden aangemaakt. Probeer opnieuw.'),
  });
  const unlinkMutation = useMutation({
    mutationFn: unlink,
    onMutate: () => setError(''),
    onSuccess: (result) => {
      if (!result.ok) { setError(result.message); return; }
      setCode(null);
      void client.invalidateQueries({ queryKey: iphoneQuery.queryKey });
    },
    onError: () => setError('De koppeling kon niet worden verwijderd. Probeer opnieuw.'),
  });
  const linked = status.data?.linked;
  const busy = createMutation.isPending || unlinkMutation.isPending;

  return (
    <section className="panel mb-6" aria-labelledby="iphone-heading">
      <div className="panel-header">
        <h2 id="iphone-heading" className="panel-heading"><Smartphone />iPhone-koppeling</h2>
        <Button variant="ghost" size="sm" disabled={status.isFetching || busy} onClick={() => { setCode(null); void status.refetch(); }}>
          <RefreshCw className="mr-2 size-4" />Status vernieuwen
        </Button>
      </div>
      <div className="trip-body">
        {status.isPending ? <p className="subtitle">Koppeling ophalen…</p> : status.isError ? (
          <p className="form-error" role="alert">{status.error.message} De iPhone-status kon niet worden gecontroleerd.</p>
        ) : (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <strong className="block text-sm">{linked ? status.data.device_name : 'Geen iPhone gekoppeld'}</strong>
                <p className="subtitle">{linked && status.data.paired_at ? `Gekoppeld op ${formatDateTime(status.data.paired_at)}` : 'Koppel je iPhone met een tijdelijke code en hetzelfde RITORA-account.'}</p>
              </div>
              <span className={`tag self-start shrink-0 ${linked ? 'tag-green' : ''}`} role="status">{linked ? 'iPhone gekoppeld' : 'Niet gekoppeld'}</span>
            </div>
            <p className="subtitle mt-4">Open de RITORA-app op je iPhone, log in met hetzelfde account en voer daar de code in. De koppeling verschijnt pas na bevestiging vanuit de app. Dit is geen live verbindingsstatus. Website en iPhone delen nu je account en je voertuigen; ritten uit de iPhone-app komen hier nog niet allemaal binnen.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button size="sm" disabled={busy} onClick={() => createMutation.mutate(undefined)}>
                <Smartphone className="mr-2 size-4" />{createMutation.isPending ? 'Code aanmaken…' : linked ? 'Andere iPhone koppelen' : 'Koppelcode aanmaken'}
              </Button>
              {linked && <Button variant="outline" size="sm" disabled={busy} onClick={() => unlinkMutation.mutate(undefined)}><Unplug className="mr-2 size-4" />iPhone ontkoppelen</Button>}
            </div>
          </>
        )}
        {code && <div className="mt-5 rounded-md border border-border bg-background p-4">
          <div className="text-xs text-muted-foreground">Eenmalige koppelcode</div>
          <output aria-label="Koppelcode" className="mt-2 block break-all font-mono text-2xl tracking-widest">{code.code.match(/.{1,4}/g)?.join('-')}</output>
          <p className="subtitle">Geldig tot {formatDateTime(code.expires_at)} (10 minuten). Een nieuwe code vervangt de vorige.</p>
          <p className="subtitle">Na invoeren op je iPhone: kies ‘Status vernieuwen’. Heb je geen invoerveld in de iPhone-app? Dan moet die app eerst worden aangepast.</p>
        </div>}
        {error && <p className="form-error mt-3" role="alert">{error}</p>}
      </div>
    </section>
  );
}