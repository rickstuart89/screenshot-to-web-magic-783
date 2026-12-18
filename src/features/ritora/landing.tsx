import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  Briefcase,
  CarFront,
  ChartNoAxesColumn,
  Check,
  FolderOpen,
  Gauge,
  History,
  KeyRound,
  Route as RouteIcon,
  ShieldCheck,
  Smartphone,
  Split,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const features = [
  {
    icon: RouteIcon,
    title: 'Ritten vastleggen',
    text: 'Vertrek, bestemming, tijd en afstand per rit. Achteraf invoeren of aanvullen kan altijd.',
  },
  {
    icon: Split,
    title: 'Zakelijk en privé gescheiden',
    text: 'Elke rit is zakelijk, privé of gemengd. Een rit wordt pas zakelijk als jij dat zegt.',
  },
  {
    icon: Gauge,
    title: 'Kilometers die kloppen',
    text: 'GPS-afstand, gecorrigeerde afstand en kilometerstanden blijven apart zichtbaar, zodat je ziet waar een getal vandaan komt.',
  },
  {
    icon: CarFront,
    title: 'Meerdere voertuigen',
    text: 'Auto, bestelbus of motor: elk voertuig met eigen kenteken, brandstof en kilometerstand.',
  },
  {
    icon: Users,
    title: 'Klanten en projecten',
    text: 'Koppel ritten aan een klant of project en zie per opdracht hoeveel je hebt gereden.',
  },
  {
    icon: ChartNoAxesColumn,
    title: 'Maand- en jaaroverzichten',
    text: 'Totalen per maand en per jaar, uitgesplitst naar zakelijk en privé.',
  },
  {
    icon: History,
    title: 'Wijzigingen blijven zichtbaar',
    text: 'Een correctie overschrijft niets ongemerkt: je ziet wat er is aangepast en waarom.',
  },
  {
    icon: KeyRound,
    title: 'Koppelen met andere systemen',
    text: 'Geef je boekhouding of een ander systeem een eigen sleutel die alleen kan meelezen, en trek die in wanneer je wilt.',
  },
] as const;

const steps = [
  { title: 'Maak een account', text: 'Eén account voor de website en de iPhone-app. Je bent in een minuut klaar.' },
  { title: 'Voeg je voertuig toe', text: 'Vul merk, kenteken en de huidige kilometerstand in.' },
  { title: 'Leg je ritten vast', text: 'Geef per rit aan of die zakelijk of privé was en bekijk je totalen bij Rapporten.' },
] as const;

const audiences = [
  { icon: Briefcase, title: 'Zzp’ers en ondernemers', text: 'Zakelijke kilometers per klant en project bij elkaar.' },
  { icon: CarFront, title: 'Rijders met een auto van de zaak', text: 'Zakelijke en privékilometers duidelijk uit elkaar.' },
  { icon: FolderOpen, title: 'Kleine teams', text: 'Meerdere voertuigen overzichtelijk in één omgeving.' },
  { icon: Gauge, title: 'Iedereen die wil bijhouden', text: 'Gewoon weten hoeveel je rijdt, per maand en per jaar.' },
] as const;

const plans = [
  {
    name: 'Persoonlijk',
    forWhom: 'Voor wie zijn eigen ritten wil bijhouden.',
    month: '4,95',
    year: '49',
    featured: false,
    items: ['Eén voertuig', 'Onbeperkt ritten vastleggen', 'Zakelijk en privé gescheiden', 'Maand- en jaaroverzichten', 'Website en iPhone-app'],
  },
  {
    name: 'Zakelijk',
    forWhom: 'Voor ondernemers en kleine teams.',
    month: '8,95',
    year: '89',
    featured: true,
    items: [
      'Alles van Persoonlijk',
      'Meerdere voertuigen',
      'Klanten en projecten',
      'Overzicht van alle wijzigingen',
      'Sleutels voor je boekhouding of andere systemen',
    ],
  },
] as const;

