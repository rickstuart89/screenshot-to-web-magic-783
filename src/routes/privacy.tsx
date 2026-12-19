import { createFileRoute } from '@tanstack/react-router';
import { PrivacyPolicyPage } from '@/features/ritora/privacy-policy';

export const Route = createFileRoute('/privacy')({
  head: () => ({
    meta: [
      { title: 'Privacy policy · RITORA' },
      {
        name: 'description',
        content: 'Read how RITORA handles account, trip, location, subscription and website analytics data, and the privacy choices you have.',
      },
      { property: 'og:title', content: 'Privacy policy · RITORA' },
      {
        property: 'og:description',
        content: 'How RITORA handles your account, trip, location and subscription data.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: PrivacyPolicyPage,
});
