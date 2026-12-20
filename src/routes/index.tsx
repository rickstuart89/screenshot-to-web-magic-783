import { createFileRoute } from '@tanstack/react-router';
import { Landing } from '@/features/ritora/landing';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'RITORA · Mileage from your iPhone to your bookkeeping' },
      {
        name: 'description',
        content:
          'Record your journeys on your iPhone, review every kilometre and mile in your web workspace, and connect your accounting software and other systems through the RITORA API.',
      },
      { property: 'og:title', content: 'RITORA · Mileage from your iPhone to your bookkeeping' },
      {
        property: 'og:description',
        content: 'Mileage that does not stay in your phone: iPhone app, web workspace and read-only connections for your bookkeeping.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Landing,
});
