import { Link } from '@tanstack/react-router';
import { LegalPage, LegalSection } from './legal-page';
import { ConnectionGuide } from './connection-guide';

export const SUPPORT_EMAIL = 'info@stu-art.nl';

export function SupportPage() {
  return (
    <LegalPage
      eyebrow="HELP WITH MILESTOBOOKS"
      title="Support"
      description="Answers to common questions about your account, pairing your iPhone, location, synchronisation and your App Store subscription. The iPhone app has not been released yet; the parts about the app describe how it will work."
      updated="22 December 2026"
    >
      <LegalSection number={1} title="Contact">
        <p>
          MilesToBooks is operated by MAN AND CAM. For help, email{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
        <p>Tell us which email address you use for MilesToBooks and what you were trying to do. Never send us your password.</p>
      </LegalSection>

      <LegalSection number={2} title="Signing in">
        <p>
          You use one MilesToBooks account, with your email address and password, for both the website and the iPhone app.
          You create it on the <Link to="/auth">sign-in page</Link>; a password has at least 12 characters.
        </p>
        <p>
          Creating an account starts no free period and no subscription. If you cannot sign in, check that you are using the
          same email address on both, then email us.
        </p>
      </LegalSection>

      <LegalSection number={3} title="Pairing your iPhone">
        <ul>
          <li>Sign in on the website and open Settings.</li>
          <li>Choose Create pairing code. The code is temporary and works once.</li>
          <li>Open the MilesToBooks app on your iPhone, sign in with the same account and enter the code.</li>
        </ul>
        <p>
          Your iPhone only shows as paired on the website after the app has confirmed the code. Pairing is not a live
          connection status, and it starts no free period.
        </p>
        <p>Choose Refresh status after entering the code in the app. A code lasts 10 minutes and works once; if it expires, create a new one. You do not need an API address or integration key for iPhone pairing.</p>
      </LegalSection>

      <LegalSection number={4} title="Location">
        <p>
          The iPhone app uses your location to record trips and, for business trips, visits to a work location. The website
          itself never tracks your location; it only shows what the app has recorded for your account.
        </p>
        <p>
          You decide on location access in the Settings app on your iPhone, under Privacy &amp; Security, Location Services,
          MilesToBooks. Without location access the app cannot record trips for you.
        </p>
      </LegalSection>

      <LegalSection number={5} title="Synchronisation">
        <p>
          Your account and vehicles are shared between the iPhone app and the website. Trip synchronisation from the iPhone
          app is still incomplete, so some trips may not appear on the website yet.
        </p>
        <p>
          Adding or changing trips and opening reports need an active App Store subscription. Without one, the app keeps
          new trips on your iPhone until a subscription is active. Your recorded trips are not deleted: you can still view
          them and download your account data on the website.
        </p>
      </LegalSection>

      <LegalSection number={6} title="Subscription and free period">
        <p>
          Subscriptions are purchased in the iPhone app through the App Store. The website has no payment page. Eligible
          new subscribers get 14 days free; the free period starts only after you confirm a subscription through the App
          Store on your iPhone, and Apple decides whether you are eligible.
        </p>
        <p>
          After the 14 days the subscription renews automatically at the price of the plan you selected, unless you cancel
          before then. Signed in on the website, you can see the subscription known for your account under Settings.
        </p>
      </LegalSection>

      <LegalSection number={7} title="Restore purchases">
        <p>
          Reinstalled the app or switched to a new iPhone? Sign in to the app with the same MilesToBooks account, use the
          same Apple account you bought the subscription with, and choose Restore purchases in the app.
        </p>
        <p>
          A subscription belongs to one MilesToBooks account. If it was bought for another account, it cannot be restored
          on this one; email us if you are unsure which account it is linked to.
        </p>
      </LegalSection>

      <LegalSection number={8} title="Cancelling">
        <p>
          You cancel in your Apple account: open the Settings app on your iPhone, tap your name, then Subscriptions, choose
          MilesToBooks and cancel. To avoid being charged, cancel at least a day before the free period or the current
          period ends.
        </p>
        <p>
          If you cancel during a free period, your access can end straight away. In every case, the end date Apple shows
          under Subscriptions is the date that counts.
        </p>
        <p>
          Deleting the app or your MilesToBooks account does not cancel an App Store subscription. Refunds are handled by
          Apple.
        </p>
      </LegalSection>

      <LegalSection number={9} title="Privacy and terms">
        <p>
          Read how we handle your data in the <Link to="/privacy">Privacy policy</Link> and the rules for using the service
          in the <Link to="/terms">Terms of use</Link>.
        </p>
      </LegalSection>
      <LegalSection number={10} title="Connect your accounting software or another system">
        <ConnectionGuide />
        <p>Need help? Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> with the name of your software and the error message, but never your key or password.</p>
      </LegalSection>
    </LegalPage>
  );
}
