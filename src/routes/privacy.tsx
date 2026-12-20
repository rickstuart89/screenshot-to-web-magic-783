import { createFileRoute } from '@tanstack/react-router';
import { PrivacyPolicyPage } from '@/features/ritora/privacy-policy';

export const Route = createFileRoute('/privacy')({
  head: () => ({
    meta: [
      { title: 'Privacy policy · MilesToBooks' },
      {
        name: 'description',
        content: 'Read how MilesToBooks handles account, trip, location, subscription and website analytics data, and the privacy choices you have.',
      },
      { property: 'og:title', content: 'Privacy policy · MilesToBooks' },
      {
        property: 'og:description',
        content: 'How MilesToBooks handles your account, trip, location and subscription data.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: PrivacyPolicyPage,
});
