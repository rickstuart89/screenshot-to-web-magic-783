import { createFileRoute } from '@tanstack/react-router';
import { Landing } from '@/features/ritora/landing';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'RITORA · Mileage tracking, made simple' },
      {
        name: 'description',
        content:
          'Keep every journey, kilometre and mile in one clear trip log, with business and private mileage separated and monthly and annual reports.',
      },
      { property: 'og:title', content: 'RITORA · Mileage tracking, made simple' },
      {
        property: 'og:description',
        content: 'Journeys, mileage, vehicles and reports in one place. One account for the web and iPhone app.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Landing,
});
