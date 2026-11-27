import { useCallback, useEffect, useState } from 'react';
import { TopNav } from './components/TopNav';
import { AuthProvider } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { CreateRoomPage } from './pages/CreateRoomPage';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { MusicExplorePage } from './pages/MusicExplorePage';
import { ProfilePage } from './pages/ProfilePage';
import { RoomPage } from './pages/RoomPage';
import { MainRoomHubPage, RoomSettingsHubPage } from './pages/RoomSectionResolvers';
import { RoomSettingsPage } from './pages/RoomSettingsPage';

function RouterContent() {
  const [locationStr, setLocationStr] = useState(
    () => window.location.pathname + window.location.search + window.location.hash
  );

  const navigate = useCallback((to: string) => {
    if (to.startsWith('/#')) {
      const targetId = to.slice(2);
      if (window.location.pathname !== '/') {
        window.history.pushState({}, '', '/');
        setLocationStr('/');
        window.setTimeout(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    if (to === window.location.pathname + window.location.search) return;
    window.history.pushState({}, '', to);
    setLocationStr(to);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setLocationStr(window.location.pathname + window.location.search + window.location.hash);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const url = new URL(locationStr, window.location.origin);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';
  const redirectParam = url.searchParams.get('redirect') || '/dashboard';

  const renderPage = () => {
    if (pathname === '/') {
      return <LandingPage navigate={navigate} />;
    }
    if (pathname === '/login') {
      return <AuthPage initialMode="login" redirectTo={redirectParam} navigate={navigate} />;
    }
    if (pathname === '/register') {
      return <AuthPage initialMode="register" redirectTo={redirectParam} navigate={navigate} />;
    }
    if (pathname === '/music') {
      return <MusicExplorePage navigate={navigate} />;
    }
    if (pathname === '/dashboard') {
      return <DashboardPage navigate={navigate} />;
    }
    if (pathname === '/create') {
      return <CreateRoomPage navigate={navigate} />;
    }
    if (pathname === '/profile') {
      return <ProfilePage navigate={navigate} />;
    }
    if (pathname === '/room') {
      return <MainRoomHubPage navigate={navigate} />;
    }
    if (pathname === '/settings') {
      return <RoomSettingsHubPage navigate={navigate} />;
    }

    const settingsMatch = /^\/room\/([^/]+)\/settings$/i.exec(pathname);
    if (settingsMatch) {
      return <RoomSettingsPage code={decodeURIComponent(settingsMatch[1])} navigate={navigate} />;
    }

    const roomMatch = /^\/room\/([^/]+)$/i.exec(pathname);
    if (roomMatch) {
      return <RoomPage code={decodeURIComponent(roomMatch[1])} navigate={navigate} />;
    }

    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-xl border border-slate-200 bg-[#F7FAFA] p-8">
          <h1 className="font-display text-2xl font-bold text-[#1E262B]">Page Not Found</h1>
          <p className="mt-2 text-sm text-slate-600">
            The screen you requested does not exist on TuneRoom.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-6 rounded-lg bg-[#32BEB9] px-5 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] transition-colors cursor-pointer"
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white text-[#1E262B]">
      <TopNav currentPath={pathname} navigate={navigate} />
      <main>{renderPage()}</main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RouterContent />
    </AuthProvider>
  );
}