const previewTrips = [
  { from: 'Utrecht', to: 'Amersfoort', km: '24,6', tag: 'Zakelijk', tone: 'tag-green' },
  { from: 'Amersfoort', to: 'Zwolle', km: '68,2', tag: 'Zakelijk', tone: 'tag-green' },
  { from: 'Zwolle', to: 'Utrecht', km: '89,4', tag: 'Privé', tone: 'tag-sky' },
] as const;

export function Landing() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Link to="/" className="brand-word" aria-label="RITORA">
          RITORA<span>.</span>
        </Link>
        <nav className="landing-links" aria-label="Onderdelen van deze pagina">
          <a href="#functies">Functies</a>
          <a href="#zo-werkt-het">Zo werkt het</a>
          <a href="#voor-wie">Voor wie</a>
          <a href="#prijzen">Prijzen</a>
        </nav>
        <div className="landing-nav-actions">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/auth">Inloggen</Link>
          </Button>
          <Button size="sm" asChild>
            <Link to="/auth">
              Aan de slag <ArrowRight />
            </Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <div className="landing-kicker">RITTENREGISTRATIE VOOR IEDEREEN</div>
            <h1>
              Al je ritten en kilometers. <span>Helder op één plek.</span>
            </h1>
            <p>
              RITORA houdt bij waar je reed, hoeveel kilometer het was en of het zakelijk of privé was. Voor ondernemers, voor
              rijders met een auto van de zaak en voor iedereen die grip wil op zijn kilometers.
            </p>
            <div className="landing-cta">
              <Button size="lg" asChild>
                <Link to="/auth">
                  Account aanmaken <ArrowRight />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#functies">Bekijk de functies</a>
              </Button>
            </div>
            <ul className="landing-checks">
              <li>
                <Check /> Website en iPhone-app met één account
              </li>
              <li>
                <Check /> Zakelijk en privé gescheiden
              </li>
              <li>
                <Check /> Jouw gegevens, alleen voor jou zichtbaar
              </li>
            </ul>
          </div>

          <div className="landing-preview" aria-label="Voorbeeld van het overzicht in RITORA">
            <div className="landing-preview-head">
              <span>
                <RouteIcon /> Deze maand
              </span>
              <span className="tag">Voorbeeld</span>
            </div>
            <div className="landing-preview-stats">
              <div>
                <small>Totaal</small>
                <strong>
                  1.284 <em>km</em>
                </strong>
              </div>
              <div>
                <small>Zakelijk</small>
                <strong className="text-primary">
                  962 <em>km</em>
                </strong>
              </div>
              <div>
                <small>Privé</small>
                <strong className="text-sky">
                  322 <em>km</em>
                </strong>
              </div>
            </div>
            <div className="landing-preview-bar" aria-hidden="true">
              <i />
            </div>
            <ul className="landing-preview-trips">
              {previewTrips.map((trip) => (
                <li key={trip.from + trip.to}>
                  <span className="landing-preview-route">
                    {trip.from} <ArrowRight /> {trip.to}
                  </span>
                  <span className="landing-preview-km">{trip.km} km</span>
                  <span className={`tag ${trip.tone}`}>{trip.tag}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="functies" className="landing-section">
          <div className="landing-section-head">
            <div className="landing-kicker">FUNCTIES</div>
            <h2>Alles wat je nodig hebt voor een nette rittenadministratie</h2>
            <p>Geen losse lijstjes of spreadsheets meer. RITORA bewaart het bij elkaar en laat zien hoe elk getal tot stand kwam.</p>
          </div>
          <div className="landing-features">
            {features.map((feature) => (
              <article key={feature.title} className="landing-feature">
                <div className="landing-icon">
                  <feature.icon />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="zo-werkt-het" className="landing-section">
          <div className="landing-section-head">
            <div className="landing-kicker">ZO WERKT HET</div>
            <h2>In drie stappen op weg</h2>
          </div>
          <ol className="landing-steps">
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className="landing-step-number">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing-section landing-split">
          <div className="landing-split-copy">
            <div className="landing-kicker">WEBSITE EN IPHONE</div>
            <h2>Eén account, op je bureau en onderweg</h2>
            <p>
              Log in de iPhone-app in met hetzelfde account. Je voertuigen staan dan op beide plekken, en je koppelt je iPhone
              veilig met een eenmalige code vanuit de website.
            </p>
            <p className="landing-note">
              Ritten die je in de iPhone-app vastlegt verschijnen nog niet op de website. Daar wordt aan gewerkt.
            </p>
          </div>
          <ul className="landing-split-list">
            <li>
              <Smartphone />
              <div>
                <strong>Koppelen met een code</strong>
                <span>Je iPhone staat pas als gekoppeld vermeld nadat je de code in de app hebt bevestigd.</span>
              </div>
            </li>
            <li>
              <CarFront />
              <div>
                <strong>Dezelfde voertuigen</strong>
                <span>Een voertuig dat je op de website toevoegt, staat ook in de app, en andersom.</span>
              </div>
            </li>
            <li>
              <ShieldCheck />
              <div>
                <strong>Alleen jouw gegevens</strong>
                <span>Ritten, voertuigen en rapporten zijn alleen zichtbaar voor je eigen account.</span>
              </div>
            </li>
          </ul>
        </section>

        <section id="voor-wie" className="landing-section">
          <div className="landing-section-head">
            <div className="landing-kicker">VOOR WIE</div>
            <h2>Gemaakt voor iedereen die rijdt</h2>
          </div>
          <div className="landing-audiences">
            {audiences.map((audience) => (
              <article key={audience.title} className="landing-audience">
                <audience.icon />
                <h3>{audience.title}</h3>
                <p>{audience.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="prijzen" className="landing-section">
          <div className="landing-section-head">
            <div className="landing-kicker">PRIJZEN</div>
            <h2>Eén duidelijke prijs per maand</h2>
            <p>Kies wat bij je past. Je abonnement sluit je straks af in de iPhone-app; daarna log je met hetzelfde account in op de website.</p>
          </div>
          <div className="landing-plans">
            {plans.map((plan) => (
              <article key={plan.name} className={plan.featured ? 'landing-plan landing-plan-featured' : 'landing-plan'}>
                <div className="landing-plan-head">
                  <h3>{plan.name}</h3>
                  {plan.featured ? <span className="tag tag-green">Aanbevolen</span> : null}
                </div>
                <p className="landing-plan-for">{plan.forWhom}</p>
                <div className="landing-plan-price">
                  <strong>€ {plan.month}</strong>
                  <span>per maand</span>
                </div>
                <p className="landing-plan-year">of € {plan.year} per jaar</p>
                <ul>
                  {plan.items.map((item) => (
                    <li key={item}>
                      <Check /> {item}
                    </li>
                  ))}
                </ul>
                <Button size="lg" variant={plan.featured ? 'default' : 'outline'} asChild>
                  <Link to="/auth">
                    Maak een account <ArrowRight />
                  </Link>
                </Button>
              </article>
            ))}
          </div>
          <p className="landing-plans-note">
            Prijzen zijn inclusief btw. Betalen en je abonnement beheren doe je straks via de App Store. Dit is nog niet actief; een account aanmaken kan al.
          </p>
        </section>

        <section className="landing-final">
          <h2>Begin vandaag met je rittenregistratie</h2>
          <p>Maak een account aan, voeg je voertuig toe en leg je eerste rit vast.</p>
          <Button size="lg" asChild>
            <Link to="/auth">
              Aan de slag <ArrowRight />
            </Link>
          </Button>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} RITORA</span>
        <Link to="/auth">Inloggen</Link>
      </footer>
    </div>
  );
}
