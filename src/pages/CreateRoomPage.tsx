import { AlertCircle, ArrowLeft, Check, ImageIcon } from 'lucide-react';
import React, { useState } from 'react';
import {
  DEFAULT_ROOM_BACKGROUND,
  ROOM_BACKGROUND_PRESETS,
  STUDIO_LIBRARY,
  type PlaybackControlMode,
} from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import { formatDuration } from '../lib/format';
import { ArtworkImage } from '../components/ArtworkImage';

interface CreateRoomPageProps {
  navigate: (path: string) => void;
}

export function CreateRoomPage({ navigate }: CreateRoomPageProps) {
  const { user, loading } = useAuth();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [backgroundUrl, setBackgroundUrl] = useState<string>(DEFAULT_ROOM_BACKGROUND);
  const [isPublic, setIsPublic] = useState(true);
  const [playbackMode, setPlaybackMode] = useState<PlaybackControlMode>('everyone');
  const [allowGuestQueue, setAllowGuestQueue] = useState(true);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(['midnight-vinyl', 'velvet-session']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && !user) {
    return (
      <div className="relative min-h-[calc(100vh-4rem)] bg-[#071414] px-4 py-16 overflow-x-hidden">
        <div className="pointer-events-none fixed inset-0 top-16 z-0" aria-hidden="true">
          <ArtworkImage
            src={DEFAULT_ROOM_BACKGROUND}
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#071414]/72" />
        </div>
        <div className="relative z-10 mx-auto max-w-xl rounded-xl border border-white/20 bg-white/95 backdrop-blur-md p-8 text-center shadow-xl">
          <h1 className="font-display text-xl font-bold text-[#1E262B]">Sign in to create a room</h1>
          <p className="mt-2 text-sm text-[#4B5563]">
            Create an account or start a quick guest session to host a listening room.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login?redirect=/create')}
            className="mt-6 rounded-lg bg-[#32BEB9] px-5 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] cursor-pointer"
          >
            Login or Register
          </button>
        </div>
      </div>
    );
  }

  const toggleSlug = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2 || name.trim().length > 60) {
      setError('Room name must be between 2 and 60 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createRoom({
        name: name.trim(),
        description: description.trim(),
        backgroundUrl,
        isPublic,
        playbackMode,
        allowGuestQueue,
        starterSlugs: selectedSlugs,
      });
      navigate(`/room/${encodeURIComponent(res.room.code)}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create room.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-[#071414] overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 top-16 z-0" aria-hidden="true">
        <ArtworkImage
          src={backgroundUrl}
          alt=""
          className="h-full w-full object-cover transition-all duration-500"
        />
        <div className="absolute inset-0 bg-[#071414]/72" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5EEAD4] hover:text-white transition-colors mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>

        {/* Live Visual Preview of Selected Room Background */}
        <div className="relative mb-6 overflow-hidden rounded-2xl border border-white/20 bg-[#0B1717] p-6 sm:p-8 text-white shadow-xl">
          <ArtworkImage
            src={backgroundUrl}
            alt="Selected room background preview"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071414]/90 via-[#071414]/70 to-[#071414]/40" />
          <div className="relative z-10">
            <p className="text-xs font-bold text-[#5EEAD4]">Room Stage Preview</p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
              {name.trim() || 'Create Listening Room'}
            </h1>
            <p className="mt-1 text-sm text-slate-200 max-w-xl">
              {description.trim() ||
                'Choose a room background style below, set visibility, and queue starter tracks.'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-white/20 bg-white/95 backdrop-blur-md p-6 sm:p-8 shadow-xl">
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#B91C1C]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Room Background Selector */}
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <ImageIcon className="w-4 h-4 text-[#16807B]" />
                <span className="text-xs font-bold text-[#1E262B]">
                  Choose Room Background Image
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {ROOM_BACKGROUND_PRESETS.map((preset) => {
                  const selected = backgroundUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setBackgroundUrl(preset.url)}
                      className={`group relative overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#32BEB9] ring-2 ring-[#32BEB9]'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="relative h-24 bg-[#0B1717]">
                        <ArtworkImage
                          src={preset.url}
                          alt={preset.label}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#071414]/85 via-transparent to-transparent" />
                        {selected && (
                          <span className="absolute top-2 right-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#32BEB9] text-[#062928]">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <div className="absolute bottom-2 left-2.5 right-2.5">
                          <p className="text-xs font-bold text-white truncate">{preset.label}</p>
                          <p className="text-[11px] text-[#5EEAD4] truncate">{preset.styleTag}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="room-name" className="block text-xs font-semibold text-[#1E262B] mb-1.5">
                Room name
              </label>
              <input
                id="room-name"
                type="text"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Friday Vinyl Session"
                className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="room-desc" className="block text-xs font-semibold text-[#1E262B] mb-1.5">
                Description (optional)
              </label>
              <textarea
                id="room-desc"
                rows={2}
                maxLength={220}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Chill beats and collaborative queue for tonight."
                className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold text-[#1E262B] mb-2">
                  Room visibility
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-[#F4F7F8] p-1">
                  <button
                    type="button"
                    onClick={() => setIsPublic(true)}
                    className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      isPublic ? 'bg-[#32BEB9] text-[#062928]' : 'text-[#4B5563] hover:text-[#1E262B]'
                    }`}
                  >
                    Public
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPublic(false)}
                    className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      !isPublic ? 'bg-[#32BEB9] text-[#062928]' : 'text-[#4B5563] hover:text-[#1E262B]'
                    }`}
                  >
                    Private (Code only)
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#1E262B] mb-2">
                  Playback controls
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-[#F4F7F8] p-1">
                  <button
                    type="button"
                    onClick={() => setPlaybackMode('everyone')}
                    className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      playbackMode === 'everyone'
                        ? 'bg-[#32BEB9] text-[#062928]'
                        : 'text-[#4B5563] hover:text-[#1E262B]'
                    }`}
                  >
                    Everyone
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaybackMode('host')}
                    className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      playbackMode === 'host'
                        ? 'bg-[#32BEB9] text-[#062928]'
                        : 'text-[#4B5563] hover:text-[#1E262B]'
                    }`}
                  >
                    Host Only
                  </button>
                </div>
              </div>
            </div>

            <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-[#F7FAFA] px-4 py-3 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-[#1E262B]">Allow guests to add tracks</p>
                <p className="text-xs text-[#64748B]">
                  When disabled, only registered members and the host can queue songs.
                </p>
              </div>
              <input
                type="checkbox"
                checked={allowGuestQueue}
                onChange={(e) => setAllowGuestQueue(e.target.checked)}
                className="h-4 w-4 accent-[#32BEB9] rounded cursor-pointer"
              />
            </label>

            {/* Starter Tracks */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#1E262B]">
                  Starter tracks from Studio Library ({selectedSlugs.length} selected)
                </span>
                {selectedSlugs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedSlugs([])}
                    className="text-xs font-semibold text-[#16807B] hover:text-[#B3428B] cursor-pointer"
                  >
                    Start with empty queue
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {STUDIO_LIBRARY.map((track) => {
                  const selected = selectedSlugs.includes(track.slug);
                  return (
                    <button
                      key={track.slug}
                      type="button"
                      onClick={() => toggleSlug(track.slug)}
                      className={`flex items-center gap-3 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#32BEB9] bg-[#E8F8F7]'
                          : 'border-slate-200 bg-[#F7FAFA] hover:border-slate-300'
                      }`}
                    >
                      <ArtworkImage
                        src={track.coverUrl}
                        alt={track.title}
                        className="w-10 h-10 rounded object-cover shrink-0 border border-slate-200"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#1E262B] truncate">{track.title}</p>
                        <p className="text-xs text-[#64748B] truncate">
                          {track.artist} ·{' '}
                          <span className="font-mono tabular-nums">
                            {formatDuration(track.durationSec)}
                          </span>
                        </p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                          selected
                            ? 'bg-[#32BEB9] border-[#32BEB9] text-[#062928]'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#4B5563] hover:text-[#1E262B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#32BEB9] px-5 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submitting ? 'Creating Room...' : 'Create & Enter Room'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
