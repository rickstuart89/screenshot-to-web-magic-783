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
    title: 'Log your trips',
    text: 'Departure, destination, time and distance per trip. You can always enter or complete them afterwards.',
  },
  {
    icon: Split,
    title: 'Business and private apart',
    text: 'Every trip is business, private or mixed. A trip only becomes business when you say so.',
  },
  {
    icon: Gauge,
    title: 'Kilometres that add up',
    text: 'GPS distance, corrected distance and odometer readings stay separately visible, so you can see where a number comes from.',
  },
  {
    icon: CarFront,
    title: 'Several vehicles',
    text: 'Car, van or motorcycle: every vehicle with its own registration, fuel type and odometer.',
  },
  {
    icon: Users,
    title: 'Customers and projects',
    text: 'Link trips to a customer or project and see per assignment how much you have driven.',
  },
  {
    icon: ChartNoAxesColumn,
    title: 'Monthly and yearly overviews',
    text: 'Totals per month and per year, split into business and private.',
  },
  {
    icon: History,
    title: 'Changes stay visible',
    text: 'A correction never silently overwrites anything: you see what was adjusted and why.',
  },
  {
    icon: KeyRound,
    title: 'Connect with other systems',
    text: 'Give your accounting or another system its own key that can only read along, and revoke it whenever you want.',
  },
] as const;

const steps = [
  { title: 'Create an account', text: 'One account for the website and the iPhone app. You are set up in a minute.' },
  { title: 'Add your vehicle', text: 'Enter the make, the registration and the current odometer reading.' },
  { title: 'Log your trips', text: 'Say per trip whether it was business or private, and see your totals under Reports.' },
] as const;

const audiences = [
  { icon: Briefcase, title: 'Freelancers and entrepreneurs', text: 'Business kilometres per customer and project, all in one place.' },
  { icon: CarFront, title: 'Drivers with a company car', text: 'Business and private kilometres clearly kept apart.' },
  { icon: FolderOpen, title: 'Small teams', text: 'Several vehicles, neatly in one environment.' },
  { icon: Gauge, title: 'Anyone who wants to keep track', text: 'Just know how much you drive, per month and per year.' },
] as const;

const plans = [
  {
    name: 'Personal',
    forWhom: 'For anyone who wants to keep track of their own trips.',
    month: '4.95',
    year: '49',
    featured: false,
    items: ['One vehicle', 'Unlimited trips', 'Business and private apart', 'Monthly and yearly overviews', 'Website and iPhone app'],
  },
  {
    name: 'Business',
    forWhom: 'For entrepreneurs and small teams.',
    month: '8.95',
    year: '89',
    featured: true,
    items: [
      'Everything in Personal',
      'Several vehicles',
      'Customers and projects',
      'Overview of all changes',
      'Keys for your accounting or other systems',
    ],
  },
] as const;

const previewTrips = [
  { from: 'Utrecht', to: 'Amersfoort', km: '24.6', tag: 'Business', tone: 'tag-green' },
  { from: 'Amersfoort', to: 'Zwolle', km: '68.2', tag: 'Business', tone: 'tag-green' },
  { from: 'Zwolle', to: 'Utrecht', km: '89.4', tag: 'Private', tone: 'tag-sky' },
] as const;

