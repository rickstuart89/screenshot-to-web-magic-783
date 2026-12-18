import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Shell } from '@/features/ritora/shell';
import { ProjectsPage } from '@/features/ritora/projects';
import { customersQuery, projectsQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/projects')({
  head: () => ({
    meta: [
      { title: 'Projects · RITORA' },
      { name: 'description', content: 'Projects you can link to a trip.' },
      { property: 'og:title', content: 'Projects · RITORA' },
      { property: 'og:description', content: 'Projects you can link to a trip.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(projectsQuery), context.queryClient.ensureQueryData(customersQuery)]),
  component: Page,
  errorComponent: ({ error }) => (
    <div className="workspace">
      <h1>The data could not be loaded</h1>
      <p className="subtitle">{error instanceof Error ? error.message : 'Try again.'}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">Not found</div>,
});

function Page() {
  const { data: projects } = useSuspenseQuery(projectsQuery);
  const { data: customers } = useSuspenseQuery(customersQuery);
  return (
    <Shell title="Projects">
      <ProjectsPage projects={projects} customers={customers} />
    </Shell>
  );
}
