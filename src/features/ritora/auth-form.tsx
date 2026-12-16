import { useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { loginFn, registerFn } from './api.functions';

export function AuthForm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const fields = new FormData(event.currentTarget);
    const data = { email: String(fields.get('email') ?? ''), password: String(fields.get('password') ?? '') };

    const result = mode === 'login' ? await loginFn({ data }) : await registerFn({ data });
    setBusy(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    queryClient.clear();

    if ('needsVerification' in result && result.needsVerification) {
      setNotice('Account aangemaakt. Bevestig je e-mailadres voordat je inlogt.');
      setMode('login');
      return;
    }

    await navigate({ to: '/dashboard', replace: true });
  }

  return (
    <>
      <div className="text-primary mb-6">
        <ShieldCheck className="size-8" />
      </div>
      <h1>{mode === 'signup' ? 'Maak je RITORA-account aan.' : 'Welkom terug.'}</h1>
      <p className="subtitle mb-7">
        {mode === 'signup' ? 'Eén account voor de website en de iPhone-app.' : 'Je ritten en kilometers, op één plek.'}
      </p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="form-field">
          E-mailadres
          <input name="email" type="email" required autoComplete="email" placeholder="jij@bedrijf.nl" />
        </label>
        <label className="form-field">
          Wachtwoord
          <input name="password" type="password" required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="text-xs text-primary" role="status">
            <Mail className="inline size-4 mr-2" />
            {notice}
          </p>
        )}
        <Button disabled={busy} className="h-11" type="submit">
          {busy ? 'Even geduld…' : mode === 'login' ? 'Inloggen' : 'Account aanmaken'}
          <ArrowRight />
        </Button>
      </form>
      <div className="text-center mt-6 text-xs text-muted-foreground">
        {mode === 'login' ? 'Nog geen account?' : ''}
        <Button
          variant="link"
          size="sm"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setNotice('');
            setError('');
          }}
        >
          {mode === 'login' ? 'Account aanmaken' : 'Terug naar inloggen'}
        </Button>
      </div>
    </>
  );
}
