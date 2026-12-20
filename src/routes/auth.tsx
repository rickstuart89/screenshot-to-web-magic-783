import { createFileRoute, Link } from '@tanstack/react-router';
import { AuthForm } from '@/features/ritora/auth-form';
import { oauthReturnPath } from '@/lib/oauth-return-path';

export const Route = createFileRoute('/auth')({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { next?: string } => {
    const next = oauthReturnPath(search['next']);
    return next === '/' ? {} : { next };
  },
  head: () => ({
    meta: [
      { title: 'Sign in · MilesToBooks' },
      { name: 'description', content: 'Sign in to your MilesToBooks account to see trips, kilometres and reports.' },
      { property: 'og:title', content: 'Sign in · MilesToBooks' },
      { property: 'og:description', content: 'Sign in to your MilesToBooks account.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { next } = Route.useSearch();
  return (
    <main className="workspace">
      <div className="text-center mt-8">
        <Link to="/" className="brand-word" aria-label="Back to the MilesToBooks home page">
          MilesToBooks<span>.</span>
        </Link>
      </div>
      <section className="panel auth-box">
        <AuthForm next={next ?? ''} />
      </section>
    </main>
  );
}
