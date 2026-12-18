import { createFileRoute, Link } from '@tanstack/react-router';
import { AuthForm } from '@/features/ritora/auth-form';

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
      <div className="text-center mt-8">
        <Link to="/" className="brand-word" aria-label="Terug naar de startpagina van RITORA">
          RITORA<span>.</span>
        </Link>
      </div>
      <section className="panel auth-box">
        <AuthForm />
      </section>
    </main>
  ),
});
