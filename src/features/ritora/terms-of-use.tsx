import { Link } from '@tanstack/react-router';
import { LegalContact, LegalPage, LegalSection } from './legal-page';

export function TermsOfUsePage() {
  return (
    <LegalPage
      eyebrow="THE RULES FOR USING MILESTOBOOKS"
      title="Terms of use"
      description="These terms govern your use of the MilesToBooks website, iPhone app and related services. Please read them before creating an account or using MilesToBooks."
      updated="21 December 2026"
    >
      <LegalSection number={1} title="Agreement to these terms">
        <p>
          These terms form an agreement between you and MAN AND CAM, the operator of MilesToBooks. By creating an account or
          using MilesToBooks, you agree to them. If you use MilesToBooks for an organisation, you confirm that you may accept these
          terms on its behalf.
        </p>
        <p>
          You must be legally capable of entering into this agreement. If you do not agree, do not use MilesToBooks.
        </p>
      </LegalSection>

      <LegalSection number={2} title="What MilesToBooks provides">
        <p>
          MilesToBooks helps you record journeys, distances, vehicles, business and private mileage, work time on location and
          related reports. Features can differ by plan, device and connection, and may change over time.
        </p>
        <p>
          MilesToBooks is a record-keeping tool, not tax, accounting or legal advice. GPS, odometer readings, addresses,
          calculations and synchronised data can be incomplete or inaccurate. You are responsible for checking and
          correcting your records before relying on them for a tax return, allowance, invoice or other declaration.
        </p>
      </LegalSection>

      <LegalSection number={3} title="Your account">
        <p>
          Provide accurate account information and keep your password and sign-in access confidential. You are responsible
          for activity carried out through your account and for telling us if you suspect unauthorised access.
        </p>
        <p>You may not share access in a way that exposes another person’s records or bypasses account or plan restrictions.</p>
      </LegalSection>

      <LegalSection number={4} title="Acceptable use and privacy of others">
        <p>You agree not to:</p>
        <ul>
          <li>Use MilesToBooks unlawfully, fraudulently or to misrepresent mileage, working time or business expenses.</li>
          <li>Track or monitor another person, vehicle or device without the required knowledge, permission or legal right.</li>
          <li>Access another user’s data, bypass security, probe the service or interfere with its operation.</li>
          <li>Upload malicious code, abuse the API or use automated access outside an approved integration.</li>
          <li>Copy, resell or distribute the service except where these terms or applicable law allow it.</li>
        </ul>
        <p>
          You are responsible for the information you enter or upload, including information about customers, passengers,
          employees, locations or other people.
        </p>
      </LegalSection>

      <LegalSection number={5} title="Your records and our service">
        <p>
          Your trip, vehicle and other records remain yours. You give MilesToBooks permission to process that content only as
          needed to operate, secure, support and improve the service and to provide connections you request.
        </p>
        <p>
          MilesToBooks, its branding, software and design are protected by intellectual-property rights. These terms do not
          transfer ownership of the service to you.
        </p>
      </LegalSection>

      <LegalSection number={6} title="Subscriptions and App Store payments">
        <p>
          Paid MilesToBooks subscriptions are purchased through Apple’s in-app purchase system in the iPhone app. The plan,
          billing period and price are shown before you confirm a purchase. Apple’s payment and media-services terms apply
          to the transaction.
        </p>
        <p>
          Eligible new subscribers get 14 days free. The free period starts only after you confirm a subscription through
          the App Store on your iPhone; creating an account, pairing an iPhone or using the app does not start one. Apple
          decides whether you are eligible. After the 14 days the subscription renews automatically at the price of the
          plan you selected, unless you cancel before the free period ends. A free period that was granted to an account
          before 21 December 2026 runs until its original end date and cannot be extended, restarted or combined.
        </p>
        <ul>
          <li>Subscriptions renew automatically until cancelled.</li>
          <li>You manage or cancel a subscription through Subscriptions in your Apple account.</li>
          <li>Deleting the MilesToBooks app or your MilesToBooks account does not cancel an Apple subscription.</li>
          <li>Refunds and payment issues are handled under Apple’s terms and any rights you have under applicable law.</li>
        </ul>
        <p>A subscription is linked to your MilesToBooks account so the corresponding plan can be used in the app and web workspace.</p>
      </LegalSection>

      <LegalSection number={7} title="iPhone app licence and Apple">
        <p>
          The MilesToBooks iPhone app is licensed to you, not sold. Your use of the app is subject to Apple’s{' '}
          <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" target="_blank" rel="noreferrer">
            Licensed Application End User License Agreement
          </a>{' '}
          and the usage rules in Apple’s media-services terms. Apple is not responsible for MilesToBooks’s trip records,
          calculations or support.
        </p>
        <p>You may not copy, modify, redistribute or reverse-engineer the app except where applicable law permits it.</p>
      </LegalSection>

      <LegalSection number={8} title="Integrations and AI assistants">
        <p>
          MilesToBooks may let you connect accounting software, other systems or AI assistants. You choose which connection to
          approve and are responsible for reviewing that service before sharing access. Its own terms and privacy policy
          apply to the information it receives.
        </p>
        <p>
          Integration keys and approved assistant connections are read-only. You can revoke integration keys in Settings.
          Do not create or approve a connection for a service you do not trust.
        </p>
      </LegalSection>

      <LegalSection number={9} title="Availability and changes">
        <p>
          We work to keep MilesToBooks reliable, but we do not promise that it will always be available, error-free or compatible
          with every device, vehicle, location service or third-party system. Maintenance, updates, network failures and
          external services can affect availability or synchronisation.
        </p>
        <p>We may add, change or discontinue features. Where a change materially affects paid use, we will handle it in line with applicable law.</p>
      </LegalSection>

      <LegalSection number={10} title="Ending your use">
        <p>
          You can stop using MilesToBooks and delete your account in Settings. We may restrict or end access when necessary for
          security, legal compliance, non-payment or a serious breach of these terms.
        </p>
        <p>
          Account deletion removes your MilesToBooks app records but does not cancel an App Store subscription. Provisions that
          by their nature survive termination, including ownership, disclaimers and liability provisions, remain in force.
        </p>
      </LegalSection>

      <LegalSection number={11} title="Disclaimers and liability">
        <p>
          To the extent permitted by law, MilesToBooks is provided on an “as is” and “as available” basis, without warranties
          that records, GPS data, reports or synchronisation will always be complete, accurate or suitable for a particular
          declaration or purpose.
        </p>
        <p>
          To the extent permitted by law, MAN AND CAM is not liable for indirect or consequential loss, lost profits or
          lost data arising from use of the service. Nothing in these terms excludes liability that cannot legally be
          excluded or limits consumer rights that apply to you.
        </p>
      </LegalSection>

      <LegalSection number={12} title="Changes to these terms">
        <p>
          We may update these terms as MilesToBooks develops. The latest version will be published on this page with a revised
          date. If a change is material, we may give additional notice in the app, on the website or by email. Continued
          use after the effective date means you accept the updated terms, unless applicable law requires otherwise.
        </p>
      </LegalSection>

      <LegalSection number={13} title="Privacy and contact">
        <p>
          Our <Link to="/privacy">Privacy policy</Link> explains how we handle information. It forms part of these terms.
        </p>
        <LegalContact />
      </LegalSection>
    </LegalPage>
  );
}
