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
    onError: () => setError('De sleutel kon niet worden aangemaakt. Probeer opnieuw.'),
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
    onError: () => setError('De sleutel kon niet worden ingetrokken. Probeer opnieuw.'),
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
      setError('Kopiëren lukte niet. Selecteer de sleutel en kopieer hem handmatig.');
    }
  }

  return (
    <div className="settings-section">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <KeyRound className="size-4 shrink-0" />
        Sleutels voor externe systemen
      </h3>
      <p className="subtitle mt-2">
        Geef elk systeem, zoals je boekhouding, een eigen sleutel. Een sleutel kan alleen lezen: ritten, voertuigen, klanten, projecten en
        rapporten. Wijzigen, exporteren van je account en je iPhone-koppeling kan er niet mee. Intrekken werkt direct.
      </p>

      <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="form-field min-w-0 sm:flex-1">
          Naam van de koppeling
          <input name="key-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder="Bijvoorbeeld: Boekhouding" />
        </label>
        <Button size="sm" type="submit" disabled={busy || name.trim() === ''}>
          <Plus className="mr-2 size-4" />
          {createMutation.isPending ? 'Sleutel aanmaken…' : 'Sleutel aanmaken'}
        </Button>
      </form>

      {created && (
        <div className="mt-4 rounded-md border border-border bg-background p-4">
          <div className="text-xs text-muted-foreground">Nieuwe sleutel voor {created.name}</div>
          <output aria-label="Nieuwe sleutel" className="mt-2 block break-all font-mono text-sm">
            {created.key}
          </output>
          <p className="subtitle mt-2">
            Kopieer de sleutel nu en bewaar hem veilig. Hij wordt hierna niet meer getoond; ben je hem kwijt, trek hem dan in en maak een nieuwe.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button variant="outline" size="sm" onClick={() => void copy(created.key)}>
              <Copy className="mr-2 size-4" />
              {copied ? 'Gekopieerd' : 'Sleutel kopiëren'}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setCreated(null)}>
              Ik heb hem bewaard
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
          <p className="subtitle">Sleutels ophalen…</p>
        ) : keys.isError ? (
          <p className="form-error" role="alert">
            De sleutels konden niet worden opgehaald. {keys.error.message}
          </p>
        ) : keys.data.length === 0 ? (
          <p className="subtitle">Er zijn nog geen sleutels aangemaakt.</p>
        ) : (
          <ul aria-label="Sleutels">
            {keys.data.map((key) => (
              <li key={key.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-border py-3">
                <div className="min-w-0">
                  <strong className="block truncate text-sm">{key.name}</strong>
                  <div className="subtitle">
                    <code className="font-mono">{key.key_prefix}…</code> · aangemaakt {formatDateTime(key.created_at)} ·{' '}
                    {key.last_used_at ? `laatst gebruikt ${formatDateTime(key.last_used_at)}` : 'nog niet gebruikt'}
                  </div>
                </div>
                {key.revoked_at ? (
                  <span className="tag shrink-0">Ingetrokken</span>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    disabled={busy}
                    aria-label={`Sleutel ${key.name} intrekken`}
                    onClick={() => revokeMutation.mutate({ data: { id: key.id } })}
                  >
                    <Trash2 className="mr-2 size-4" />
                    Intrekken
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
