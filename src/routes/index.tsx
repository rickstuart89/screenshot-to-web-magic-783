import { createFileRoute } from '@tanstack/react-router';
import { Landing } from '@/features/ritora/landing';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'RITORA · Trip logging for everyone' },
      {
        name: 'description',
        content:
          'Log trips and kilometres, keep business and private apart and see monthly and yearly overviews. For entrepreneurs and everyone who drives.',
      },
      { property: 'og:title', content: 'RITORA · Trip logging for everyone' },
      {
        property: 'og:description',
        content: 'Trips, kilometres, vehicles and reports in one place. Website and iPhone app with one account.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Landing,
});
