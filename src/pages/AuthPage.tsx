import { AlertCircle, ArrowRight, UserCheck } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';

interface AuthPageProps {
  initialMode?: 'login' | 'register' | 'guest';
  redirectTo?: string;
  navigate: (path: string) => void;
  transparent?: boolean;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Alex Mercer (Host)',
    email: 'alex@tuneroom.app',
    password: 'TuneRoomDemo1!',
  },
  {
    label: 'Maya Lin (Host)',
    email: 'maya@tuneroom.app',
    password: 'TuneRoomDemo2!',
  },
  {
    label: 'Sam Rivera (Member)',
    email: 'sam@tuneroom.app',
    password: 'TuneRoomDemo3!',
  },
];

export function AuthPage({
  initialMode = 'login',
  redirectTo = '/dashboard',
  navigate,
  transparent = false,
}: AuthPageProps) {
  const { setSession } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'guest'>(initialMode);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [guestName, setGuestName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Enter your email or username and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.login(identifier.trim(), password);
      setSession(res.user, res.token);
      navigate(redirectTo);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setError('');
    setSubmitting(true);
    try {
      const res = await api.login(demoEmail, demoPassword);
      setSession(res.user, res.token);
      navigate(redirectTo);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(username.trim())) {
      setError('Username must be 3–24 characters using letters, numbers, or underscores.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (displayName.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.register({
        username: username.trim(),
        email: email.trim(),
        displayName: displayName.trim(),
        password,
      });
      setSession(res.user, res.token);
      navigate(redirectTo);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (guestName.trim().length < 2 || guestName.trim().length > 32) {
      setError('Guest display name must be between 2 and 32 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.joinGuest(guestName.trim());
      setSession(res.user, res.token);
      navigate(redirectTo);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start guest session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`${
        transparent ? '' : 'min-h-[calc(100vh-4rem)] bg-[#F7FAFA]'
      } flex items-center justify-center px-4 py-12`}
    >
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Auth Form */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-md p-6 sm:p-8 shadow-xl">
          <p className="text-xs font-bold tracking-wide text-[#16807B] mb-1">TuneRoom Member Access</p>
          <h1 className="font-display text-2xl font-bold text-[#B3428B]">
            {mode === 'login'
              ? 'Sign in to TuneRoom'
              : mode === 'register'
              ? 'Create your TuneRoom account'
              : 'Join instantly as a guest'}
          </h1>
          <p className="mt-1.5 text-sm text-[#4B5563]">
            {mode === 'guest'
              ? 'Pick a display name to listen, chat, and queue tracks right away.'
              : 'Sync playback across devices, save your rooms, and host live sessions.'}
          </p>

          {/* Segmented Mode Tabs */}
          <div className="mt-6 grid grid-cols-3 gap-1 rounded-lg bg-[#F4F7F8] p-1 border border-slate-200">
            {(
              [
                { id: 'login', label: 'Sign In' },
                { id: 'register', label: 'Register' },
                { id: 'guest', label: 'Guest Join' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError('');
                }}
                className={`rounded-md py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === tab.id
                    ? 'bg-[#32BEB9] text-[#062928]'
                    : 'text-[#4B5563] hover:text-[#1E262B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#B91C1C]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-xs font-semibold text-[#1E262B] mb-1.5"
                >
                  Email or username
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="alex@tuneroom.app"
                  className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#1E262B] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#32BEB9] px-4 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 text-center text-xs text-[#4B5563]">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className="font-bold text-[#16807B] hover:text-[#B3428B] underline underline-offset-2 cursor-pointer"
                >
                  Register with your email
                </button>
              </div>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-username"
                    className="block text-xs font-semibold text-[#1E262B] mb-1.5"
                  >
                    Username
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="jordan_k"
                    className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-display"
                    className="block text-xs font-semibold text-[#1E262B] mb-1.5"
                  >
                    Display name
                  </label>
                  <input
                    id="reg-display"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Jordan Kim"
                    className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-semibold text-[#1E262B] mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jordan@example.com"
                  className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-semibold text-[#1E262B] mb-1.5"
                >
                  Password (minimum 8 characters)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#32BEB9] px-4 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {mode === 'guest' && (
            <form onSubmit={handleGuest} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="guest-name"
                  className="block text-xs font-semibold text-[#1E262B] mb-1.5"
                >
                  Display name for this session
                </label>
                <input
                  id="guest-name"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Listening Guest"
                  className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#32BEB9] px-4 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <span>{submitting ? 'Starting session...' : 'Continue as Guest'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        {/* Right Demo Accounts Panel */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-[#16807B] text-sm font-bold mb-2">
            <UserCheck className="w-4 h-4" />
            <span>Demo Accounts</span>
          </div>
          <p className="text-xs text-[#4B5563] leading-relaxed">
            Test multi-user synchronized playback across two browser tabs or separate devices with
            ready-to-use accounts.
          </p>

          <div className="mt-5 divide-y divide-slate-200 border-t border-slate-200">
            {DEMO_ACCOUNTS.map((acc) => (
              <div key={acc.email} className="py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1E262B] truncate">{acc.label}</p>
                  <p className="text-xs font-mono text-[#64748B] truncate">
                    {acc.email} · {acc.password}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDemoLogin(acc.email, acc.password)}
                  className="rounded-lg border border-[#32BEB9] bg-[#E8F8F7] px-3 py-1.5 text-xs font-bold text-[#0E5955] hover:bg-[#32BEB9] hover:text-[#062928] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Use Account
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
