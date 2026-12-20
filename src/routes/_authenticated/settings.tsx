import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Shell } from '@/features/ritora/shell';
import { SettingsPage } from '@/features/ritora/settings';
import { sessionQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/settings')({
  head: () => ({
    meta: [
      { title: 'Settings · MilesToBooks' },
      { name: 'description', content: 'Pair your iPhone, API details for connections, export your data and manage your account.' },
      { property: 'og:title', content: 'Settings · MilesToBooks' },
      { property: 'og:description', content: 'Your iPhone pairing, your account and your data.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(sessionQuery),
  component: Page,
  errorComponent: ({ error }) => (
    <div className="workspace">
      <h1>The settings could not be loaded</h1>
      <p className="subtitle">{error instanceof Error ? error.message : 'Try again.'}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">Not found</div>,
});

function Page() {
  const { data } = useSuspenseQuery(sessionQuery);
  return (
    <Shell title="Settings">
      <SettingsPage email={data.email} />
    </Shell>
  );
}
