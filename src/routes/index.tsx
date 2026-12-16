import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowRight, CarFront, Gauge, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConnectionBanner } from '@/features/ritora/shell';
import { API_BASE_URL } from '@/lib/ritora/config';

export const Route = createFileRoute('/')({
  ssr: false,
  head: () => ({
    meta: [
      { title: 'RITORA · Ritten- en kilometerregistratie' },
      {
        name: 'description',
        content: 'RITORA houdt ritten, kilometers en classificatie bij voor ondernemers en zakelijke rijders, via één API voor website en iPhone-app.',
      },
      { property: 'og:title', content: 'RITORA · Ritten- en kilometerregistratie' },
      {
        property: 'og:description',
        content: 'Ritten, kilometers en classificatie op één plek. Zelfde API voor website en iPhone-app.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="app-shell" style={{ marginLeft: 0 }}>
      <header className="topbar" style={{ paddingInline: 36 }}>
        <div className="brand-word">
          RITORA<span className="text-primary">.</span>
        </div>
        <div className="topbar-right">
          <Button variant="outline" size="sm" asChild>
            <a href="/auth">Inloggen</a>
          </Button>
        </div>
      </header>
      <main className="workspace" style={{ maxWidth: 900 }}>
        <ConnectionBanner />
        <div className="page-heading" style={{ marginTop: 40 }}>
          <div>
            <div className="eyebrow">RITTENREGISTRATIE</div>
            <h1 style={{ fontSize: 40, lineHeight: 1.2 }}>Ritten, kilometers en classificatie op één plek.</h1>
            <div className="subtitle" style={{ fontSize: 14, maxWidth: 620 }}>
              RITORA registreert je ritten, koppelt ze aan voertuigen, klanten en projecten, en houdt zakelijke en privékilometers
              gescheiden. Website en iPhone-app gebruiken dezelfde gegevens.
            </div>
          </div>
        </div>

        <div className="metrics" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
          <div className="metric">
            <div className="metric-top">
              <span>Vastleggen</span>
              <Gauge />
            </div>
            <div className="metric-value" style={{ fontSize: 20 }}>
              Ritten met GPS-afstand, gecorrigeerde afstand en kilometerstanden apart
            </div>
          </div>
          <div className="metric">
            <div className="metric-top">
              <span>Koppelen</span>
              <CarFront />
            </div>
            <div className="metric-value" style={{ fontSize: 20 }}>
              Voertuigen, klanten en projecten aan elke rit
            </div>
          </div>
          <div className="metric">
            <div className="metric-top">
              <span>Rapporteren</span>
              <ShieldCheck />
            </div>
            <div className="metric-value" style={{ fontSize: 20 }}>
              Maand- en jaartotalen, zakelijk en privé gescheiden
            </div>
          </div>
        </div>

        <div className="trip-actions" style={{ maxWidth: 420 }}>
          <Button size="lg" asChild>
            <a href="/auth">
              Aan de slag <ArrowRight />
            </a>
          </Button>
        </div>

        <p className="subtitle" style={{ marginTop: 30 }}>
          De website en de iPhone-app gebruiken dezelfde RITORA-API op <strong>{API_BASE_URL}</strong>, met dezelfde accounts en ritten.
        </p>

        <footer className="footer-line">
          <span>© {new Date().getFullYear()} RITORA</span>
          <span>
            <ShieldCheck className="inline size-3 mr-1" />
            Eén bron: de RITORA-API
          </span>
        </footer>
      </main>
    </div>
  );
}
