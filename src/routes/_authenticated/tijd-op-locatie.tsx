import { createFileRoute } from '@tanstack/react-router';
import { Clock, MapPin } from 'lucide-react';
import { PageHeading, Shell } from '@/features/ritora/shell';

export const Route = createFileRoute('/_authenticated/tijd-op-locatie')({
  head: () => ({
    meta: [
      { title: 'Tijd op locatie · RITORA' },
      { name: 'description', content: 'Je locatiebezoeken en verblijfsduur, apart van je rijtijd.' },
      { property: 'og:title', content: 'Tijd op locatie · RITORA' },
      { property: 'og:description', content: 'Je locatiebezoeken en verblijfsduur, apart van je rijtijd.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <Shell title="Tijd op locatie">
      <PageHeading title="Tijd op locatie" subtitle="Hoe lang je op een locatie bent geweest, apart van je rijtijd." />
      <section className="panel activity-panel" aria-label="Locatiebezoeken">
        <div className="panel-header">
          <div className="panel-heading"><Clock />Locatiebezoeken</div>
          <span className="tag tag-peach">Nog niet gekoppeld</span>
        </div>
        <div className="empty-state">
          <MapPin />
          <strong>Locatietijden nog niet beschikbaar op de website</strong>
          <p>De iPhone-app houdt tijd op locatie bij. Deze gegevens zijn nog niet via de gedeelde RITORA-API beschikbaar.</p>
          <p>Er wordt daarom geen totaal getoond. Ontbrekende tijden betekenen niet dat je nul uur op locatie bent geweest.</p>
        </div>
        <div className="trip-bottom">Rijtijd telt niet mee als tijd op locatie. Pauzes tussen ritten worden niet als locatiebezoek ingevuld.</div>
      </section>
    </Shell>
  );
}