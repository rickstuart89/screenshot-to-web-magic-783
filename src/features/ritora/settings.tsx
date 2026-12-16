import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Download, LogOut, Trash2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { deleteAccountFn, exportAccountFn } from './api.functions';
import { PageHeading } from './shell';

export function SettingsPage({ email }: { email: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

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

  async function deleteAccount() {
    if (!window.confirm('Weet je zeker dat je je RITORA-account en al je gegevens wilt verwijderen? Dit kan niet terugdraaien.')) return;
    setBusy(true);
    setError('');
    const result = await deleteAccountFn();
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
            <div className="settings-row">
              <div>
                Alles definitief verwijderen
                <small>Je RITORA-account en alle bijbehorende gegevens. Dit kan niet terugdraaien.</small>
              </div>
              <Button variant="destructive" size="sm" disabled={busy} onClick={() => void deleteAccount()}>
                <Trash2 className="mr-2 size-4" />
                Verwijderen
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
