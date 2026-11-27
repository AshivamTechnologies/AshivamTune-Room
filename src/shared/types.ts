export type PlaybackControlMode = 'everyone' | 'host';

export interface UserPublic {
  id: string;
  username: string;
  email: string;
  displayName: string;
  avatarColor: string;
  bio: string;
  isGuest: boolean;
  createdAt: number;
}

export interface StudioTrackTemplate {
  slug: string;
  title: string;
  artist: string;
  durationSec: number;
  audioUrl: string;
  coverUrl: string;
  genre: string;
}

export const STUDIO_LIBRARY: StudioTrackTemplate[] = [
  {
    slug: 'midnight-vinyl',
    title: 'Midnight Vinyl (Lo-Fi Rhodes)',
    artist: 'Kora & The Tape',
    durationSec: 96,
    audioUrl: '/api/audio/sample/midnight-vinyl',
    coverUrl: '/src/assets/images/cover_midnight_vinyl_1795433895251.jpg',
    genre: 'Lo-Fi Chill',
  },
  {
    slug: 'analog-horizon',
    title: 'Analog Horizon (Ambient Pad)',
    artist: 'Fjord Signal',
    durationSec: 108,
    audioUrl: '/api/audio/sample/analog-horizon',
    coverUrl: '/src/assets/images/cover_analog_horizon_1795433895832.jpg',
    genre: 'Ambient',
  },
  {
    slug: 'velvet-session',
    title: 'Velvet Archway (Warm Jazz)',
    artist: 'Trio Solis',
    durationSec: 90,
    audioUrl: '/api/audio/sample/velvet-session',
    coverUrl: '/src/assets/images/cover_velvet_session_1795433896454.jpg',
    genre: 'Modern Jazz',
  },
  {
    slug: 'neon-drift',
    title: 'Prism Drift (Melodic Synth)',
    artist: 'Glass Atelier',
    durationSec: 102,
    audioUrl: '/api/audio/sample/neon-drift',
    coverUrl: '/src/assets/images/cover_neon_drift_1795433895444.jpg',
    genre: 'Electronic',
  },
  {
    slug: 'golden-pulse',
    title: 'Golden Pulse (Deep Groove)',
    artist: 'Studio Nine',
    durationSec: 84,
    audioUrl: '/api/audio/sample/golden-pulse',
    coverUrl: '/src/assets/images/golden_pulse_beat_1795437544483.jpg',
    genre: 'Deep House',
  },
  {
    slug: 'coastal-echo',
    title: 'Coastal Echo (Acoustic Pluck)',
    artist: 'Maren Vance',
    durationSec: 92,
    audioUrl: '/api/audio/sample/coastal-echo',
    coverUrl: '/src/assets/images/coastal_acoustic_session_1795437543830.jpg',
    genre: 'Acoustic',
  },
];

export interface TrackItem {
  id: string;
  roomId: string;
  title: string;
  artist: string;
  durationSec: number;
  audioUrl: string;
  coverUrl: string;
  addedById: string;
  addedByName: string;
  position: number;
  status: 'queued' | 'playing' | 'played' | 'failed';
  upvotes: number;
  downvotes: number;
  score: number;
  myVote: 1 | -1 | 0;
  createdAt: number;
}

export interface RoomMemberOnline {
  userId: string;
  username: string;
  displayName: string;
  avatarColor: string;
  isGuest: boolean;
  isHost: boolean;
  joinedAt: number;
  tabCount: number;
}

export interface ChatMessageItem {
  id: string;
  roomId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarColor: string;
  content: string;
  kind: 'chat' | 'system';
  createdAt: number;
}

export interface RoomBackgroundPreset {
  id: string;
  label: string;
  styleTag: string;
  url: string;
}