export function Landing() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Link to="/" className="brand-word" aria-label="RITORA">
          RITORA<span>.</span>
        </Link>
        <nav className="landing-links" aria-label="Sections of this page">
          <a href="#functies">Features</a>
          <a href="#zo-werkt-het">How it works</a>
          <a href="#voor-wie">Who it is for</a>
          <a href="#prijzen">Pricing</a>
        </nav>
        <div className="landing-nav-actions">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/auth">Sign in</Link>
          </Button>
          <Button size="sm" asChild>
            <Link to="/auth">
              Get started <ArrowRight />
            </Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <div className="landing-kicker">TRIP LOGGING FOR EVERYONE</div>
            <h1>
              All your trips and kilometres. <span>Clear, in one place.</span>
            </h1>
            <p>
              RITORA keeps track of where you drove, how many kilometres it was and whether it was business or private. For
              entrepreneurs, for drivers with a company car and for anyone who wants a grip on their kilometres.
            </p>
            <div className="landing-cta">
              <Button size="lg" asChild>
                <Link to="/auth">
                  Create an account <ArrowRight />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#functies">See the features</a>
              </Button>
            </div>
            <ul className="landing-checks">
              <li>
                <Check /> Website and iPhone app with one account
              </li>
              <li>
                <Check /> Business and private apart
              </li>
              <li>
                <Check /> Your data, visible only to you
              </li>
            </ul>
          </div>

          <div className="landing-preview" aria-label="Example of the overview in RITORA">
            <div className="landing-preview-head">
              <span>
                <RouteIcon /> This month
              </span>
              <span className="tag">Example</span>
            </div>
            <div className="landing-preview-stats">
              <div>
                <small>Total</small>
                <strong>
                  1,284 <em>km</em>
                </strong>
              </div>
              <div>
                <small>Business</small>
                <strong className="text-primary">
                  962 <em>km</em>
                </strong>
              </div>
              <div>
                <small>Private</small>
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
            <div className="landing-kicker">FEATURES</div>
            <h2>Everything you need for a tidy trip administration</h2>
            <p>No more separate lists or spreadsheets. RITORA keeps it together and shows how every number came about.</p>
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
            <div className="landing-kicker">HOW IT WORKS</div>
            <h2>Up and running in three steps</h2>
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
            <div className="landing-kicker">WEBSITE AND IPHONE</div>
            <h2>One account, at your desk and on the road</h2>
            <p>
              Sign in to the iPhone app with the same account. Your vehicles then appear in both places, and you pair your iPhone
              safely with a one-time code from the website.
            </p>
            <p className="landing-note">
              Trips you log in the iPhone app do not appear on the website yet. This is being worked on.
            </p>
          </div>
          <ul className="landing-split-list">
            <li>
              <Smartphone />
              <div>
                <strong>Pairing with a code</strong>
                <span>Your iPhone is only listed as paired after you confirm the code in the app.</span>
              </div>
            </li>
            <li>
              <CarFront />
              <div>
                <strong>The same vehicles</strong>
                <span>A vehicle you add on the website also appears in the app, and the other way around.</span>
              </div>
            </li>
            <li>
              <ShieldCheck />
              <div>
                <strong>Only your data</strong>
                <span>Trips, vehicles and reports are visible only to your own account.</span>
              </div>
            </li>
          </ul>
        </section>

        <section id="voor-wie" className="landing-section">
          <div className="landing-section-head">
            <div className="landing-kicker">WHO IT IS FOR</div>
            <h2>Made for everyone who drives</h2>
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
            <div className="landing-kicker">PRICING</div>
            <h2>One clear price per month</h2>
            <p>Choose what suits you. You will take out your subscription in the iPhone app; after that you sign in to the website with the same account.</p>
          </div>
          <div className="landing-plans">
            {plans.map((plan) => (
              <article key={plan.name} className={plan.featured ? 'landing-plan landing-plan-featured' : 'landing-plan'}>
                <div className="landing-plan-head">
                  <h3>{plan.name}</h3>
                  {plan.featured ? <span className="tag tag-green">Recommended</span> : null}
                </div>
                <p className="landing-plan-for">{plan.forWhom}</p>
                <div className="landing-plan-price">
                  <strong>€ {plan.month}</strong>
                  <span>per month</span>
                </div>
                <p className="landing-plan-year">or € {plan.year} per year</p>
                <ul>
                  {plan.items.map((item) => (
                    <li key={item}>
                      <Check /> {item}
                    </li>
                  ))}
                </ul>
                <Button size="lg" variant={plan.featured ? 'default' : 'outline'} asChild>
                  <Link to="/auth">
                    Create an account <ArrowRight />
                  </Link>
                </Button>
              </article>
            ))}
          </div>
          <p className="landing-plans-note">
            Prices include VAT. Paying and managing your subscription will happen through the App Store. This is not active yet; creating an account already works.
          </p>
        </section>

        <section className="landing-final">
          <h2>Start your trip log today</h2>
          <p>Create an account, add your vehicle and log your first trip.</p>
          <Button size="lg" asChild>
            <Link to="/auth">
              Get started <ArrowRight />
            </Link>
          </Button>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} RITORA</span>
        <Link to="/auth">Sign in</Link>
      </footer>
    </div>
  );
}
