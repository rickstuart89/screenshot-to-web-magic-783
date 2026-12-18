import { createFileRoute, Link } from '@tanstack/react-router';
import { AuthForm } from '@/features/ritora/auth-form';

export const Route = createFileRoute('/auth')({
  ssr: false,
  head: () => ({
    meta: [
      { title: 'Sign in · RITORA' },
      { name: 'description', content: 'Sign in to your RITORA account to see trips, kilometres and reports.' },
      { property: 'og:title', content: 'Sign in · RITORA' },
      { property: 'og:description', content: 'Sign in to your RITORA account.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: () => (
    <main className="workspace">
      <div className="text-center mt-8">
        <Link to="/" className="brand-word" aria-label="Back to the RITORA home page">
          RITORA<span>.</span>
        </Link>
      </div>
      <section className="panel auth-box">
        <AuthForm />
      </section>
    </main>
  ),
});
