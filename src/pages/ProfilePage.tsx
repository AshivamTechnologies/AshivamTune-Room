import { AlertCircle, CheckCircle2, LogOut } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { RoomSummary } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import { getInitials } from '../lib/format';

interface ProfilePageProps {
  navigate: (path: string) => void;
}

const COLOR_OPTIONS = ['#32BEB9', '#CB61A5', '#428BCA', '#81D742', '#F59E0B', '#6366F1', '#EF4444'];

export function ProfilePage({ navigate }: ProfilePageProps) {
  const { user, loading, setSession, refreshUser, logout } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarColor, setAvatarColor] = useState(COLOR_OPTIONS[0]);
  const [myRooms, setMyRooms] = useState<RoomSummary[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Guest upgrade fields
  const [upgradeUsername, setUpgradeUsername] = useState('');
  const [upgradeEmail, setUpgradeEmail] = useState('');
  const [upgradePassword, setUpgradePassword] = useState('');
  const [upgrading, setUpgrading] = useState(false);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      setBio(user.bio);
      setAvatarColor(user.avatarColor);
      api
        .getMyRooms()
        .then((res) => setMyRooms(res.rooms))
        .catch(() => {});
    }
  }, [user]);

  if (!loading && !user) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#F7FAFA] px-4 py-16">
        <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#1E262B]">No active profile</h1>
          <p className="mt-2 text-sm text-[#4B5563]">
            Sign in or start a guest session to customize your profile.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login?redirect=/profile')}
            className="mt-6 rounded-lg bg-[#32BEB9] px-5 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (displayName.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await api.updateProfile({
        displayName: displayName.trim(),
        bio: bio.trim(),
        avatarColor,
      });
      await refreshUser();
      setMessage('Profile updated.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpgradeGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setUpgrading(true);
    try {
      const res = await api.upgradeGuest({
        username: upgradeUsername.trim(),
        email: upgradeEmail.trim(),
        displayName: displayName.trim() || user.displayName,
        password: upgradePassword,
      });
      setSession(res.user, res.token);
      setMessage('Your guest session has been upgraded to a full TuneRoom account.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to upgrade guest account.');
    } finally {
      setUpgrading(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F7FAFA]">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center font-display text-lg font-bold text-white shrink-0 border border-slate-200"
              style={{ backgroundColor: avatarColor }}
            >
              {getInitials(user.displayName)}
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1E262B]">{user.displayName}</h1>
              <p className="text-xs text-[#64748B] font-mono">
                @{user.username} · {user.isGuest ? 'Guest Session' : user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center justify-center rounded-lg bg-[#32BEB9] px-4 py-2 text-sm font-bold text-[#062928] hover:bg-[#2DA097] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('/create')}
              className="inline-flex items-center justify-center rounded-lg border border-[#32BEB9] bg-[#E8F8F7] px-4 py-2 text-sm font-bold text-[#0E5955] hover:bg-[#32BEB9] hover:text-[#062928] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Create Room
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#4B5563] hover:border-[#B3428B] hover:text-[#B3428B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#B91C1C]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-[#166534]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Profile Form */}
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <h2 className="font-display text-lg font-bold text-[#1E262B]">Profile Details</h2>
            <div>
              <label htmlFor="prof-display" className="block text-xs font-semibold text-[#1E262B] mb-1.5">
                Display name
              </label>
              <input
                id="prof-display"
                type="text"
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] focus:border-[#32BEB9] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-bio" className="block text-xs font-semibold text-[#1E262B] mb-1.5">
                Listener bio
              </label>
              <textarea
                id="prof-bio"
                rows={3}
                maxLength={200}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Favorite genres, gear, or listening hours..."
                className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none resize-none"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#1E262B] mb-2">Avatar color</span>
              <div className="flex flex-wrap items-center gap-2.5">
                {COLOR_OPTIONS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAvatarColor(hex)}
                    className={`w-8 h-8 rounded-lg transition-transform cursor-pointer ${
                      avatarColor === hex
                        ? 'ring-2 ring-[#1E262B] ring-offset-2 scale-110'
                        : 'opacity-85 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#32BEB9] px-5 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          {/* Right column: Recent Rooms + Optional Guest Upgrade */}
          <div className="lg:col-span-5 space-y-6">
            {user.isGuest && (
              <form
                onSubmit={handleUpgradeGuest}
                className="rounded-xl border border-[#32BEB9] bg-white p-6 space-y-4"
              >
                <h2 className="font-display text-base font-bold text-[#16807B]">
                  Save Your Guest Profile
                </h2>
                <p className="text-xs text-[#4B5563]">
                  Upgrade to a full account to keep your rooms and sign in from any device.
                </p>
                <input
                  type="text"
                  placeholder="Username (3–24 chars)"
                  value={upgradeUsername}
                  onChange={(e) => setUpgradeUsername(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3 py-2 text-sm text-[#1E262B] focus:border-[#32BEB9] focus:bg-white focus:outline-none"
                />
                <input
                  type="email"
                  placeholder="Email address"
                  value={upgradeEmail}
                  onChange={(e) => setUpgradeEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3 py-2 text-sm text-[#1E262B] focus:border-[#32BEB9] focus:bg-white focus:outline-none"
                />
                <input
                  type="password"
                  placeholder="Password (8+ chars)"
                  value={upgradePassword}
                  onChange={(e) => setUpgradePassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3 py-2 text-sm text-[#1E262B] focus:border-[#32BEB9] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={upgrading}
                  className="w-full rounded-lg bg-[#32BEB9] px-4 py-2 text-sm font-bold text-[#062928] hover:bg-[#2DA097] disabled:opacity-50 cursor-pointer"
                >
                  {upgrading ? 'Upgrading...' : 'Upgrade Account'}
                </button>
              </form>
            )}

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-[#1E262B] mb-3">
                Your Rooms ({myRooms.length})
              </h2>
              {myRooms.length === 0 ? (
                <p className="text-xs text-[#64748B]">No rooms joined yet.</p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {myRooms.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => navigate(`/room/${encodeURIComponent(r.code)}`)}
                      className="w-full py-2.5 flex items-center justify-between text-left hover:text-[#16807B] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-sm font-semibold text-[#1E262B] truncate">{r.name}</p>
                        <p className="text-xs text-[#64748B] font-mono">{r.code}</p>
                      </div>
                      <span className="text-xs font-semibold text-[#16807B] shrink-0">
                        {r.hostId === user.id ? 'Host' : 'Member'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
