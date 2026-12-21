import { createFileRoute } from '@tanstack/react-router';
import { SupportPage } from '@/features/ritora/support-page';

export const Route = createFileRoute('/support')({
  head: () => ({
    meta: [
      { title: 'Support · MilesToBooks' },
      {
        name: 'description',
        content: 'Help with signing in, pairing your iPhone, location, synchronisation, restoring purchases and cancelling your MilesToBooks subscription.',
      },
      { property: 'og:title', content: 'Support · MilesToBooks' },
      {
        property: 'og:description',
        content: 'Contact MAN AND CAM and find answers about your MilesToBooks account, iPhone app and App Store subscription.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: SupportPage,
});
