import { createFileRoute } from '@tanstack/react-router';
import { TermsOfUsePage } from '@/features/ritora/terms-of-use';

export const Route = createFileRoute('/terms')({
  head: () => ({
    meta: [
      { title: 'Terms of use · RITORA' },
      {
        name: 'description',
        content: 'The terms for using the RITORA website, iPhone app, subscriptions, integrations and mileage records.',
      },
      { property: 'og:title', content: 'Terms of use · RITORA' },
      {
        property: 'og:description',
        content: 'The rules for using RITORA, your account, subscriptions and connected services.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: TermsOfUsePage,
});
