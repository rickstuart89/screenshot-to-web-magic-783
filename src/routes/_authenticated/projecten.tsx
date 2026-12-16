import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Shell } from '@/features/ritora/shell';
import { ProjectsPage } from '@/features/ritora/projects';
import { customersQuery, projectsQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/projecten')({
  head: () => ({
    meta: [
      { title: 'Projecten · RITORA' },
      { name: 'description', content: 'Projecten die je aan een rit kunt koppelen.' },
      { property: 'og:title', content: 'Projecten · RITORA' },
      { property: 'og:description', content: 'Projecten die je aan een rit kunt koppelen.' },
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
      <h1>Gegevens konden niet laden</h1>
      <p className="subtitle">{error instanceof Error ? error.message : 'Probeer opnieuw.'}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">Niet gevonden</div>,
});

function Page() {
  const { data: projects } = useSuspenseQuery(projectsQuery);
  const { data: customers } = useSuspenseQuery(customersQuery);
  return (
    <Shell title="Projecten">
      <ProjectsPage projects={projects} customers={customers} />
    </Shell>
  );
}
