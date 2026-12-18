import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CarFront,
  ChartNoAxesColumn,
  Clock,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Route,
  Settings2,
  ShieldCheck,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { logoutFn } from './api.functions';
import { connectionQuery, sessionQuery } from './queries';

const nav = [
  { title: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { title: 'Ritten', to: '/ritten', icon: Route },
  { title: 'Tijd op locatie', to: '/tijd-op-locatie', icon: Clock },
  { title: 'Klanten', to: '/klanten', icon: Users },
  { title: 'Projecten', to: '/projecten', icon: FolderOpen },
  { title: 'Voertuigen', to: '/voertuigen', icon: CarFront },
  { title: 'Rapporten', to: '/rapporten', icon: ChartNoAxesColumn },
] as const;

export function ConnectionBanner() {
  const { data } = useQuery(connectionQuery);
  if (!data) return null;
  if (data.reachable) {
    return (
      <div className="connection-bar ok" role="status">
        <Wifi />
        De website en de iPhone-app kunnen gegevens uitwisselen
      </div>
    );
  }
  return (
    <div className="connection-bar down" role="alert">
      <WifiOff />
      De website en de iPhone-app kunnen nu geen gegevens uitwisselen. Inloggen en gegevens ophalen zijn niet mogelijk.
    </div>
  );
}

export function Shell({ children, title = 'Dashboard' }: { children: ReactNode; title?: string }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: session } = useQuery(sessionQuery);
  const email = session?.email ?? '';

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await logoutFn();
    await navigate({ to: '/auth', replace: true });
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'mobile-open' : ''}`}>
        <Link to="/" className="brand" aria-label="RITORA">
          <div className="brand-word">
            RITORA<span className="text-primary">.</span>
          </div>
          <div className="brand-sub">RITTENREGISTRATIE</div>
        </Link>
        <div className="nav-label">WERKOMGEVING</div>
        <nav>
          {nav.map((item) => (
            <Link key={item.to} to={item.to} onClick={() => setOpen(false)} className={`nav-item ${title === item.title ? 'active' : ''}`}>
              <item.icon />
              <span>{item.title}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="connection-note">
            <strong>
              <ShieldCheck className="inline mr-2 size-3 text-primary" />
              Eén bron: de RITORA-API
            </strong>
            De website en de iPhone-app delen je account en voertuigen. Ritten uit de iPhone-app komen hier nog niet allemaal binnen.
          </div>
          <Link to="/instellingen" className={`nav-item ${title === 'Instellingen' ? 'active' : ''}`}>
            <Settings2 />
            <span>Instellingen</span>
          </Link>
          <div className="px-3 pt-5 text-[9px] text-muted-foreground">
            RITORA <span className="float-right">v0.2</span>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-title">
            <Button variant="ghost" size="icon" className="mobile-menu" aria-label="Menu openen" onClick={() => setOpen(!open)}>
              <Menu />
            </Button>
            <span>Werkruimte</span>
            <ChevronRight className="size-3" />
            <strong>{title}</strong>
          </div>
          <div className="topbar-right">
            <span className="system-status text-muted-foreground">
              <span className="status-dot" />
              {email ? email : 'Klaar voor vertrek'}
            </span>
            {email ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 h-auto px-0">
                    <div className="avatar">{email.slice(0, 2).toUpperCase()}</div>
                    <ChevronDown className="text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <div className="p-2 text-xs text-muted-foreground">{email}</div>
                  <DropdownMenuItem onClick={() => navigate({ to: '/instellingen' })}>Account &amp; instellingen</DropdownMenuItem>
                  <DropdownMenuItem onClick={signOut}>
                    <LogOut className="mr-2 size-4" />
                    Uitloggen
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="outline" size="sm" asChild>
                <Link to="/auth">
                  Inloggen <ChevronRight />
                </Link>
              </Button>
            )}
          </div>
        </header>
        <main className="workspace">
          <ConnectionBanner />
          {children}
          <footer className="footer-line">
            <span>© {new Date().getFullYear()} RITORA</span>
            <span>
              <ShieldCheck className="inline size-3 mr-1" />
              Gegevens via de RITORA-API
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export function PageHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">JOUW WERKOMGEVING</div>
        <h1>{title}</h1>
        <div className="subtitle">{subtitle}</div>
      </div>
      {action ?? <Today />}
    </div>
  );
}

export function Today() {
  const [date, setDate] = useState('');
  useEffect(() => {
    setDate(new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Amsterdam' }).format(new Date()));
  }, []);
  return (
    <div className="date-chip">
      <Route className="size-3.5" />
      {date || 'Vandaag'}
    </div>
  );
}
