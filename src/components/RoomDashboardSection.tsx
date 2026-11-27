import {
  AlertCircle,
  Globe,
  Headphones,
  Hash,
  Lock,
  LogIn,
  Plus,
  Radio,
  Search,
  Settings,
  User,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ROOM_BACKGROUND_PRESETS,
  STUDIO_LIBRARY,
  type RoomSummary,
} from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import { normalizeRoomCode } from '../lib/format';
import { ArtworkImage } from './ArtworkImage';

interface RoomDashboardSectionProps {
  navigate: (path: string) => void;
  title?: string;
  subtitle?: string;
  headingTag?: 'h1' | 'h2';
}

export function RoomDashboardSection({
  navigate,
  title = 'Listening Rooms Dashboard',
  subtitle = 'Explore My Room, Public Room, and Join by Code, or jump straight to Create Room, Main Room, and Room Settings.',
  headingTag = 'h2',
}: RoomDashboardSectionProps) {
  const { user, loading: authLoading } = useAuth();
  const [publicRooms, setPublicRooms] = useState<RoomSummary[]>([]);
  const [myRooms, setMyRooms] = useState<RoomSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [joinInput, setJoinInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const pubRes = await api.getPublicRooms();
      setPublicRooms(pubRes.rooms);
      if (user) {
        const mineRes = await api.getMyRooms();
        setMyRooms(mineRes.rooms);
      } else {
        setMyRooms([]);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load rooms.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      void loadRooms();
    }
  }, [authLoading, loadRooms]);

  const handleJoinCode = (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeRoomCode(joinInput);
    if (!code || code.length < 4) {
      setJoinError('Enter a valid room code (e.g., TR-2048) or invite URL.');
      return;
    }
    setJoinError('');
    navigate(`/room/${encodeURIComponent(code)}`);
  };

  const matchesSearch = (r: RoomSummary) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      r.code.toLowerCase().includes(q) ||
      r.hostName.toLowerCase().includes(q) ||
      (r.currentTrackTitle?.toLowerCase().includes(q) ?? false)
    );
  };

  const filteredMyRooms = myRooms.filter(matchesSearch);
  const filteredPublicRooms = publicRooms.filter(matchesSearch);

  const Heading = headingTag;

  const getUniqueCardMedia = (rooms: RoomSummary[]) => {
    const usedBgs = new Set<string>();
    const usedCovers = new Set<string>();

    return rooms.map((room, idx) => {
      let cardBgUrl = room.backgroundUrl || ROOM_BACKGROUND_PRESETS[idx % ROOM_BACKGROUND_PRESETS.length].url;
      if (usedBgs.has(cardBgUrl)) {
        const nextUnused = ROOM_BACKGROUND_PRESETS.find((p) => !usedBgs.has(p.url));
        cardBgUrl = nextUnused
          ? nextUnused.url
          : ROOM_BACKGROUND_PRESETS[idx % ROOM_BACKGROUND_PRESETS.length].url;
      }
      usedBgs.add(cardBgUrl);

      let cardTrackCover =
        room.currentTrackCover || STUDIO_LIBRARY[idx % STUDIO_LIBRARY.length].coverUrl;
      if (usedCovers.has(cardTrackCover) || cardTrackCover === cardBgUrl) {
        const nextUnusedTrack = STUDIO_LIBRARY.find(
          (t) => !usedCovers.has(t.coverUrl) && t.coverUrl !== cardBgUrl
        );
        const nextUnusedPreset = ROOM_BACKGROUND_PRESETS.find(
          (p) => !usedCovers.has(p.url) && p.url !== cardBgUrl
        );
        cardTrackCover = nextUnusedTrack
          ? nextUnusedTrack.coverUrl
          : nextUnusedPreset
          ? nextUnusedPreset.url
          : STUDIO_LIBRARY[(idx + 2) % STUDIO_LIBRARY.length].coverUrl;
      }
      usedCovers.add(cardTrackCover);

      return { room, cardBgUrl, cardTrackCover };
    });
  };

  const myRoomCards = getUniqueCardMedia(filteredMyRooms);
  const publicRoomCards = getUniqueCardMedia(filteredPublicRooms);

  const renderRoomCard = ({
    room,
    cardBgUrl,
    cardTrackCover,
  }: {
    room: RoomSummary;
    cardBgUrl: string;
    cardTrackCover: string;
  }) => {
    const isHost = user?.id === room.hostId;
    return (
      <div
        key={room.id}
        className="flex flex-col overflow-hidden rounded-xl border border-white/20 bg-white/95 backdrop-blur-md shadow-xl hover:border-[#32BEB9] transition-colors"
      >
        <div className="relative h-36 bg-[#0B1717] overflow-hidden">
          <ArtworkImage
            src={cardBgUrl}
            alt={room.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071414]/90 via-[#071414]/35 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs font-bold text-[#5EEAD4] tabular-nums">
                {room.code} · {room.isPublic ? 'Public Room' : 'Private Room'}
              </p>
              <h3 className="font-display text-lg font-bold text-white truncate">{room.name}</h3>
            </div>
            {room.isLocked && (
              <span className="inline-flex items-center gap-1 rounded bg-white/90 px-2 py-0.5 text-[11px] font-bold text-[#B3428B] shrink-0">
                <Lock className="w-3 h-3" />
                Locked
              </span>
            )}
          </div>
        </div>

        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <ArtworkImage
                src={cardTrackCover}
                alt={room.currentTrackTitle || room.name}
                className="w-11 h-11 rounded-lg object-cover shrink-0 border border-slate-200"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#1E262B] truncate">
                  {room.currentTrackTitle || 'Ready for tracks'}
                </p>
                <p className="text-xs text-[#4B5563] truncate">
                  {room.currentTrackArtist || room.description || 'Synchronized audio stage'}
                </p>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B]">
              <span>Host: {room.hostName}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{room.onlineCount} online</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{room.queueCount} in queue</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isHost && (
              <button
                type="button"
                onClick={() => navigate(`/room/${encodeURIComponent(room.code)}/settings`)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#4B5563] hover:border-[#32BEB9] hover:text-[#16807B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Room Settings</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(`/room/${encodeURIComponent(room.code)}`)}
              className="flex-1 inline-flex items-center justify-center rounded-lg bg-[#32BEB9] px-4 py-2 text-xs sm:text-sm font-bold text-[#062928] hover:bg-[#2DA097] transition-colors whitespace-nowrap cursor-pointer"
            >
              Enter Main Room
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Studio Background Hero Banner with Separate Section Shortcuts */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#0B1717] p-6 sm:p-8 text-white">
        <ArtworkImage
          src="/src/assets/images/hero_listening_studio_1795433897305.jpg"
          alt="TuneRoom studio listening dashboard"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071616]/95 via-[#071616]/80 to-[#071616]/45" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-wide text-[#5EEAD4] mb-1.5">
              TuneRoom Studio Hub
            </p>
            <Heading className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {title}
            </Heading>
            <p className="mt-1.5 text-sm text-slate-200">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate(user ? '/create' : '/login?redirect=/create')}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#32BEB9] px-4 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Room</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/room')}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/40 bg-white/15 backdrop-blur-xs px-4 py-2.5 text-sm font-bold text-white hover:bg-white hover:text-[#062928] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Radio className="w-4 h-4" />
              <span>Main Room</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/40 bg-white/15 backdrop-blur-xs px-4 py-2.5 text-sm font-bold text-white hover:bg-white hover:text-[#062928] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>Room Settings</span>
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/40 bg-white/95 px-4 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#32BEB9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Login or Register</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Section 1: Join by Code + Room Search */}
      <section className="rounded-xl border border-white/20 bg-white/95 backdrop-blur-md shadow-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 text-[#16807B] mb-2">
              <Hash className="w-4 h-4" />
              <h2 className="font-display text-lg font-bold text-[#1E262B]">Join by Code</h2>
            </div>
            <form onSubmit={handleJoinCode} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                type="text"
                value={joinInput}
                onChange={(e) => {
                  setJoinInput(e.target.value);
                  if (joinError) setJoinError('');
                }}
                placeholder="Enter room code or invite link (e.g. TR-2048)"
                className="flex-1 rounded-lg border border-slate-300 bg-[#F7FAFA] px-3.5 py-2.5 text-sm font-mono text-[#1E262B] placeholder:font-sans placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#32BEB9] px-5 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Join by Code
              </button>
            </form>
            {joinError && <p className="mt-1.5 text-xs text-[#C81E1E]">{joinError}</p>}
          </div>

          <div className="lg:w-72">
            <label htmlFor="dash-search" className="block text-xs font-bold text-[#4B5563] mb-2">
              Filter My Room &amp; Public Room
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="dash-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter rooms or hosts..."
                className="w-full rounded-lg border border-slate-300 bg-[#F7FAFA] pl-9 pr-3.5 py-2.5 text-sm text-[#1E262B] placeholder:text-slate-400 focus:border-[#32BEB9] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#B91C1C]">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadRooms()}
            className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-red-50 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Section 2: My Room */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#5EEAD4]" />
            <h2 className="font-display text-xl font-bold text-white">
              My Room ({filteredMyRooms.length})
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2].map((n) => (
              <div key={n} className="h-56 rounded-xl border border-slate-200 bg-white animate-pulse" />
            ))}
          </div>
        ) : !user ? (
          <div className="relative overflow-hidden rounded-xl border border-white/20 bg-[#0B1717]/80 backdrop-blur-md p-8 text-center text-white shadow-xl">
            <div className="relative z-10">
              <p className="text-base font-bold text-white">
                Login or Register to save and see your hosted or joined rooms in My Room.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="mt-4 rounded-lg bg-[#32BEB9] px-5 py-2 text-sm font-bold text-[#062928] hover:bg-[#2DA097] cursor-pointer"
              >
                Login or Register
              </button>
            </div>
          </div>
        ) : filteredMyRooms.length === 0 ? (
          <div className="relative overflow-hidden rounded-xl border border-white/20 bg-[#0B1717]/80 backdrop-blur-md p-8 text-center text-white shadow-xl">
            <div className="relative z-10">
              <Headphones className="w-7 h-7 text-[#5EEAD4] mx-auto mb-2.5" />
              <p className="text-base font-bold text-white">
                {searchQuery ? 'No matching rooms in My Room' : 'You have not created or joined a room yet'}
              </p>
              <p className="mt-1 text-sm text-slate-200">
                Create your own room with a custom background image or join a Public Room below.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (searchQuery) setSearchQuery('');
                  else navigate('/create');
                }}
                className="mt-4 rounded-lg bg-[#32BEB9] px-5 py-2 text-sm font-bold text-[#062928] hover:bg-[#2DA097] cursor-pointer"
              >
                {searchQuery ? 'Clear Filter' : 'Create Room'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {myRoomCards.map(renderRoomCard)}
          </div>
        )}
      </section>

      {/* Section 3: Public Room */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5 text-[#F9A8D4]" />
          <h2 className="font-display text-xl font-bold text-white">
            Public Room ({filteredPublicRooms.length})
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 rounded-xl border border-white/20 bg-white/80 animate-pulse" />
            ))}
          </div>
        ) : filteredPublicRooms.length === 0 ? (
          <div className="rounded-xl border border-white/20 bg-white/95 backdrop-blur-md p-8 text-center">
            <p className="text-sm font-bold text-[#1E262B]">No public rooms match your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {publicRoomCards.map(renderRoomCard)}
          </div>
        )}
      </section>
    </div>
  );
}
