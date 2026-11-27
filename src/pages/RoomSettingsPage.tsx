import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Crown,
  ImageIcon,
  ShieldAlert,
  Trash2,
  UserCheck,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  DEFAULT_ROOM_BACKGROUND,
  ROOM_BACKGROUND_PRESETS,
  type PlaybackControlMode,
  type RoomFullState,
} from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import { getInitials } from '../lib/format';
import { ArtworkImage } from '../components/ArtworkImage';

interface RoomSettingsPageProps {
  code: string;
  navigate: (path: string) => void;
}

export function RoomSettingsPage({ code, navigate }: RoomSettingsPageProps) {
  const { user, loading: authLoading } = useAuth();
  const [state, setState] = useState<RoomFullState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [backgroundUrl, setBackgroundUrl] = useState(DEFAULT_ROOM_BACKGROUND);
  const [isPublic, setIsPublic] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [chatMuted, setChatMuted] = useState(false);
  const [allowGuestQueue, setAllowGuestQueue] = useState(true);
  const [playbackMode, setPlaybackMode] = useState<PlaybackControlMode>('everyone');
  const [selectedHostId, setSelectedHostId] = useState('');

  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading || !user) return;
    setLoading(true);
    api
      .getRoom(code)
      .then((res) => {
        setState(res);
        setName(res.room.name);
        setDescription(res.room.description);
        setBackgroundUrl(res.room.backgroundUrl || DEFAULT_ROOM_BACKGROUND);
        setIsPublic(res.room.isPublic);
        setIsLocked(res.room.isLocked);
        setChatMuted(res.room.chatMuted);
        setAllowGuestQueue(res.room.allowGuestQueue);
        setPlaybackMode(res.room.playbackMode);
      })
      .catch((err) => {
        setLoadError(err instanceof ApiError ? err.message : 'Could not load room settings.');
      })
      .finally(() => setLoading(false));
  }, [code, user, authLoading]);

  if (!authLoading && !user) {
    return (
      <div className="relative min-h-[calc(100vh-4rem)] bg-[#071414] px-4 py-16 overflow-x-hidden">
        <div className="pointer-events-none fixed inset-0 top-16 z-0" aria-hidden="true">
          <ArtworkImage
            src="/src/assets/images/tuneroom_violin_studio_1795436347912.jpg"
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#071414]/72" />
        </div>
        <div className="relative z-10 mx-auto max-w-xl rounded-xl border border-white/20 bg-white/95 backdrop-blur-md p-8 text-center shadow-xl">
          <h1 className="font-display text-xl font-bold text-[#1E262B]">Sign in required</h1>
          <button
            type="button"
            onClick={() => navigate(`/login?redirect=/room/${encodeURIComponent(code)}/settings`)}
            className="mt-5 rounded-lg bg-[#32BEB9] px-5 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="relative min-h-[calc(100vh-4rem)] bg-[#071414] overflow-x-hidden">
        <div className="pointer-events-none fixed inset-0 top-16 z-0" aria-hidden="true">
          <ArtworkImage
            src="/src/assets/images/tuneroom_violin_studio_1795436347912.jpg"
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#071414]/72" />
        </div>
        <div className="relative z-10 mx-auto max-w-3xl px-4 py-10">
          <div className="h-72 rounded-xl border border-white/20 bg-white/80 animate-pulse" />
        </div>
      </div>
    );
  }

  if (loadError || !state) {
    return (
      <div className="relative min-h-[calc(100vh-4rem)] bg-[#071414] px-4 py-16 overflow-x-hidden">
        <div className="pointer-events-none fixed inset-0 top-16 z-0" aria-hidden="true">
          <ArtworkImage
            src="/src/assets/images/tuneroom_violin_studio_1795436347912.jpg"
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#071414]/72" />
        </div>
        <div className="relative z-10 mx-auto max-w-xl rounded-xl border border-white/20 bg-white/95 backdrop-blur-md p-8 text-center shadow-xl">
          <AlertCircle className="w-8 h-8 text-[#C81E1E] mx-auto mb-3" />
          <p className="text-sm text-[#4B5563]">{loadError || 'Room not found.'}</p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mt-5 rounded-lg bg-[#32BEB9] px-4 py-2 text-sm font-bold text-[#062928] hover:bg-[#2DA097] cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isHost = user?.id === state.room.hostId;
  if (!isHost) {
    return (
      <div className="relative min-h-[calc(100vh-4rem)] bg-[#071414] px-4 py-16 overflow-x-hidden">
        <div className="pointer-events-none fixed inset-0 top-16 z-0" aria-hidden="true">
          <ArtworkImage
            src={state.room.backgroundUrl || '/src/assets/images/tuneroom_violin_studio_1795436347912.jpg'}
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#071414]/72" />
        </div>
        <div className="relative z-10 mx-auto max-w-xl rounded-xl border border-white/20 bg-white/95 backdrop-blur-md p-8 text-center shadow-xl">
          <ShieldAlert className="w-9 h-9 text-[#B3428B] mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold text-[#1E262B]">Host Access Required</h1>
          <p className="mt-2 text-sm text-[#4B5563]">
            Only the room host ({state.room.hostName}) can modify settings for {state.room.code}.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/room/${encodeURIComponent(state.room.code)}`)}
            className="mt-5 rounded-lg bg-[#32BEB9] px-5 py-2 text-sm font-bold text-[#062928] hover:bg-[#2DA097] cursor-pointer"
          >
            Return to Room
          </button>
        </div>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (name.trim().length < 2) {
      setError('Room name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await api.updateRoomSettings(state.room.code, {
        name: name.trim(),
        description: description.trim(),
        backgroundUrl,
        isPublic,
        isLocked,
        chatMuted,
        allowGuestQueue,
        playbackMode,
      });
      setFeedback('Room settings updated and synced.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleTransfer = async () => {
    if (!selectedHostId) return;
    setError('');
    try {
      await api.transferHost(state.room.code, selectedHostId);
      navigate(`/room/${encodeURIComponent(state.room.code)}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to transfer host.');
    }
  };

  const handleDelete = async () => {
    try {
      await api.deleteRoom(state.room.code);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete room.');
    }
  };

  const otherMembers = state.members.filter((m) => m.userId !== user?.id);

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-[#071414] overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 top-16 z-0" aria-hidden="true">
        <ArtworkImage
          src={backgroundUrl || '/src/assets/images/tuneroom_violin_studio_1795436347912.jpg'}
          alt=""
          className="h-full w-full object-cover transition-all duration-500"
        />
        <div className="absolute inset-0 bg-[#071414]/70" />
      </div>

      <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <button
          type="button"
          onClick={() => navigate(`/room/${encodeURIComponent(state.room.code)}`)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5EEAD4] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {state.room.name}</span>
        </button>

        {/* Host & Profile Card (Host Only) */}
        <div className="rounded-xl border border-white/20 bg-white/95 backdrop-blur-md p-6 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-bold text-[#16807B] mb-4">
            <Crown className="w-4 h-4" />
            <span>Host &amp; Profile</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center font-display text-base font-bold text-white shrink-0 border border-slate-200"
                style={{ backgroundColor: user.avatarColor }}
              >
                {getInitials(user.displayName)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-display text-base font-bold text-[#1E262B] truncate">
                    {user.displayName}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3428B]">
                    <UserCheck className="w-3.5 h-3.5" />
                    Host
                  </span>
                </div>
                <p className="text-xs font-mono text-[#64748B] truncate">
                  @{user.username} · {user.isGuest ? 'Guest Session' : user.email}
                </p>
                {user.bio && (
                  <p className="mt-1 text-xs text-[#4B5563] truncate">{user.bio}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="rounded-lg border border-[#32BEB9] bg-[#E8F8F7] px-4 py-2 text-xs font-bold text-[#0E5955] hover:bg-[#32BEB9] hover:text-[#062928] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open My Profile
            </button>
          </div>
        </div>

        {/* Host Room Controls */}
        <div className="rounded-xl border border-white/20 bg-white/95 backdrop-blur-md p-6 sm:p-8 shadow-xl">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1E262B]">Room Settings</h1>
              <p className="text-xs font-mono text-[#16807B] mt-1">
                {state.room.code} · Host-only governance &amp; background
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#B91C1C]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {feedback && (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-[#166534]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{feedback}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="mt-6 space-y-5">
            {/* Room Background Image Selector */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <ImageIcon className="w-4 h-4 text-[#16807B]" />
                <span className="text-xs font-semibold text-[#1E262B]">
                  Main Room Background Image
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {ROOM_BACKGROUND_PRESETS.map((preset) => {
                  const selected = backgroundUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setBackgroundUrl(preset.url)}
                      className={`relative overflow-hidden rounded-lg border text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#32BEB9] ring-2 ring-[#32BEB9]'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="relative h-20 bg-[#0B1717]">
                        <ArtworkImage
                          src={preset.url}
                          alt={preset.label}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#071414]/85 via-transparent to-transparent" />
                        {selected && (
                          <span className="absolute top-1.5 right-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#32BEB9] text-[#062928]">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                        <p className="absolute bottom-1.5 left-2 right-2 text-[11px] font-bold text-white truncate">
                          {preset.label}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="set-name" className="block text-xs font-semibold text-[#1E262B] mb-1.5">
                Room name
              </label>
              <input
                id="set-name"
                type="text"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] focus:border-[#32BEB9] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-desc" className="block text-xs font-semibold text-[#1E262B] mb-1.5">
                Description
              </label>
              <textarea
                id="set-desc"
                rows={2}
                maxLength={220}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] focus:border-[#32BEB9] focus:bg-white focus:outline-none resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold text-[#1E262B] mb-2">Visibility</span>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-[#F4F7F8] p-1">
                  <button
                    type="button"
                    onClick={() => setIsPublic(true)}
                    className={`rounded-md py-2 text-xs font-semibold cursor-pointer ${
                      isPublic ? 'bg-[#32BEB9] text-[#062928]' : 'text-[#4B5563]'
                    }`}
                  >
                    Public
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPublic(false)}
                    className={`rounded-md py-2 text-xs font-semibold cursor-pointer ${
                      !isPublic ? 'bg-[#32BEB9] text-[#062928]' : 'text-[#4B5563]'
                    }`}
                  >
                    Private
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#1E262B] mb-2">
                  Playback control
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-[#F4F7F8] p-1">
                  <button
                    type="button"
                    onClick={() => setPlaybackMode('everyone')}
                    className={`rounded-md py-2 text-xs font-semibold cursor-pointer ${
                      playbackMode === 'everyone' ? 'bg-[#32BEB9] text-[#062928]' : 'text-[#4B5563]'
                    }`}
                  >
                    Everyone
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaybackMode('host')}
                    className={`rounded-md py-2 text-xs font-semibold cursor-pointer ${
                      playbackMode === 'host' ? 'bg-[#32BEB9] text-[#062928]' : 'text-[#4B5563]'
                    }`}
                  >
                    Host Only
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-[#F7FAFA] px-4 py-3 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[#1E262B]">Lock room</p>
                  <p className="text-xs text-[#64748B]">Prevent new listeners from joining via code.</p>
                </div>
                <input
                  type="checkbox"
                  checked={isLocked}
                  onChange={(e) => setIsLocked(e.target.checked)}
                  className="h-4 w-4 accent-[#32BEB9] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-[#F7FAFA] px-4 py-3 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[#1E262B]">Mute room chat</p>
                  <p className="text-xs text-[#64748B]">Only you as host can send chat messages.</p>
                </div>
                <input
                  type="checkbox"
                  checked={chatMuted}
                  onChange={(e) => setChatMuted(e.target.checked)}
                  className="h-4 w-4 accent-[#32BEB9] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-[#F7FAFA] px-4 py-3 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[#1E262B]">Allow guest queueing</p>
                  <p className="text-xs text-[#64748B]">Let guest listeners add songs to the queue.</p>
                </div>
                <input
                  type="checkbox"
                  checked={allowGuestQueue}
                  onChange={(e) => setAllowGuestQueue(e.target.checked)}
                  className="h-4 w-4 accent-[#32BEB9] cursor-pointer"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#32BEB9] px-5 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </div>

        {/* Host Handoff & Danger Zone */}
        <div className="rounded-xl border border-white/20 bg-white/95 backdrop-blur-md p-6 space-y-6 shadow-xl">
          <div>
            <h2 className="font-display text-base font-bold text-[#1E262B]">Transfer Host Role</h2>
            <p className="mt-1 text-xs text-[#4B5563]">
              Hand host ownership to another online member immediately.
            </p>
            {otherMembers.length === 0 ? (
              <p className="mt-3 text-xs text-[#64748B]">No other members currently online.</p>
            ) : (
              <div className="mt-3 flex items-center gap-2">
                <select
                  value={selectedHostId}
                  onChange={(e) => setSelectedHostId(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 bg-[#F7FAFA] px-3 py-2 text-sm text-[#1E262B] focus:border-[#32BEB9] focus:outline-none"
                >
                  <option value="">Select online member...</option>
                  {otherMembers.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.displayName} ({m.isGuest ? 'Guest' : 'Member'})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedHostId}
                  onClick={() => void handleTransfer()}
                  className="rounded-lg border border-[#32BEB9] bg-[#E8F8F7] px-4 py-2 text-xs font-bold text-[#0E5955] hover:bg-[#32BEB9] hover:text-[#062928] disabled:opacity-40 cursor-pointer"
                >
                  Transfer
                </button>
              </div>
            )}
          </div>

          <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#C81E1E]">
                Close &amp; Delete Room
              </h2>
              <p className="text-xs text-[#64748B]">
                Permanently disconnects all listeners and clears queue and chat history.
              </p>
            </div>
            {confirmDelete ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#4B5563] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#DD3333] px-4 py-2 text-xs font-bold text-white hover:bg-[#C81E1E] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Confirm Delete</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-[#C81E1E] hover:bg-red-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Room</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
