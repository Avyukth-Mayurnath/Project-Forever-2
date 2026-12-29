import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutGrid, ScrollText, Award, Compass, MessagesSquare, Heart, ShieldCheck, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { Spinner } from '@/components/ui';

const NAV = [
  { to: '/museum', label: 'Museum', icon: LayoutGrid },
  { to: '/tributes', label: 'Amma & Appa', icon: Heart },
  { to: '/hall-of-fame', label: 'Hall of Fame', icon: Award },
  { to: '/future', label: 'Future Wing', icon: Compass },
  { to: '/lounge', label: 'Lounge', icon: MessagesSquare },
  { to: '/forever', label: 'Forever Room', icon: ScrollText },
];

export default function Shell() {
  const { profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen texture-vignette">
      <header className="sticky top-0 z-40 border-b border-champagne/15 bg-navy-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <NavLink to="/museum" className="flex items-center gap-3">
            <span className="gold-text font-display text-lg font-semibold tracking-wide">PROJECT FOREVER</span>
          </NavLink>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2 font-sans text-[11px] uppercase tracking-widest2 transition-colors ${
                    isActive ? 'text-champagne-bright' : 'text-ivory/60 hover:text-ivory'
                  }`
                }
              >
                <item.icon className="h-3.5 w-3.5" aria-hidden />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <NavLink
                to="/admin"
                className="hidden items-center gap-2 border border-champagne/40 px-3 py-2 font-sans text-[11px] uppercase tracking-widest2 text-champagne-bright transition-colors hover:bg-champagne/10 sm:flex"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                Admin
              </NavLink>
            )}
            {profile && (
              <button
                onClick={async () => {
                  await signOut();
                  navigate('/auth');
                }}
                className="hidden items-center gap-2 px-3 py-2 font-sans text-[11px] uppercase tracking-widest2 text-ivory/50 transition-colors hover:text-ivory sm:flex"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden />
                @{profile.username ?? profile.display_name}
              </button>
            )}
            <button
              className="p-2 text-ivory/70 lg:hidden"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-label="Toggle menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <nav className="border-t border-champagne/10 px-4 pb-4 pt-2 lg:hidden" aria-label="Mobile">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-2 py-3 font-sans text-xs uppercase tracking-widest2 ${
                    isActive ? 'text-champagne-bright' : 'text-ivory/70'
                  }`
                }
              >
                <item.icon className="h-4 w-4" aria-hidden />
                {item.label}
              </NavLink>
            ))}
            {isAdmin && (
              <NavLink
                to="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-2 py-3 font-sans text-xs uppercase tracking-widest2 text-champagne-bright"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden />
                Admin
              </NavLink>
            )}
            <button
              onClick={async () => {
                setOpen(false);
                await signOut();
                navigate('/auth');
              }}
              className="flex w-full items-center gap-3 px-2 py-3 font-sans text-xs uppercase tracking-widest2 text-ivory/70"
            >
              <LogOut className="h-4 w-4" aria-hidden />
              Sign out
            </button>
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
        <Outlet />
      </main>

      <footer className="border-t border-champagne/10 py-8 text-center">
        <p className="font-serif text-sm italic text-ivory/40">
          Project Forever — a private family museum. Built with love.
        </p>
      </footer>
    </div>
  );
}

export function RequireAuth() {
  const { loading, userId } = useAuth();
  if (loading) return <Spinner label="Checking your key" />;
  if (!userId) return <NavigateToAuth />;
  return <Outlet />;
}

function NavigateToAuth() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/auth', { replace: true });
  }, [navigate]);
  return null;
}
