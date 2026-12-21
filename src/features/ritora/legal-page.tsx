import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from '@tanstack/react-router';

export type LegalSectionProps = {
  number: number;
  title: string;
  children: ReactNode;
};

export function LegalSection({ number, title, children }: LegalSectionProps) {
  return (
    <section className="legal-section" aria-labelledby={`legal-section-${number}`}>
      <h2 id={`legal-section-${number}`}>
        <span>{String(number).padStart(2, '0')}</span>
        {title}
      </h2>
      <div className="legal-section-body">{children}</div>
    </section>
  );
}

export function LegalContact() {
  return (
    <p>
      MilesToBooks is operated by MAN AND CAM. For questions about these terms or your privacy, email{' '}
      <a href="mailto:info@stu-art.nl">info@stu-art.nl</a>.
    </p>
  );
}

export function LegalPage({
  eyebrow,
  title,
  description,
  updated = '19 December 2026',
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <div className="legal-page">
      <header className="legal-nav">
        <Link to="/" className="brand-word" aria-label="MilesToBooks home">
          MilesToBooks<span>.</span>
        </Link>
        <Link to="/" className="legal-back-link">
          <ArrowLeft aria-hidden="true" /> Back to home
        </Link>
      </header>

      <main className="legal-main">
        <header className="legal-hero">
          <div className="landing-kicker">{eyebrow}</div>
          <h1>{title}</h1>
          <p>{description}</p>
          <div className="legal-updated">Last updated: {updated}</div>
        </header>

        <div className="legal-content">{children}</div>
      </main>

      <footer className="legal-footer">
        <span>© {new Date().getFullYear()} MilesToBooks</span>
        <nav aria-label="Legal pages">
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms of use</Link>
          <Link to="/support">Support</Link>
          <Link to="/auth">Sign in</Link>
        </nav>
      </footer>
    </div>
  );
}
