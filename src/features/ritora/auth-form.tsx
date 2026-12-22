import { useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { loginFn, registerFn } from './api.functions';
import { BrandIcon } from './brand-icon';

/** `next` is an already validated path on this site to return to after signing in. */
export function AuthForm({ next = '' }: { next?: string }) {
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
    const email = String(fields.get('email') ?? '');
    const password = String(fields.get('password') ?? '');

    const result =
      mode === 'login'
        ? await loginFn({ data: { email, password } })
        : await registerFn({ data: { email, password, full_name: String(fields.get('full_name') ?? '') } });
    setBusy(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    queryClient.clear();

    if (!result.signedIn) {
      setNotice('Account created. Sign in to continue.');
      setMode('login');
      return;
    }

    if (next && next !== '/') {
      // A connection request from an assistant waits at this address, with its request id.
      await navigate({ href: next, replace: true });
      return;
    }
    await navigate({ to: '/dashboard', replace: true });
  }

  return (
    <>
      <div className="text-primary mb-6">
        <BrandIcon className="size-14" />
      </div>
      <h1>{mode === 'signup' ? 'Create your MilesToBooks account.' : 'Welcome back.'}</h1>
      <p className="subtitle mb-7">
        {next.startsWith('/.lovable/oauth/consent')
          ? 'Sign in to continue connecting your assistant.'
          : mode === 'signup'
            ? 'One account for the website and the iPhone app. Creating an account starts no free period and no subscription.'
            : 'Your trips and kilometres, in one place.'}
      </p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {mode === 'signup' && (
          <label className="form-field">
            Name
            <input name="full_name" required autoComplete="name" placeholder="First and last name" />
          </label>
        )}
        <label className="form-field">
          Email address
          <input name="email" type="email" required autoComplete="email" placeholder="you@company.com" />
        </label>
        <label className="form-field">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={mode === 'signup' ? 12 : 1}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </label>
        {mode === 'signup' && <p className="text-xs text-muted-foreground">The password must be at least 12 characters long.</p>}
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
          {busy ? 'One moment…' : mode === 'login' ? 'Sign in' : 'Create account'}
          <ArrowRight />
        </Button>
      </form>
      <div className="text-center mt-6 text-xs text-muted-foreground">
        {mode === 'login' ? 'No account yet?' : ''}
        <Button
          variant="link"
          size="sm"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setNotice('');
            setError('');
          }}
        >
          {mode === 'login' ? 'Create account' : 'Back to sign in'}
        </Button>
      </div>
    </>
  );
}
