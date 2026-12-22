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
  Monitor,
  Plug,
  Route as RouteIcon,
  ShieldCheck,
  Smartphone,
  Split,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandIcon } from './brand-icon';

const features = [
  {
    icon: Plug,
    title: 'Connect your accounting and other systems',
    text: 'Your mileage is available through the MilesToBooks API, so your bookkeeping, invoicing or own tools can read it directly instead of waiting for you to retype it.',
  },
  {
    icon: KeyRound,
    title: 'A separate key for every connection',
    text: 'Each system gets its own read-only key. It can read your records but never change them, and you can revoke it at any time.',
  },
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
    title: 'An audit trail of every change',
    text: 'Corrections never overwrite the past. You and your bookkeeper can always see what changed and why.',
  },
] as const;

const steps = [
  {
    title: 'Record on the road',
    text: 'Log your journeys in the iPhone app. The same account opens your web workspace, where your records come together.',
  },
  {
    title: 'Review on the web',
    text: 'Check business and private mileage, odometer readings and every change on a full screen, and correct what needs correcting.',
  },
  {
    title: 'Connect your bookkeeping',
    text: 'Create a read-only key in Settings and let your accounting software or another system read your mileage through the MilesToBooks API.',
  },
] as const;

const audiences = [
  {
    icon: Briefcase,
    title: 'Freelancers and business owners',
    text: 'Get business mileage out of your phone and into your bookkeeping, with time on work locations alongside.',
  },
  { icon: CarFront, title: 'Company car drivers', text: 'Keep business and private mileage clearly separated.' },
  { icon: FolderOpen, title: 'Small teams', text: 'Manage several vehicles in one workspace and connect it to the systems you already use.' },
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
      'Audit trail',
      'Read-only keys for accounting and other systems',
    ],
  },
] as const;

export function Landing() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Link to="/" className="brand-word brand-lockup" aria-label="MilesToBooks">
          <BrandIcon className="size-8" />
          <span className="brand-name">MilesToBooks<span>.</span></span>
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
            <div className="landing-kicker">DRIVE. TRACK. CONNECT.</div>
            <h1>
              From the driver’s seat <span>straight to your books.</span>
            </h1>
            <p>
              Most mileage trackers keep your trips inside a phone app. MilesToBooks records your driving on your iPhone, brings
              every kilometre and mile together in your web workspace, and lets your accounting software and other systems
              read it from there.
            </p>
            <p className="landing-note">Yes, kilometres are welcome too. KilometresToBooks just didn’t have the same ring to it.</p>
            <div className="landing-cta">
              <Button size="lg" asChild>
                <Link to="/auth">
                  Create your account <ArrowRight />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#zo-werkt-het">See how it connects</a>
              </Button>
            </div>
            <ul className="landing-checks">
              <li>
                <Check /> Connect accounting and other systems through the MilesToBooks API
              </li>
              <li>
                <Check /> One account for the iPhone app and your web workspace
              </li>
              <li>
                <Check /> Business and private mileage, clearly separated
              </li>
              <li>
                <Check /> 14 days free for eligible new subscribers, through the App Store on iPhone
              </li>
            </ul>
          </div>

          <div className="landing-preview" aria-label="Example of how your mileage moves through MilesToBooks">
            <div className="landing-preview-head">
              <span>
                <RouteIcon /> From road to records
              </span>
              <span className="tag">Example</span>
            </div>
            <ol className="landing-flow">
              <li>
                <span className="landing-flow-icon">
                  <BrandIcon className="size-10" lazy />
                </span>
                <div>
                  <small>1 · ON THE ROAD</small>
                  <strong>MilesToBooks on your iPhone</strong>
                  <p>Your journeys are recorded where they happen.</p>
                </div>
              </li>
              <li>
                <span className="landing-flow-icon">
                  <Monitor />
                </span>
                <div>
                  <small>2 · YOUR WEB WORKSPACE</small>
                  <strong>This month</strong>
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
                </div>
              </li>
              <li>
                <span className="landing-flow-icon">
                  <Plug />
                </span>
                <div>
                  <small>3 · YOUR OTHER SYSTEMS</small>
                  <strong>Accounting, invoicing and more</strong>
                  <p>Read-only access through the MilesToBooks API, with a key you can revoke.</p>
                  <div className="landing-flow-chips">
                    <span className="tag">Accounting</span>
                    <span className="tag">Invoicing</span>
                    <span className="tag">Your own tools</span>
                  </div>
                </div>
              </li>
            </ol>
          </div>
        </section>

        <section id="functies" className="landing-section">
          <div className="landing-section-head">
            <div className="landing-kicker">BUILT TO CONNECT</div>
            <h2>Mileage your administration can actually use</h2>
            <p>
              No retyping, no end-of-month exports passed around by email. MilesToBooks keeps your records organised, shows exactly
              how every total is calculated, and makes them readable for the systems you already work with.
            </p>
            <p>
              There are no ready-made connectors for specific accounting packages yet. Any system that can read an API can
              connect with its own key.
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
            <h2>From your iPhone to your bookkeeping in three steps</h2>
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
            <div className="landing-kicker">WHO MILESTOBOOKS IS FOR</div>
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
            <h2>14 days free for eligible new subscribers</h2>
            <p>
              The free period starts only after you confirm a subscription through the App Store on your iPhone. Creating
              an account, pairing your iPhone or opening the app does not start one. Apple decides whether you are eligible.
            </p>
            <p>
              After the 14 days, your subscription renews automatically at the price of the plan you selected, unless you
              cancel before then. You manage and cancel it under Subscriptions in your Apple account.
            </p>
            <p>
              The iPhone app has not been released yet, so subscriptions cannot be purchased today. You can already create
              your account; the same account gives you access to the web workspace.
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
            All prices include VAT. Subscriptions are purchased and managed through the App Store on iPhone. The iPhone app
            has not been released yet, so payments are not live; you can already create your account.
          </p>
        </section>

        <section className="landing-final">
          <h2>Ready to get your mileage into your books?</h2>
          <p>Create your account today. Once the iPhone app is released, eligible new subscribers get 14 days free after confirming a subscription through the App Store.</p>
          <Button size="lg" asChild>
            <Link to="/auth">
              Get started <ArrowRight />
            </Link>
          </Button>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} MilesToBooks · Drive. Track. Connect.</span>
        <nav aria-label="Legal and account links">
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms of use</Link>
          <Link to="/support">Support</Link>
          <Link to="/auth">Sign in</Link>
        </nav>
      </footer>
    </div>
  );
}
