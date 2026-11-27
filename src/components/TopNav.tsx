import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface TopNavProps {
  currentPath: string;
  navigate: (path: string) => void;
}

export function TopNav({ currentPath, navigate }: TopNavProps) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Music', path: '/music' },
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Create Room', path: '/create' },
    { label: 'Main Room', path: '/room' },
    { label: 'Room Settings', path: '/settings' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="font-display text-xl font-bold tracking-tight text-[#16807B] hover:text-[#B3428B] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#32BEB9] rounded"
        >
          TuneRoom
        </button>

        {/* Zone 2: Separate single-line section links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#16807B]">
          {navLinks.map((item) => {
            const isSettingsRoute =
              currentPath === '/settings' || /^\/room\/[^/]+\/settings$/i.test(currentPath);
            const isMainRoomRoute =
              currentPath === '/room' ||
              (/^\/room\/[^/]+$/i.test(currentPath) && !isSettingsRoute);
            const isActive =
              (item.path === '/' && currentPath === '/') ||
              (item.path === '/music' && currentPath.startsWith('/music')) ||
              (item.path === '/dashboard' && currentPath.startsWith('/dashboard')) ||
              (item.path === '/create' && currentPath.startsWith('/create')) ||
              (item.path === '/room' && isMainRoomRoute) ||
              (item.path === '/settings' && isSettingsRoute);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#B3428B] hover:underline underline-offset-4 ${
                  isActive ? 'text-[#B3428B] underline decoration-[#CB61A5]' : ''
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Separate Get Started & Login buttons on one line */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <div className="hidden sm:flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleNav('/dashboard')}
                className="inline-flex items-center justify-center rounded-lg bg-[#32BEB9] px-4 py-2 text-sm font-bold text-[#062928] hover:bg-[#2DA097] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#32BEB9]"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => handleNav('/profile')}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#1E262B] hover:border-[#32BEB9] hover:text-[#16807B] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#32BEB9]"
              >
                Profile
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleNav('/register')}
                className="inline-flex items-center justify-center rounded-lg bg-[#32BEB9] px-4 py-2 text-sm font-bold text-[#062928] hover:bg-[#2DA097] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#32BEB9]"
              >
                Get Started
              </button>
              <button
                type="button"
                onClick={() => handleNav('/login')}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#1E262B] hover:border-[#CB61A5] hover:text-[#B3428B] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#32BEB9]"
              >
                Login
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-[#16807B] hover:text-[#B3428B] hover:border-slate-300 cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {navLinks.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => handleNav(item.path)}
              className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-semibold text-[#16807B] hover:bg-[#F2FAFA] hover:text-[#B3428B] cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          {user ? (
            <div className="pt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleNav('/dashboard')}
                className="rounded-lg bg-[#32BEB9] px-3 py-2.5 text-center text-sm font-bold text-[#062928] hover:bg-[#2DA097] whitespace-nowrap cursor-pointer"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => handleNav('/profile')}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-center text-sm font-bold text-[#1E262B] hover:border-[#32BEB9] whitespace-nowrap cursor-pointer"
              >
                Profile
              </button>
            </div>
          ) : (
            <div className="pt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleNav('/register')}
                className="rounded-lg bg-[#32BEB9] px-3 py-2.5 text-center text-sm font-bold text-[#062928] hover:bg-[#2DA097] whitespace-nowrap cursor-pointer"
              >
                Get Started
              </button>
              <button
                type="button"
                onClick={() => handleNav('/login')}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-center text-sm font-bold text-[#1E262B] hover:border-[#CB61A5] whitespace-nowrap cursor-pointer"
              >
                Login
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
