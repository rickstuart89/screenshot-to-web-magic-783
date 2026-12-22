import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Smartphone, Unplug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createIphoneCodeFn, unlinkIphoneFn } from './api.functions';
import { iphoneQuery } from './queries';
import { formatDateTime } from '@/lib/ritora/contract';
import type { IphonePairingCode } from '@/lib/ritora/iphone';
import { BrandIcon } from './brand-icon';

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
    onError: () => setError('The pairing code could not be created. Try again.'),
  });
  const unlinkMutation = useMutation({
    mutationFn: unlink,
    onMutate: () => setError(''),
    onSuccess: (result) => {
      if (!result.ok) { setError(result.message); return; }
      setCode(null);
      void client.invalidateQueries({ queryKey: iphoneQuery.queryKey });
    },
    onError: () => setError('The pairing could not be removed. Try again.'),
  });
  const linked = status.data?.linked;
  const busy = createMutation.isPending || unlinkMutation.isPending;

  return (
    <section className="panel mb-6" aria-labelledby="iphone-heading">
      <div className="panel-header">
        <h2 id="iphone-heading" className="panel-heading"><BrandIcon className="size-8" />iPhone pairing</h2>
        <Button variant="ghost" size="sm" disabled={status.isFetching || busy} onClick={() => { setCode(null); void status.refetch(); }}>
          <RefreshCw className="mr-2 size-4" />Refresh status
        </Button>
      </div>
      <div className="trip-body">
        {status.isPending ? <p className="subtitle">Loading pairing…</p> : status.isError ? (
          <p className="form-error" role="alert">{status.error.message} The iPhone status could not be checked.</p>
        ) : (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <strong className="block text-sm">{linked ? status.data.device_name : 'No iPhone paired'}</strong>
                <p className="subtitle">{linked && status.data.paired_at ? `Paired on ${formatDateTime(status.data.paired_at)}` : 'Pair your iPhone with a temporary code and the same MilesToBooks account.'}</p>
              </div>
              <span className={`tag self-start shrink-0 ${linked ? 'tag-green' : ''}`} role="status">{linked ? 'iPhone paired' : 'Not paired'}</span>
            </div>
            <p className="subtitle mt-4">Open the MilesToBooks app on your iPhone, sign in with the same account and enter the code there. The pairing only appears after confirmation from the app. This is not a live connection status. The website and the iPhone now share your account and your vehicles; trips from the iPhone app do not all arrive here yet.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button size="sm" disabled={busy} onClick={() => createMutation.mutate(undefined)}>
                <Smartphone className="mr-2 size-4" />{createMutation.isPending ? 'Creating code…' : linked ? 'Pair another iPhone' : 'Create pairing code'}
              </Button>
              {linked && <Button variant="outline" size="sm" disabled={busy} onClick={() => unlinkMutation.mutate(undefined)}><Unplug className="mr-2 size-4" />Unpair iPhone</Button>}
            </div>
          </>
        )}
        {code && <div className="mt-5 rounded-md border border-border bg-background p-4">
          <div className="text-xs text-muted-foreground">One-time pairing code</div>
          <output aria-label="Pairing code" className="mt-2 block break-all font-mono text-2xl tracking-widest">{code.code.match(/.{1,4}/g)?.join('-')}</output>
          <p className="subtitle">Valid until {formatDateTime(code.expires_at)} (10 minutes). A new code replaces the previous one.</p>
          <p className="subtitle">After entering it on your iPhone: choose ‘Refresh status’. No entry field in the iPhone app? Then that app needs to be updated first.</p>
        </div>}
        {error && <p className="form-error mt-3" role="alert">{error}</p>}
      </div>
    </section>
  );
}
