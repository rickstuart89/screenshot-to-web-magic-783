import { useState, type FormEvent } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, KeyRound, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/ritora/contract';
import type { NewIntegrationKey } from '@/lib/ritora/integrations';
import { createIntegrationKeyFn, revokeIntegrationKeyFn } from './api.functions';
import { integrationKeysQuery } from './queries';

export function IntegrationKeys() {
  const client = useQueryClient();
  const keys = useQuery(integrationKeysQuery);
  const [name, setName] = useState('');
  const [created, setCreated] = useState<NewIntegrationKey | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const create = useServerFn(createIntegrationKeyFn);
  const revoke = useServerFn(revokeIntegrationKeyFn);
  const refresh = () => void client.invalidateQueries({ queryKey: integrationKeysQuery.queryKey });

  const createMutation = useMutation({
    mutationFn: create,
    onMutate: () => {
      setError('');
      setCreated(null);
      setCopied(false);
    },
    onSuccess: (result) => {
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setCreated(result.data);
      setName('');
      refresh();
    },
    onError: () => setError('The key could not be created. Try again.'),
  });
  const revokeMutation = useMutation({
    mutationFn: revoke,
    onMutate: () => setError(''),
    onSuccess: (result, variables) => {
      if (!result.ok) {
        setError(result.message);
        return;
      }
      if (created?.id === variables.data.id) setCreated(null);
      refresh();
    },
    onError: () => setError('The key could not be revoked. Try again.'),
  });
  const busy = createMutation.isPending || revokeMutation.isPending;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() !== '') createMutation.mutate({ data: { name } });
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setError('Copying did not work. Select the key and copy it manually.');
    }
  }

  return (
    <div className="settings-section">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <KeyRound className="size-4 shrink-0" />
        Keys for external systems
      </h3>
      <p className="subtitle mt-2">
        Create one key for each system, so you can stop one connection without affecting the others. Creating a key does
        not connect the software yet: copy it into the receiving software using the steps above. Keys can read permitted
        records, including older records retained from removed screens, but cannot change them. Reports need valid access.
      </p>

      <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="form-field min-w-0 sm:flex-1">
          Name of the connection
          <input name="key-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder="For example: Accounting" />
        </label>
        <Button size="sm" type="submit" disabled={busy || name.trim() === ''}>
          <Plus className="mr-2 size-4" />
          {createMutation.isPending ? 'Creating key…' : 'Create key'}
        </Button>
      </form>

      {created && (
        <div className="mt-4 rounded-md border border-border bg-background p-4">
          <div className="text-xs text-muted-foreground">New key for {created.name}</div>
          <output aria-label="New key" className="mt-2 block break-all font-mono text-sm">
            {created.key}
          </output>
          <p className="subtitle mt-2">
            Copy the key now and store it safely. It is not shown again afterwards; if you lose it, revoke it and create a new one.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button variant="outline" size="sm" onClick={() => void copy(created.key)}>
              <Copy className="mr-2 size-4" />
              {copied ? 'Copied' : 'Copy key'}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setCreated(null)}>
              I have stored it
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p className="form-error mt-3" role="alert">
          {error}
        </p>
      )}

      <div className="mt-4">
        {keys.isPending ? (
          <p className="subtitle">Loading keys…</p>
        ) : keys.isError ? (
          <p className="form-error" role="alert">
            The keys could not be loaded. {keys.error.message}
          </p>
        ) : keys.data.length === 0 ? (
          <p className="subtitle">No keys have been created yet.</p>
        ) : (
          <ul aria-label="Keys">
            {keys.data.map((key) => (
              <li key={key.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-border py-3">
                <div className="min-w-0">
                  <strong className="block truncate text-sm">{key.name}</strong>
                  <div className="subtitle">
                    <code className="font-mono">{key.key_prefix}…</code> · created {formatDateTime(key.created_at)} ·{' '}
                    {key.last_used_at ? `last used ${formatDateTime(key.last_used_at)}` : 'not used yet'}
                  </div>
                </div>
                {key.revoked_at ? (
                  <span className="tag shrink-0">Revoked</span>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    disabled={busy}
                    aria-label={`Revoke key ${key.name}`}
                    onClick={() => revokeMutation.mutate({ data: { id: key.id } })}
                  >
                    <Trash2 className="mr-2 size-4" />
                    Revoke
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
