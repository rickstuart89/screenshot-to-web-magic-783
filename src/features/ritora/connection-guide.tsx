/** Shared beginner instructions; no credentials or account data. */
export function ConnectionGuide() {
  return (
    <div className="space-y-4 text-sm leading-relaxed">
      <p>An API is a way for two programs to exchange information. A connection key is a private access code: it lets another system read your MilesToBooks records without your password.</p>
      <p><strong>Connecting your iPhone is different.</strong> Use iPhone pairing for your phone. The steps below are for accounting software or another external system; you do not need an API key to use the website or iPhone app.</p>
      <ol className="list-decimal space-y-4 pl-5">
        <li><strong>Check your other software first.</strong> Ask its provider: “Can your software read mileage from the MilesToBooks API using a Bearer API key?” Look for Integrations, Connections or API in that software. There are no ready-made connections to named accounting packages here. If it cannot use this API, a provider or developer must set up a connection; creating a key alone will not connect it.</li>
        <li><strong>Create a separate key.</strong> In MilesToBooks, open Settings → Integrations · MilesToBooks API → Keys for external systems. Enter a recognisable name under Name of the connection, such as “My accounting software”, then choose Create key.</li>
        <li><strong>Copy and store it now.</strong> Choose Copy key and save it securely before choosing I have stored it. The full key is shown only once. Never send your password or key in an email, chat or screenshot. Share the key only through the intended software’s secure setup or your trusted implementer’s secure channel.</li>
        <li><strong>Set up the receiving software.</strong> Give it the API address shown in MilesToBooks Settings and the key you just copied. If it asks for authentication, choose Bearer token and use that key. If these fields are not available, ask the provider to use the OpenAPI contract linked in Settings. The receiving software decides which records to import and how often; a key does not automatically create bookkeeping entries.</li>
        <li><strong>Check a record you recognise.</strong> Ask the receiving software to fetch records, then compare a trip’s date, distance and business/private classification with MilesToBooks. A “reachable” API status only means MilesToBooks answers; it does not prove that your other software is connected or importing correctly.</li>
      </ol>
      <p><strong>You stay in control.</strong> A key can read permitted records, but cannot change them, download your full account, access time on location or pair an iPhone. Reports require valid subscription or legacy access. If you stop using a connection, choose Revoke next to its key in Settings: that key stops working immediately.</p>
      <p><strong>Something went wrong?</strong> If you lost the key, revoke it and create a new one, then replace it in the receiving software. For “401”, check the key and Bearer setting; for “403”, check whether the requested information is allowed for a key; for “402”, check your subscription in Settings. If no records appear, check the other software’s date filters and import settings. Trips not yet synced from your iPhone cannot be imported from the website.</p>
    </div>
  );
}