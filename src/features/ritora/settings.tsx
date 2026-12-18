import { useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Download, LogOut, Trash2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { deleteAccountFn, exportAccountFn } from './api.functions';
import { PageHeading } from './shell';
import { IphoneSettings } from './iphone-settings';
import { IntegrationsSettings } from './integrations-settings';
import { SubscriptionSettings } from './subscription-settings';

export function SettingsPage({ email }: { email: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [password, setPassword] = useState('');

  async function exportData() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const json = await exportAccountFn();
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ritora-export.json';
      link.click();
      URL.revokeObjectURL(url);
      setNotice('Je gegevens zijn gedownload als ritora-export.json.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Exporteren mislukt.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const result = await deleteAccountFn({ data: { password } });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    queryClient.clear();
    await navigate({ to: '/', replace: true });
  }

  async function signOut() {
    queryClient.clear();
    await navigate({ to: '/auth', replace: true });
  }

  return (
    <>
      <PageHeading title="Instellingen" subtitle="Je account, je gegevens en wat er met ze gebeurt." />

      {error && (
        <div className="conflict-note" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="connection-bar ok" role="status">
          {notice}
        </div>
      )}

      <SubscriptionSettings />

      <IphoneSettings />

      <IntegrationsSettings />

      <section className="panel">
        <div className="panel-header">
          <div className="panel-heading">
            <User />
            Account
          </div>
        </div>
        <div className="trip-body">
          <div className="settings-section" style={{ paddingTop: 0 }}>
            <div className="settings-row">
              <div>
                E-mailadres
                <small>Het account waarmee je bij de RITORA-API inlogt.</small>
              </div>
              <strong>{email || '—'}</strong>
            </div>
            <div className="settings-row">
              <div>
                Uitloggen
                <small>Je sessie wordt beëindigd; je gegevens blijven staan.</small>
              </div>
              <Button variant="outline" size="sm" onClick={() => void signOut()}>
                <LogOut className="mr-2 size-4" />
                Uitloggen
              </Button>
            </div>
          </div>

          <div className="settings-section">
            <h2>Gegevens exporteren</h2>
            <div className="settings-row">
              <div>
                Alles downloaden
                <small>Je account, voertuigen, klanten, projecten en ritten als één JSON-bestand.</small>
              </div>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => void exportData()}>
                <Download className="mr-2 size-4" />
                Exporteren
              </Button>
            </div>
          </div>

          <div className="settings-section" style={{ borderBottom: 0 }}>
            <h2>Account verwijderen</h2>
            <form onSubmit={deleteAccount} className="flex flex-col gap-3">
              <p className="subtitle">
                De API vraagt om je wachtwoord voordat alles weggaat. Dit kan niet terugdraaien.
              </p>
              <label className="form-field">
                Wachtwoord
                <input
                  name="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>
              <div>
                <Button variant="destructive" size="sm" disabled={busy || password === ''} type="submit">
                  <Trash2 className="mr-2 size-4" />
                  Account definitief verwijderen
                </Button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
