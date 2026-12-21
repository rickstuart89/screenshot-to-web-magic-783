import { LegalContact, LegalPage, LegalSection } from './legal-page';

export function PrivacyPolicyPage() {
  return (
    <LegalPage
      eyebrow="YOUR DATA, CLEARLY EXPLAINED"
      title="Privacy policy"
      description="This policy explains which information MilesToBooks processes, why we use it and the choices you have. It applies to the MilesToBooks website, iPhone app and connected services."
      updated="21 December 2026"
    >
      <LegalSection number={1} title="Who is responsible for your data">
        <p>
          MilesToBooks is operated by MAN AND CAM. In this policy, “MilesToBooks”, “we” and “us” refer to the provider of the MilesToBooks
          service. This policy covers your account, trip records, use of the website and iPhone app, and connections you
          choose to make with other services.
        </p>
      </LegalSection>

      <LegalSection number={2} title="Information we process">
        <p>The information we process depends on the features you use.</p>
        <ul>
          <li>
            <strong>Account and sign-in:</strong> your name, email address, password and session information.
          </li>
          <li>
            <strong>Vehicles and trips:</strong> vehicle details, registration number, odometer readings, trip times,
            addresses, start and end coordinates, GPS route points supplied by the app, distances, business or private
            classification, business purpose, corrections and change history.
          </li>
          <li>
            <strong>Time on location:</strong> arrival and departure times, coordinates and, when available, an address for
            a work location visit.
          </li>
          <li>
            <strong>Settings and connections:</strong> your distance-unit preference, paired iPhone details, integration
            names and technical credentials needed for connections you approve.
          </li>
          <li>
            <strong>Subscriptions:</strong> App Store product, transaction, free-period, renewal, expiry and subscription-status
            information needed to connect a purchase to your MilesToBooks account.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number={3} title="Location information and private trips">
        <p>
          MilesToBooks’s separate Time on location feature is for work only. The server accepts and returns location visits only
          for trips explicitly classified as business. It refuses them for private, mixed and unclassified trips.
        </p>
        <p>
          This does not mean that private trips contain no location information. A private trip can still include start and
          end locations, addresses and route points needed for your mileage log. Those trip details remain part of that
          trip until you change or delete it.
        </p>
      </LegalSection>

      <LegalSection number={4} title="How we use information">
        <ul>
          <li>Create and secure your account and keep you signed in.</li>
          <li>Store, synchronise, correct and display your vehicles, trips and reports.</li>
          <li>Calculate mileage totals and record work time on location.</li>
          <li>Connect your iPhone and any integrations or AI assistants you approve.</li>
          <li>Verify App Store subscriptions and show their status.</li>
          <li>Maintain, troubleshoot and improve the reliability and security of MilesToBooks.</li>
          <li>Respond to questions and handle requests about your data.</li>
        </ul>
      </LegalSection>

      <LegalSection number={5} title="When information goes to other services">
        <p>We do not sell your trip or location data. Information is shared only where needed for the service or a connection you choose.</p>
        <ul>
          <li>
            <strong>Lovable:</strong> provides hosting, Lovable Cloud for accounts and app records, authentication email
            delivery and visitor analytics. Lovable’s processing for visitor analytics is described below.
          </li>
          <li>
            <strong>Apple:</strong> handles App Store purchases and subscriptions. MilesToBooks receives signed purchase and
            subscription information, not your full payment-card details. Apple explains its own processing in its{' '}
            <a href="https://www.apple.com/legal/privacy/data/en/app-store/" target="_blank" rel="noreferrer">
              App Store &amp; Privacy notice
            </a>
            .
          </li>
          <li>
            <strong>Integrations and AI assistants:</strong> when you create an integration key or approve an assistant,
            that service can read the records made available through that connection. You decide whether to connect it;
            the connected service’s own privacy terms also apply.
          </li>
          <li>
            <strong>Google Fonts:</strong> the website loads the Manrope font from Google. Your browser sends Google the
            IP address, requested URL and technical request headers needed to deliver it. Google explains this in its{' '}
            <a href="https://developers.google.com/fonts/faq/privacy" target="_blank" rel="noreferrer">
              Google Fonts privacy documentation
            </a>
            .
          </li>
        </ul>
        <p>We may also disclose information when required by law or when necessary to protect the service and its users.</p>
      </LegalSection>

      <LegalSection number={6} title="Visitor analytics on the public website">
        <p>
          Lovable’s analytics uses no cookies, stores nothing on the visitor’s device, doesn’t keep IP addresses and
          doesn’t identify visitors. Lovable collects this data for us.{' '}
          <a href="https://lovable.dev/privacy" target="_blank" rel="noreferrer">
            Lovable’s privacy policy
          </a>{' '}
          explains how it handles it.
        </p>
        <p>
          On this site it records the pages visited, where visitors came from, their country, browser, operating system and
          device type, how long they stay, how fast pages load, errors, and which buttons and links they click. Detailed
          data is kept for 90 days and daily summaries for a year.
        </p>
        <p>
          We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal.
          We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses
          no cookies and doesn’t identify you.
        </p>
        <p>The editor preview is not counted. Analytics applies to the published website, not to trip tracking in the app.</p>
      </LegalSection>

      <LegalSection number={7} title="Cookies and local sessions">
        <p>
          Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same
          version of the site. It holds no information about you and expires within 7 days.
        </p>
        <p>
          MilesToBooks also uses strictly necessary sign-in cookies to keep your website session available and identify the
          account shown in the workspace. Access and refresh tokens are kept in HTTP-only cookies. These sign-in cookies
          are not advertising cookies.
        </p>
        <p>Google states that the Google Fonts API used by this website does not set or log cookies.</p>
      </LegalSection>

      <LegalSection number={8} title="Retention and deletion">
        <p>Your account and app records remain available while your account is active, until you delete them or delete your account.</p>
        <ul>
          <li>You can edit records, export your account data and delete your account in Settings.</li>
          <li>
            When you delete a trip, its contents and route are removed. Its ID and deletion time remain while the account
            exists so a late synchronisation cannot bring the trip back; those deletion markers go with account deletion.
          </li>
          <li>Deleting your MilesToBooks account removes its app records. It does not cancel an App Store subscription.</li>
        </ul>
      </LegalSection>

      <LegalSection number={9} title="Your choices and rights">
        <p>
          You can review and correct your records in MilesToBooks, download an account export and delete your account. Depending
          on where you live, you may also have legal rights to request access, correction, deletion, restriction,
          portability or objection, and to complain to a data-protection authority. Contact us to make a request.
        </p>
        <p>You can revoke integration keys in Settings. You can manage App Store subscriptions through your Apple account.</p>
      </LegalSection>

      <LegalSection number={10} title="Security">
        <p>
          MilesToBooks uses account-level access controls to keep app records separate between users and to limit external
          connections to those the owner approves. Website session tokens are not exposed to browser scripts. No online service can guarantee
          absolute security, so please use a strong, unique password and keep your devices and connections protected.
        </p>
      </LegalSection>

      <LegalSection number={11} title="Changes to this policy">
        <p>
          We may update this policy when MilesToBooks or the services it uses change. The latest version will always be available
          on this page with a revised date. Material changes may also be communicated in the app or by email.
        </p>
      </LegalSection>

      <LegalSection number={12} title="Contact">
        <LegalContact />
      </LegalSection>
    </LegalPage>
  );
}
