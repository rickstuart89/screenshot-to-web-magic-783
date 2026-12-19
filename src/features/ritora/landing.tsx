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
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const features = [
  {
    icon: RouteIcon,
    title: 'Capture every journey',
    text: 'Keep start and end points, times and distances together in one trip log. Add any missing details whenever it suits you.',
  },
  {
    icon: Split,
    title: 'Separate business and private mileage',
    text: 'Mark each journey as business, private or mixed. Nothing counts as business mileage until you say it does.',
  },
  {
    icon: Gauge,
    title: 'Know where every kilometre comes from',
    text: 'GPS distances, corrected distances and odometer readings are shown separately, so every figure is easy to trace.',
  },
  {
    icon: CarFront,
    title: 'All your vehicles',
    text: 'Cars, vans and motorcycles, each with its own registration, fuel type and odometer readings.',
  },
  {
    icon: Briefcase,
    title: 'Time on location, for work only',
    text: 'See time spent on location for business trips, separately from driving time. Private trips are excluded.'
  },
  {
    icon: ChartNoAxesColumn,
    title: 'Reports by month and year',
    text: 'See your monthly and annual totals at a glance, with business and private mileage clearly separated.',
  },
  {
    icon: History,
    title: 'A clear history of every change',
    text: 'Corrections never overwrite the past. You can always see what changed and why.',
  },
  {
    icon: KeyRound,
    title: 'Connect your other tools',
    text: 'Give your accounting software or another system read-only access with its own key, and revoke it at any time.',
  },
] as const;

const steps = [
  {
    title: 'Create your account',
    text: 'Use the same account on the web and in the iPhone app. You will be ready in about a minute.',
  },
  { title: 'Add your vehicle', text: 'Enter the make, registration and current odometer reading.' },
  {
    title: 'Start logging',
    text: 'Mark each journey as business or private, then keep track of your totals in Reports.',
  },
] as const;

const audiences = [
  {
    icon: Briefcase,
    title: 'Freelancers and business owners',
    text: 'Keep business mileage and time on work locations clearly organised.',
  },
  { icon: CarFront, title: 'Company car drivers', text: 'Keep business and private mileage clearly separated.' },
  { icon: FolderOpen, title: 'Small teams', text: 'Manage several vehicles in one tidy workspace.' },
  {
    icon: Gauge,
    title: 'Everyday drivers',
    text: 'A simple way to see how much you drive, month by month and year by year.',
  },
] as const;

const plans = [
  {
    name: 'Personal',
    forWhom: 'For individuals who want a simple, reliable trip log.',
    month: '4.95',
    year: '49',
    featured: false,
    items: [
      'One vehicle',
      'Unlimited journeys',
      'Business and private mileage separated',
      'Monthly and annual reports',
      'Access on the web and iPhone',
    ],
  },
  {
    name: 'Business',
    forWhom: 'For business owners and small teams.',
    month: '8.95',
    year: '89',
    featured: true,
    items: [
      'Everything in Personal',
      'Multiple vehicles',
      'Full change history',
      'Read-only keys for accounting and other systems',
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
            <div className="landing-kicker">14 DAYS FREE IN THE IPHONE APP</div>
            <h1>
              Every journey. Every kilometre. Every mile. <span>All in one place.</span>
            </h1>
            <p>
              RITORA brings your journeys, mileage and business/private split together in one clear trip log. Built for
              business owners, company car drivers and anyone who wants to keep track of their driving.
            </p>
            <div className="landing-cta">
              <Button size="lg" asChild>
                <Link to="/auth">
                  Create your account <ArrowRight />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#functies">Explore features</a>
              </Button>
            </div>
            <ul className="landing-checks">
              <li>
                <Check /> Your trial starts when you first use RITORA on your iPhone
              </li>
              <li>
                <Check /> One account for web and iPhone
              </li>
              <li>
                <Check /> Business and private mileage, clearly separated
              </li>
              <li>
                <Check /> Your data stays private to you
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
            <div className="landing-kicker">EVERYTHING IN ONE PLACE</div>
            <h2>A complete trip log, without the spreadsheet</h2>
            <p>
              No scattered notes, no end-of-month guesswork. RITORA keeps your records organised and shows exactly how every
              total is calculated.
            </p>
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
            <h2>Start logging in three simple steps</h2>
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
            <div className="landing-kicker">AT YOUR DESK. ON THE ROAD.</div>
            <h2>One account, wherever the day takes you</h2>
            <p>
              Use the same sign-in for the website and iPhone app. Your vehicles stay in sync across both, and pairing your
              iPhone takes just a one-time code from the website.
            </p>
            <p className="landing-note">
              Trip syncing from the iPhone app is still incomplete, so some journeys may not appear on the website yet.
            </p>
          </div>
          <ul className="landing-split-list">
            <li>
              <Smartphone />
              <div>
                <strong>Simple, secure pairing</strong>
                <span>Your iPhone only appears as connected after you confirm the website’s one-time code in the app.</span>
              </div>
            </li>
            <li>
              <CarFront />
              <div>
                <strong>Your vehicles, wherever you sign in</strong>
                <span>Add a vehicle on the web or in the app and it will appear in both.</span>
              </div>
            </li>
            <li>
              <ShieldCheck />
              <div>
                <strong>Your data stays yours</strong>
                <span>Your journeys, vehicles and reports are visible only to your account.</span>
              </div>
            </li>
          </ul>
        </section>

        <section id="voor-wie" className="landing-section">
          <div className="landing-section-head">
            <div className="landing-kicker">WHO RITORA IS FOR</div>
            <h2>For work, for life, and everything in between</h2>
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
            <h2>Try RITORA free for 14 days</h2>
            <p>
              Your trial starts when you first use the iPhone app on that device—not when you create your web account.
              Website synchronisation is available during the trial. The trial is currently per iPhone, not per account.
            </p>
            <p>
              After 14 days, the app asks you to choose a subscription. Your trips stay saved on your iPhone, but
              synchronisation with the website pauses. It resumes once the app detects an active subscription.
            </p>
            <p>
              Choose the plan that fits the way you drive below. Subscriptions will be available in the iPhone app,
              with the same account giving you access to the web workspace.
            </p>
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
            All prices include VAT. Subscriptions will be purchased and managed through the App Store. Payments are not live
            yet, but you can already create your account.
          </p>
        </section>

        <section className="landing-final">
          <h2>Ready for a clearer trip log?</h2>
          <p>Create your account, then try the iPhone app free for 14 days from your first use on that device.</p>
          <Button size="lg" asChild>
            <Link to="/auth">
              Get started <ArrowRight />
            </Link>
          </Button>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} RITORA</span>
        <nav aria-label="Legal and account links">
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms of use</Link>
          <Link to="/auth">Sign in</Link>
        </nav>
      </footer>
    </div>
  );
}
