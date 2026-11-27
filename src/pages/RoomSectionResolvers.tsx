import { Plus, Settings, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { RoomSummary } from '../shared/types';
import { ArtworkImage } from '../components/ArtworkImage';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { RoomPage } from './RoomPage';
import { RoomSettingsPage } from './RoomSettingsPage';

interface ResolverProps {
  navigate: (path: string) => void;
}

export function MainRoomHubPage({ navigate }: ResolverProps) {
  const { user, loading: authLoading } = useAuth();
  const [resolvedCode, setResolvedCode] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    let active = true;

    const resolveRoom = async () => {
      try {
        if (user) {
          const mine = await api.getMyRooms();
          if (active && mine.rooms.length > 0) {
            setResolvedCode(mine.rooms[0].code);
            return;
          }
        }
        const pub = await api.getPublicRooms();
        if (active && pub.rooms.length > 0) {
          setResolvedCode(pub.rooms[0].code);
          return;
        }
      } catch {
        // Fallback below
      }
      if (active) setResolvedCode('TR-2048');
    };

    void resolveRoom();
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  if (authLoading || !resolvedCode) {
    return (
      <div className="relative min-h-[calc(100vh-4rem)] bg-[#071414] overflow-x-hidden">
        <div className="pointer-events-none fixed inset-0 top-16 z-0" aria-hidden="true">
          <ArtworkImage
            src="/src/assets/images/coastal_acoustic_session_1795437543830.jpg"
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#071414]/72" />
        </div>
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="h-28 rounded-2xl border border-white/20 bg-white/80 animate-pulse mb-6" />
          <div className="h-96 rounded-2xl border border-white/20 bg-white/80 animate-pulse" />
        </div>
      </div>
    );
  }

  return <RoomPage code={resolvedCode} navigate={navigate} />;
}

export function RoomSettingsHubPage({ navigate }: ResolverProps) {
  const { user, loading: authLoading } = useAuth();
  const [hostedRooms, setHostedRooms] = useState<RoomSummary[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    api
      .getMyRooms()
      .then((res) => {
        if (!active) return;
        const owned = res.rooms.filter((r) => r.hostId === user.id);
        setHostedRooms(owned);
        if (owned.length > 0) {
          setSelectedCode((prev) =>
            owned.some((r) => r.code === prev) ? prev : owned[0].code
          );
        }
      })
      .catch(() => {
        if (active) setHostedRooms([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, user]);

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
          <Settings className="w-9 h-9 text-[#16807B] mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold text-[#1E262B]">
            Room Settings (Host Only)
          </h1>
          <p className="mt-2 text-sm text-[#4B5563]">
            Sign in with your account to view and configure settings for rooms you host.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login?redirect=/settings')}
            className="mt-6 rounded-lg bg-[#32BEB9] px-5 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] cursor-pointer"
          >
            Login or Register
          </button>
        </div>
      </div>
    );
  }

  if (authLoading || loading) {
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

  if (hostedRooms.length === 0) {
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
          <ShieldAlert className="w-9 h-9 text-[#B3428B] mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold text-[#1E262B]">
            No Hosted Rooms Yet
          </h1>
          <p className="mt-2 text-sm text-[#4B5563]">
            Room Settings are restricted to the host of a room. Create a room to manage its
            background, playback mode, chat mute, and lock controls.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/create')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#32BEB9] px-5 py-2.5 text-sm font-bold text-[#062928] hover:bg-[#2DA097] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Room</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-[#1E262B] hover:border-[#32BEB9] cursor-pointer"
            >
              Open Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative bg-[#071414]">
      {hostedRooms.length > 1 && (
        <div className="relative z-20 mx-auto max-w-3xl px-4 sm:px-6 pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/20 bg-white/95 backdrop-blur-md px-4 py-3 shadow-lg">
            <span className="text-xs font-bold text-[#16807B]">
              Select Hosted Room ({hostedRooms.length})
            </span>
            <select
              aria-label="Select hosted room"
              value={selectedCode}
              onChange={(e) => setSelectedCode(e.target.value)}
              className="rounded-lg border border-slate-300 bg-[#F7FAFA] px-3 py-1.5 text-sm font-semibold text-[#1E262B] focus:border-[#32BEB9] focus:outline-none"
            >
              {hostedRooms.map((r) => (
                <option key={r.id} value={r.code}>
                  {r.name} ({r.code})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      <RoomSettingsPage key={selectedCode} code={selectedCode} navigate={navigate} />
    </div>
  );
}
