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
import { DistanceSettings } from './distance-settings';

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
      setNotice('Your data has been downloaded as ritora-export.json.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Exporting failed.');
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
      <PageHeading title="Settings" subtitle="Your account, your data and what happens to it." />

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

      <DistanceSettings />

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
                Email address
                <small>The account you sign in to the RITORA API with.</small>
              </div>
              <strong>{email || '—'}</strong>
            </div>
            <div className="settings-row">
              <div>
                Sign out
                <small>Your session ends; your data stays.</small>
              </div>
              <Button variant="outline" size="sm" onClick={() => void signOut()}>
                <LogOut className="mr-2 size-4" />
                Sign out
              </Button>
            </div>
          </div>

          <div className="settings-section">
            <h2>Export your data</h2>
            <div className="settings-row">
              <div>
                Download everything
                <small>Your account, vehicles, customers, projects and trips as one JSON file.</small>
              </div>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => void exportData()}>
                <Download className="mr-2 size-4" />
                Export
              </Button>
            </div>
          </div>

          <div className="settings-section" style={{ borderBottom: 0 }}>
            <h2>Delete account</h2>
            <form onSubmit={deleteAccount} className="flex flex-col gap-3">
              <p className="subtitle">
                The API asks for your password before everything goes. This cannot be undone.
              </p>
              <label className="form-field">
                Password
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
                  Delete account for good
                </Button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