export const ROOM_BACKGROUND_PRESETS: RoomBackgroundPreset[] = [
  {
    id: 'synth-beat',
    label: 'Synth Beat Studio',
    styleTag: 'Deep Groove',
    url: '/src/assets/images/golden_pulse_beat_1795437544483.jpg',
  },
  {
    id: 'coastal-piano',
    label: 'Coastal Piano Room',
    styleTag: 'Ocean Acoustic',
    url: '/src/assets/images/coastal_acoustic_session_1795437543830.jpg',
  },
  {
    id: 'listening-lounge',
    label: 'Listening Lounge',
    styleTag: 'Hi-Fi Loft',
    url: '/src/assets/images/hero_listening_studio_1795433897305.jpg',
  },
  {
    id: 'violin-studio',
    label: 'Violin & Vinyl',
    styleTag: 'Classical Room',
    url: '/src/assets/images/tuneroom_violin_studio_1795436347912.jpg',
  },
  {
    id: 'midnight-vinyl',
    label: 'Midnight Vinyl',
    styleTag: 'Lo-Fi Chill',
    url: '/src/assets/images/cover_midnight_vinyl_1795433895251.jpg',
  },
  {
    id: 'analog-horizon',
    label: 'Analog Horizon',
    styleTag: 'Ambient Glow',
    url: '/src/assets/images/cover_analog_horizon_1795433895832.jpg',
  },
  {
    id: 'velvet-session',
    label: 'Velvet Jazz',
    styleTag: 'Late Night',
    url: '/src/assets/images/cover_velvet_session_1795433896454.jpg',
  },
  {
    id: 'neon-drift',
    label: 'Prism Drift',
    styleTag: 'Electronic',
    url: '/src/assets/images/cover_neon_drift_1795433895444.jpg',
  },
];

export const DEFAULT_ROOM_BACKGROUND = ROOM_BACKGROUND_PRESETS[0].url;

export type MusicLanguage =
  | 'All'
  | 'Telugu'
  | 'Hindi'
  | 'Tamil'
  | 'Malayalam'
  | 'Kannada'
  | 'English'
  | 'Instrumental';

export type RepeatMode = 'off' | 'one' | 'all';

export const MUSIC_LANGUAGES: MusicLanguage[] = [
  'All',
  'Telugu',
  'Hindi',
  'Tamil',
  'Malayalam',
  'Kannada',
  'English',
  'Instrumental',
];

export const POPULAR_MUSIC_SEARCHES = [
  'Hi Nanna',
  'Samayama',
  'RRR',
  'Devara',
  'Arijit Singh',
  'Anirudh',
  'AR Rahman',
  'Aavesham',
  'Taylor Swift',
  'Lo-Fi Beats',
] as const;

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  language: Exclude<MusicLanguage, 'All'>;
  genre: string;
  durationSec: number;
  audioUrl: string;
  coverUrl: string;
  source: 'itunes' | 'studio';
}

export interface RoomSummary {
  id: string;
  code: string;
  name: string;
  description: string;
  backgroundUrl: string;
  hostId: string;
  hostName: string;
  isPublic: boolean;
  isLocked: boolean;
  chatMuted: boolean;
  allowGuestQueue: boolean;
  playbackMode: PlaybackControlMode;
  repeatTrack?: boolean;
  onlineCount: number;
  queueCount: number;
  currentTrackTitle: string | null;
  currentTrackArtist: string | null;
  currentTrackCover: string | null;
  isPlaying: boolean;
  createdAt: number;
}

export interface RoomPlaybackState {
  currentTrackId: string | null;
  isPlaying: boolean;
  positionSec: number;
  updatedAtMs: number;
  seq: number;
}

export interface RoomFullState {
  room: {
    id: string;
    code: string;
    name: string;
    description: string;
    backgroundUrl: string;
    hostId: string;
    hostName: string;
    isPublic: boolean;
    isLocked: boolean;
    chatMuted: boolean;
    allowGuestQueue: boolean;
    playbackMode: PlaybackControlMode;
    repeatTrack: boolean;
    createdAt: number;
  };
  playback: RoomPlaybackState;
  currentTrack: TrackItem | null;
  queue: TrackItem[];
  members: RoomMemberOnline[];
  messages: ChatMessageItem[];
  serverNowMs: number;
}

export interface ReactionBurst {
  id: string;
  emoji: string;
  userId: string;
  displayName: string;
  xPercent: number;
  createdAt: number;
}

export const REACTION_EMOJIS = ['🔥', '❤️', '🎧', '✨', '🙌', '🎶'] as const;
