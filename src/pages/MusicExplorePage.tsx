import {
  BookmarkCheck,
  Check,
  Disc3,
  Heart,
  Languages,
  ListMusic,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat,
  Repeat1,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MUSIC_LANGUAGES,
  POPULAR_MUSIC_SEARCHES,
  type MusicLanguage,
  type MusicTrack,
  type RepeatMode,
  type RoomSummary,
} from '../shared/types';
import { ArtworkImage } from '../components/ArtworkImage';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import { formatDuration } from '../lib/format';

interface MusicExplorePageProps {
  navigate: (path: string) => void;
}

const LOCAL_SAVED_KEY = 'tuneroom_saved_tracks_v1';

function readLocalSaved(): MusicTrack[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as MusicTrack[]) : [];
  } catch {
    return [];
  }
}

function writeLocalSaved(tracks: MusicTrack[]): void {
  try {
    window.localStorage.setItem(LOCAL_SAVED_KEY, JSON.stringify(tracks));
  } catch {
    // ignore storage quota errors
  }
}

export function MusicExplorePage({ navigate }: MusicExplorePageProps) {
  const { user, loading: authLoading } = useAuth();

  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [language, setLanguage] = useState<MusicLanguage>('All');
  const [activeTab, setActiveTab] = useState<'discover' | 'saved'>('discover');

  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [savedTracks, setSavedTracks] = useState<MusicTrack[]>([]);
  const [searching, setSearching] = useState(true);
  const [searchError, setSearchError] = useState('');

  // Room quick-queue state
  const [availableRooms, setAvailableRooms] = useState<RoomSummary[]>([]);
  const [targetRoomCode, setTargetRoomCode] = useState('');
  const [queuedTrackId, setQueuedTrackId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  // Local Spotify-style audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrack, setCurrentTrack] = useState<MusicTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('one');
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [durationSec, setDurationSec] = useState(30);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);

  const runSearch = useCallback(async (searchText: string, lang: MusicLanguage) => {
    setSearching(true);
    setSearchError('');
    try {
      const res = await api.searchMusic(searchText, lang);
      setTracks(res.tracks);
      setSubmittedQuery(searchText.trim());
    } catch (err) {
      setSearchError(err instanceof ApiError ? err.message : 'Unable to search music right now.');
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    void runSearch('', 'All');
  }, [runSearch]);

  // Load saved tracks (from SQLite when signed in, localStorage when browsing)
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setSavedTracks(readLocalSaved());
      return;
    }
    api
      .getSavedTracks()
      .then((res) => {
        setSavedTracks(res.tracks);
      })
      .catch(() => {
        setSavedTracks(readLocalSaved());
      });
  }, [user, authLoading]);

  // Load user/public rooms for one-click Queue to Room
  useEffect(() => {
    if (authLoading) return;
    const loadRooms = async () => {
      try {
        const pub = await api.getPublicRooms();
        const mine = user ? await api.getMyRooms() : { rooms: [] };
        const mergedMap = new Map<string, RoomSummary>();
        for (const r of [...mine.rooms, ...pub.rooms]) {
          if (!mergedMap.has(r.code)) mergedMap.set(r.code, r);
        }
        const merged = Array.from(mergedMap.values());
        setAvailableRooms(merged);
        if (merged.length > 0 && !targetRoomCode) {
          setTargetRoomCode(merged[0].code);
        }
      } catch {
        // ignore
      }
    };
    void loadRooms();
  }, [user, authLoading, targetRoomCode]);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(''), 3200);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const savedIds = useMemo(() => new Set(savedTracks.map((t) => t.id)), [savedTracks]);

  const displayedTracks = useMemo(() => {
    if (activeTab === 'saved') {
      if (language === 'All') return savedTracks;
      return savedTracks.filter((t) => t.language === language);
    }
    return tracks;
  }, [activeTab, tracks, savedTracks, language]);

  // Audio element synchronization
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.loop = repeatMode === 'one';
  }, [repeatMode]);

  const playTrack = useCallback(
    (track: MusicTrack, forceRepeatOne = false) => {
      const audio = audioRef.current;
      if (forceRepeatOne) {
        setRepeatMode('one');
      }
      if (currentTrack?.id === track.id && audio) {
        if (isPlaying) {
          audio.pause();
          setIsPlaying(false);
        } else {
          audio
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setFeedback('Click Play to start audio playback.'));
        }
        return;
      }

      setCurrentTrack(track);
      setCurrentTimeSec(0);
      setDurationSec(track.durationSec || 30);

      if (audio) {
        audio.src = track.audioUrl;
        audio.loop = forceRepeatOne || repeatMode === 'one';
        audio.load();
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {
            setIsPlaying(false);
            setFeedback('Tap Play on the player bar to start audio.');
          });
      }
    },
    [currentTrack, isPlaying, repeatMode]
  );

  const handlePrevNext = useCallback(
    (direction: -1 | 1) => {
      const list = displayedTracks.length > 0 ? displayedTracks : tracks;
      if (list.length === 0) return;
      if (!currentTrack) {
        playTrack(list[0]);
        return;
      }
      const idx = list.findIndex((t) => t.id === currentTrack.id);
      const nextIdx =
        idx === -1 ? 0 : (idx + direction + list.length) % list.length;
      playTrack(list[nextIdx]);
    },
    [displayedTracks, tracks, currentTrack, playTrack]
  );

  const handleTrackEnded = () => {
    const audio = audioRef.current;
    if (repeatMode === 'one' && audio) {
      audio.currentTime = 0;
      void audio.play().catch(() => setIsPlaying(false));
      return;
    }
    if (repeatMode === 'all') {
      handlePrevNext(1);
      return;
    }
    const list = displayedTracks.length > 0 ? displayedTracks : tracks;
    const idx = currentTrack ? list.findIndex((t) => t.id === currentTrack.id) : -1;
    if (idx !== -1 && idx < list.length - 1) {
      playTrack(list[idx + 1]);
    } else {
      setIsPlaying(false);
    }
  };

  const toggleSaveTrack = async (track: MusicTrack) => {
    const alreadySaved = savedIds.has(track.id);
    if (!user) {
      const next = alreadySaved
        ? savedTracks.filter((t) => t.id !== track.id)
        : [track, ...savedTracks];
      setSavedTracks(next);
      writeLocalSaved(next);
      setFeedback(
        alreadySaved
          ? `Removed "${track.title}" from Saved Songs.`
          : `Saved "${track.title}" for repeat listening.`
      );
      return;
    }

    try {
      if (alreadySaved) {
        await api.removeSavedTrack(track.id);
        setSavedTracks((prev) => prev.filter((t) => t.id !== track.id));
        setFeedback(`Removed "${track.title}" from Saved Songs.`);
      } else {
        await api.saveTrack(track);
        setSavedTracks((prev) => [track, ...prev.filter((t) => t.id !== track.id)]);
        setFeedback(`Saved "${track.title}" to your library.`);
      }
    } catch (err) {
      setFeedback(err instanceof ApiError ? err.message : 'Unable to update saved songs.');
    }
  };

  const handleQueueToRoom = async (track: MusicTrack) => {
    if (!user) {
      navigate(`/login?redirect=/music`);
      return;
    }
    if (!targetRoomCode) {
      navigate('/create');
      return;
    }
    try {
      await api.addTrack(targetRoomCode, {
        title: track.title.slice(0, 140),
        artist: track.artist.slice(0, 140),
        durationSec: track.durationSec || 30,
        audioUrl: track.audioUrl,
        coverUrl: track.coverUrl,
      });
      setQueuedTrackId(track.id);
      setFeedback(`Added "${track.title}" to room ${targetRoomCode}.`);
      window.setTimeout(() => setQueuedTrackId(null), 1800);
    } catch (err) {
      setFeedback(err instanceof ApiError ? err.message : 'Unable to queue track to room.');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveTab('discover');
    void runSearch(query, language);
  };

  const handleQuickSearch = (term: string) => {
    setQuery(term);
    setActiveTab('discover');
    void runSearch(term, 'All');
    setLanguage('All');
  };

  const handleLanguageSelect = (lang: MusicLanguage) => {
    setLanguage(lang);
    if (activeTab === 'discover') {
      void runSearch(query, lang);
    }
  };

  const cycleRepeatMode = () => {
    setRepeatMode((prev) => (prev === 'one' ? 'all' : prev === 'all' ? 'off' : 'one'));
  };

  const backdropUrl =
    currentTrack?.coverUrl || '/src/assets/images/golden_pulse_beat_1795437544483.jpg';

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-[#071414] overflow-x-hidden pb-32">
      {/* Full-page Music Backdrop */}
      <div className="pointer-events-none fixed inset-0 top-16 z-0" aria-hidden="true">
        <ArtworkImage
          src={backdropUrl}
          alt=""
          className="h-full w-full object-cover transition-all duration-700"
        />
        <div className="absolute inset-0 bg-[#071414]/78 backdrop-blur-xs" />
      </div>

      <audio
        ref={audioRef}
        preload="auto"
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTimeSec(audioRef.current.currentTime);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
            setDurationSec(audioRef.current.duration);
          }
        }}
        onEnded={handleTrackEnded}
        onError={() => {
          setIsPlaying(false);
          setFeedback('Audio preview unavailable for this track — try another song.');
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Hero Search & Language Filter Card */}
        <section className="rounded-2xl border border-white/20 bg-white/95 backdrop-blur-md p-6 sm:p-8 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-[#16807B] mb-1">
                <Disc3 className="w-4 h-4" />
                <span>Multi-Language Music Search &amp; Repeat Player</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1E262B]">
                Search Songs, Movies &amp; All Languages
              </h1>
              <p className="mt-1 text-sm text-[#4B5563]">
                Search any movie soundtrack like <strong className="text-[#B3428B]">Hi Nanna</strong>,
                filter across Telugu, Hindi, Tamil, Malayalam, Kannada &amp; English, save favorites,
                and listen on Repeat Mode.
              </p>
            </div>

            {/* Mode & Room Quick Selector */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="inline-flex rounded-lg border border-slate-200 bg-[#F4F7F8] p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('discover')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'discover'
                      ? 'bg-[#32BEB9] text-[#062928]'
                      : 'text-[#4B5563] hover:text-[#1E262B]'
                  }`}
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search &amp; Browse</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('saved')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'saved'
                      ? 'bg-[#32BEB9] text-[#062928]'
                      : 'text-[#4B5563] hover:text-[#1E262B]'
                  }`}
                >
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  <span>Saved Songs ({savedTracks.length})</span>
                </button>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search song, movie (e.g. Hi Nanna / హాయ్ నాన్న), or artist..."
                aria-label="Search music by song, movie, or artist"
                className="w-full rounded-xl border border-slate-300 bg-[#F7FAFA] pl-10 pr-10 py-3 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveTab('discover');
                    void runSearch('', language);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1E262B] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={searching}
              className="rounded-xl bg-[#32BEB9] px-6 py-3 text-sm font-bold text-[#062928] hover:bg-[#2DA097] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {searching ? 'Searching...' : 'Search Music'}
            </button>
          </form>

          {/* Popular Movies & Artists Quick Searches */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#64748B] mr-1">Try searching:</span>
            {POPULAR_MUSIC_SEARCHES.map((term) => {
              const active = submittedQuery.toLowerCase() === term.toLowerCase() && activeTab === 'discover';
              return (
                <button
                  key={term}
                  type="button"
                  onClick={() => handleQuickSearch(term)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-[#32BEB9] bg-[#E8F8F7] text-[#0E5955]'
                      : 'border-slate-200 bg-[#F7FAFA] text-[#4B5563] hover:border-[#32BEB9] hover:text-[#16807B]'
                  }`}
                >
                  {term}
                </button>
              );
            })}
          </div>

          {/* Language Filters */}
          <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#16807B] mr-1.5">
                <Languages className="w-3.5 h-3.5" />
                <span>Language:</span>
              </span>
              {MUSIC_LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => handleLanguageSelect(lang)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    language === lang
                      ? 'bg-[#062928] text-[#5EEAD4]'
                      : 'bg-[#F4F7F8] text-[#4B5563] hover:bg-[#E8F8F7] hover:text-[#0E5955]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            {availableRooms.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#64748B] whitespace-nowrap">
                  Queue target room:
                </span>
                <select
                  aria-label="Select room to queue songs into"
                  value={targetRoomCode}
                  onChange={(e) => setTargetRoomCode(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-[#F7FAFA] px-2.5 py-1.5 text-xs font-semibold text-[#1E262B] focus:border-[#32BEB9] focus:outline-none"
                >
                  {availableRooms.map((r) => (
                    <option key={r.id} value={r.code}>
                      {r.name} ({r.code})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </section>

        {/* Feedback Toast Banner */}
        {feedback && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-[#32BEB9] bg-white/95 backdrop-blur-md px-4 py-3 text-sm font-medium text-[#0E5955] shadow-lg"
          >
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback('')}
              className="text-slate-400 hover:text-[#1E262B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Search Results / Saved Songs List */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ListMusic className="w-5 h-5 text-[#5EEAD4]" />
              <h2 className="font-display text-xl font-bold text-white">
                {activeTab === 'saved'
                  ? `Saved Songs (${displayedTracks.length})`
                  : submittedQuery
                  ? `Results for "${submittedQuery}" (${displayedTracks.length})`
                  : `${language === 'All' ? 'All Languages' : language} Music (${displayedTracks.length})`}
              </h2>
            </div>

            <button
              type="button"
              onClick={cycleRepeatMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                repeatMode !== 'off'
                  ? 'border-[#32BEB9] bg-[#32BEB9] text-[#062928]'
                  : 'border-white/30 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-3.5 h-3.5" />
              ) : (
                <Repeat className="w-3.5 h-3.5" />
              )}
              <span>
                {repeatMode === 'one'
                  ? 'Repeat Mode: One Song'
                  : repeatMode === 'all'
                  ? 'Repeat Mode: All Songs'
                  : 'Repeat Mode: Off'}
              </span>
            </button>
          </div>

          {searchError && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-[#B91C1C]">
              {searchError}
            </div>
          )}

          {searching && activeTab === 'discover' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-32 rounded-xl border border-white/20 bg-white/80 animate-pulse"
                />
              ))}
            </div>
          ) : displayedTracks.length === 0 ? (
            <div className="rounded-2xl border border-white/20 bg-white/95 backdrop-blur-md p-10 text-center shadow-xl">
              <Disc3 className="w-9 h-9 text-[#16807B] mx-auto mb-3" />
              <h3 className="font-display text-lg font-bold text-[#1E262B]">
                {activeTab === 'saved' ? 'No saved songs yet' : 'No matching songs found'}
              </h3>
              <p className="mt-1 text-sm text-[#4B5563]">
                {activeTab === 'saved'
                  ? 'Search for songs like Hi Nanna, Arijit Singh, or Lo-Fi and click Save to build your repeat playlist.'
                  : 'Try searching a movie name like "Hi Nanna", an artist, or pick another language above.'}
              </p>
              {activeTab === 'saved' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('discover')}
                  className="mt-4 rounded-lg bg-[#32BEB9] px-5 py-2 text-sm font-bold text-[#062928] hover:bg-[#2DA097] cursor-pointer"
                >
                  Browse All Music
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedTracks.map((track) => {
                const isActive = currentTrack?.id === track.id;
                const isSaved = savedIds.has(track.id);
                const justQueued = queuedTrackId === track.id;

                return (
                  <div
                    key={track.id}
                    className={`flex flex-col justify-between gap-4 rounded-xl border p-4 backdrop-blur-md shadow-xl transition-all ${
                      isActive
                        ? 'border-[#32BEB9] bg-white ring-2 ring-[#32BEB9]/60'
                        : 'border-white/20 bg-white/95 hover:border-[#32BEB9]'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => playTrack(track)}
                        className="group relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-[#0B1717] cursor-pointer"
                        aria-label={isActive && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                      >
                        <ArtworkImage
                          src={track.coverUrl}
                          alt={track.title}
                          className="w-full h-full object-cover"
                        />
                        <div
                          className={`absolute inset-0 flex items-center justify-center bg-black/45 transition-opacity ${
                            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          {isActive && isPlaying ? (
                            <Pause className="w-6 h-6 text-white fill-current" />
                          ) : (
                            <Play className="w-6 h-6 text-white fill-current ml-0.5" />
                          )}
                        </div>
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#16807B] truncate">
                            {track.language} · {track.genre}
                          </span>
                          <span className="font-mono text-[11px] text-[#64748B] tabular-nums shrink-0">
                            {formatDuration(track.durationSec)}
                          </span>
                        </div>
                        <h3 className="mt-0.5 font-display text-base font-bold text-[#1E262B] truncate">
                          {track.title}
                        </h3>
                        <p className="text-xs font-medium text-[#4B5563] truncate">
                          {track.artist}
                        </p>
                        <p className="text-[11px] text-[#64748B] truncate mt-0.5">
                          {track.album}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => playTrack(track)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          isActive && isPlaying
                            ? 'bg-[#062928] text-[#5EEAD4]'
                            : 'bg-[#32BEB9] text-[#062928] hover:bg-[#2DA097]'
                        }`}
                      >
                        {isActive && isPlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5 fill-current" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Play</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => playTrack(track, true)}
                        title="Play this song on Repeat"
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive && repeatMode === 'one'
                            ? 'border-[#32BEB9] bg-[#E8F8F7] text-[#0E5955]'
                            : 'border-slate-200 bg-white text-[#4B5563] hover:border-[#32BEB9] hover:text-[#16807B]'
                        }`}
                      >
                        <Repeat1 className="w-3.5 h-3.5" />
                        <span>Repeat</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void toggleSaveTrack(track)}
                        aria-label={isSaved ? `Unsave ${track.title}` : `Save ${track.title}`}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isSaved
                            ? 'border-[#CB61A5] bg-[#FDF2F8] text-[#B3428B]'
                            : 'border-slate-200 bg-white text-[#4B5563] hover:border-[#CB61A5] hover:text-[#B3428B]'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                        <span>{isSaved ? 'Saved' : 'Save'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleQueueToRoom(track)}
                        title={
                          targetRoomCode
                            ? `Queue to room ${targetRoomCode}`
                            : 'Create a room to queue'
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-[#1E262B] hover:border-[#32BEB9] hover:text-[#16807B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {justQueued ? (
                          <Check className="w-3.5 h-3.5 text-[#16807B]" />
                        ) : targetRoomCode ? (
                          <Plus className="w-3.5 h-3.5" />
                        ) : (
                          <Radio className="w-3.5 h-3.5" />
                        )}
                        <span>{justQueued ? 'Queued' : 'Room'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Persistent Docked Spotify-Style Audio Player Bar with Repeat Mode */}
      {currentTrack && (
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-white/15 bg-[#071616]/95 backdrop-blur-md text-white shadow-2xl">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row items-center gap-4">
            {/* Track Info */}
            <div className="flex items-center gap-3 w-full md:w-72 min-w-0 shrink-0">
              <ArtworkImage
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                className="w-12 h-12 rounded-lg object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white truncate">{currentTrack.title}</p>
                <p className="text-xs text-[#5EEAD4] truncate">
                  {currentTrack.artist} · {currentTrack.language}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void toggleSaveTrack(currentTrack)}
                aria-label={savedIds.has(currentTrack.id) ? 'Remove from saved' : 'Save song'}
                className={`p-2 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                  savedIds.has(currentTrack.id)
                    ? 'border-[#CB61A5] bg-[#B3428B]/20 text-[#F9A8D4]'
                    : 'border-white/20 text-slate-300 hover:text-white'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${savedIds.has(currentTrack.id) ? 'fill-current' : ''}`}
                />
              </button>
            </div>

            {/* Playback & Scrubber */}
            <div className="flex-1 w-full flex flex-col items-center gap-1.5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handlePrevNext(-1)}
                  aria-label="Previous song"
                  className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => playTrack(currentTrack)}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#32BEB9] text-[#062928] hover:bg-[#2DA097] transition-colors cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handlePrevNext(1)}
                  aria-label="Next song"
                  className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={cycleRepeatMode}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    repeatMode !== 'off'
                      ? 'border-[#32BEB9] bg-[#32BEB9]/20 text-[#5EEAD4]'
                      : 'border-white/20 text-slate-300 hover:text-white'
                  }`}
                >
                  {repeatMode === 'one' ? (
                    <Repeat1 className="w-3.5 h-3.5" />
                  ) : (
                    <Repeat className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {repeatMode === 'one'
                      ? 'Repeat: One'
                      : repeatMode === 'all'
                      ? 'Repeat: All'
                      : 'Repeat: Off'}
                  </span>
                </button>
              </div>

              <div className="w-full max-w-xl flex items-center gap-2.5 text-[11px] font-mono text-slate-300 tabular-nums">
                <span className="w-9 text-right">{formatDuration(currentTimeSec)}</span>
                <input
                  type="range"
                  aria-label="Seek song position"
                  min={0}
                  max={durationSec || 30}
                  step={0.5}
                  value={Math.min(durationSec || 30, currentTimeSec)}
                  onChange={(e) => {
                    const nextPos = Number(e.target.value);
                    setCurrentTimeSec(nextPos);
                    if (audioRef.current) audioRef.current.currentTime = nextPos;
                  }}
                  className="flex-1 accent-[#32BEB9] cursor-pointer"
                />
                <span className="w-9">{formatDuration(durationSec)}</span>
              </div>
            </div>

            {/* Volume */}
            <div className="hidden md:flex items-center gap-2 w-36 justify-end shrink-0">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute' : 'Mute'}
                className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                aria-label="Music volume"
                min={0}
                max={1}
                step={0.02}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                className="w-24 accent-[#32BEB9] cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
