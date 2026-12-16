import { createFileRoute } from '@tanstack/react-router';
import { AuthForm } from '@/features/ritora/auth-form';
import { ConnectionBanner } from '@/features/ritora/shell';

export const Route = createFileRoute('/auth')({
  ssr: false,
  head: () => ({
    meta: [
      { title: 'Inloggen · RITORA' },
      { name: 'description', content: 'Log in op je RITORA-account om ritten, kilometers en rapporten te zien.' },
      { property: 'og:title', content: 'Inloggen · RITORA' },
      { property: 'og:description', content: 'Log in op je RITORA-account.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: () => (
    <main className="workspace">
      <div className="brand-word text-center mt-8">
        RITORA<span className="text-primary">.</span>
      </div>
      <div style={{ maxWidth: 440, margin: '24px auto 0' }}>
        <ConnectionBanner />
      </div>
      <section className="panel auth-box">
        <AuthForm />
      </section>
    </main>
  ),
});
