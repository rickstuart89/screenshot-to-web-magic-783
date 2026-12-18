import { createFileRoute } from '@tanstack/react-router';
import { Landing } from '@/features/ritora/landing';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'RITORA · Rittenregistratie voor iedereen' },
      {
        name: 'description',
        content:
          'Leg ritten en kilometers vast, houd zakelijk en privé gescheiden en bekijk maand- en jaaroverzichten. Voor ondernemers en iedereen die rijdt.',
      },
      { property: 'og:title', content: 'RITORA · Rittenregistratie voor iedereen' },
      {
        property: 'og:description',
        content: 'Ritten, kilometers, voertuigen en rapporten op één plek. Website en iPhone-app met één account.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Landing,
});
