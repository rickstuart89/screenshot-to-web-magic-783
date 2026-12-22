import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CarFront,
  ChartNoAxesColumn,
  Clock,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Route,
  Settings2,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { logoutFn } from './api.functions';
import { connectionQuery, sessionQuery } from './queries';
import { BrandIcon } from './brand-icon';

const nav = [
  { title: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { title: 'Trips', to: '/trips', icon: Route },
  { title: 'Time on location', to: '/time-on-location', icon: Clock },
  { title: 'Vehicles', to: '/vehicles', icon: CarFront },
  { title: 'Reports', to: '/reports', icon: ChartNoAxesColumn },
] as const;

export function ConnectionBanner() {
  const { data } = useQuery(connectionQuery);
  if (!data) return null;
  if (data.reachable) {
    return (
      <div className="connection-bar ok" role="status">
        <Wifi />
        The website and the iPhone app can exchange data
      </div>
    );
  }
  return (
    <div className="connection-bar down" role="alert">
      <WifiOff />
      The website and the iPhone app cannot exchange data right now. Signing in and loading data is not possible.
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
        <Link to="/" className="brand" aria-label="MilesToBooks">
          <div className="brand-lockup">
            <BrandIcon className="size-8" />
            <div className="brand-word">
              <b className="brand-full">MilesToBooks</b>
              <b className="brand-short" aria-hidden="true">MTB</b>
              <span className="text-primary">.</span>
            </div>
          </div>
          <div className="brand-sub brand-tagline">DRIVE. TRACK. CONNECT.</div>
        </Link>
        <div className="nav-label">WORKSPACE</div>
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
              One source: the MilesToBooks API
            </strong>
            The website and the iPhone app share your account and vehicles. Trips from the iPhone app do not all arrive here yet.
          </div>
          <Link to="/settings" className={`nav-item ${title === 'Settings' ? 'active' : ''}`}>
            <Settings2 />
            <span>Settings</span>
          </Link>
          <div className="px-3 pt-5 text-[9px] text-muted-foreground">
            MilesToBooks <span className="float-right">v0.2</span>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-title">
            <Button variant="ghost" size="icon" className="mobile-menu" aria-label="Open menu" onClick={() => setOpen(!open)}>
              <Menu />
            </Button>
            <span>Workspace</span>
            <ChevronRight className="size-3" />
            <strong>{title}</strong>
          </div>
          <div className="topbar-right">
            <span className="system-status text-muted-foreground">
              <span className="status-dot" />
              {email ? email : 'Ready to go'}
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
                  <DropdownMenuItem onClick={() => navigate({ to: '/settings' })}>Account &amp; settings</DropdownMenuItem>
                  <DropdownMenuItem onClick={signOut}>
                    <LogOut className="mr-2 size-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="outline" size="sm" asChild>
                <Link to="/auth">
                  Sign in <ChevronRight />
                </Link>
              </Button>
            )}
          </div>
        </header>
        <main className="workspace">
          <ConnectionBanner />
          {children}
          <footer className="footer-line">
            <span>© {new Date().getFullYear()} MilesToBooks</span>
            <span>
              <ShieldCheck className="inline size-3 mr-1" />
              Data via the MilesToBooks API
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
        <div className="eyebrow">YOUR WORKSPACE</div>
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
    setDate(new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Amsterdam' }).format(new Date()));
  }, []);
  return (
    <div className="date-chip">
      <Route className="size-3.5" />
      {date || 'Today'}
    </div>
  );
}
