import {
  MUSIC_LANGUAGES,
  STUDIO_LIBRARY,
  type MusicLanguage,
  type MusicTrack,
} from '../src/shared/types.ts';

interface ItunesSongItem {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
  primaryGenreName?: string;
  trackTimeMillis?: number;
}

interface CacheEntry {
  tracks: MusicTrack[];
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 5 * 60 * 1000;

// Map common Telugu/Indian script searches to widely indexed soundtrack titles as a fallback boost
const TELUGU_SCRIPT_ALIASES: Array<[RegExp, string]> = [
  [/హాయ్\s*నాన్న|హాయ్‌నాన్న/i, 'Hi Nanna'],
  [/సమయమా/i, 'Samayama Hi Nanna'],
  [/గాజు\s*బొమ్మ/i, 'Gaaju Bomma Hi Nanna'],
  [/అమ్మాడి/i, 'Ammaadi Hi Nanna'],
  [/ఒడియమ్మ/i, 'Odiyamma Hi Nanna'],
  [/ఆర్ఆర్ఆర్/i, 'RRR Naatu Naatu'],
  [/నాటు\s*నాటు/i, 'Naatu Naatu RRR'],
  [/పుష్ప/i, 'Pushpa Allu Arjun'],
  [/కల్కి/i, 'Kalki 2898 AD'],
  [/దేవర/i, 'Devara Chuttamalle'],
  [/చుట్టమల్లె/i, 'Chuttamalle Devara'],
  [/గుంటూరు\s*కారం/i, 'Guntur Kaaram'],
  [/సీతా\s*రామం/i, 'Sita Ramam'],
  [/హనుమాన్/i, 'HanuMan'],
  [/సలార్/i, 'Salaar'],
  [/తెలుగు\s*పాటలు|తెలుగు/i, 'Telugu Hits'],
];

const LANGUAGE_DEFAULT_QUERIES: Record<Exclude<MusicLanguage, 'All'>, string> = {
  Telugu: 'Hi Nanna Telugu Movie Songs',
  Hindi: 'Arijit Singh Bollywood Hits',
  Tamil: 'Anirudh Ravichander Tamil Hits',
  Malayalam: 'Sushin Shyam Malayalam Hits',
  Kannada: 'Kantara Kannada Hits',
  English: 'Pop Hits The Weeknd Taylor Swift',
  Instrumental: 'Lo-Fi Chill Instrumental Beats',
};

const INDIAN_LANGUAGES = new Set<MusicLanguage>([
  'Telugu',
  'Hindi',
  'Tamil',
  'Malayalam',
  'Kannada',
]);

function normalizeSearchTerm(raw: string): string {
  const trimmed = raw.trim().slice(0, 100);
  for (const [pattern, replacement] of TELUGU_SCRIPT_ALIASES) {
    if (pattern.test(trimmed)) {
      return replacement;
    }
  }
  return trimmed;
}

function isSafeHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function inferLanguage(
  requestedLang: MusicLanguage,
  title: string,
  album: string,
  genre: string
): Exclude<MusicLanguage, 'All'> {
  if (requestedLang !== 'All') return requestedLang;
  const hay = `${title} ${album} ${genre}`.toLowerCase();
  if (hay.includes('telugu') || hay.includes('hi nanna') || hay.includes('devara') || hay.includes('rrr') || hay.includes('sita ramam')) {
    return 'Telugu';
  }
  if (hay.includes('tamil') || hay.includes('leo') || hay.includes('jailer') || hay.includes('vikram')) {
    return 'Tamil';
  }
  if (hay.includes('malayalam') || hay.includes('aavesham') || hay.includes('premam')) {
    return 'Malayalam';
  }
  if (hay.includes('kannada') || hay.includes('kantara') || hay.includes('kgf')) {
    return 'Kannada';
  }
  if (hay.includes('hindi') || hay.includes('bollywood')) {
    return 'Hindi';
  }
  if (hay.includes('lofi') || hay.includes('lo-fi') || hay.includes('instrumental') || hay.includes('ambient')) {
    return 'Instrumental';
  }
  return 'English';
}

function mapItunesItem(
  item: ItunesSongItem,
  requestedLang: MusicLanguage
): MusicTrack | null {
  if (!item.trackId || !item.trackName || !item.artistName) return null;
  if (!isSafeHttpsUrl(item.previewUrl)) return null;

  const rawArt = item.artworkUrl100 || item.artworkUrl60 || '';
  const highResArt = rawArt.replace(/\/\d+x\d+bb\./, '/400x400bb.');
  const coverUrl = isSafeHttpsUrl(highResArt)
    ? highResArt
    : STUDIO_LIBRARY[0].coverUrl;

  const genre = (item.primaryGenreName || 'Music').trim();
  const album = (item.collectionName || 'Single').trim();

  return {
    id: `itunes_${item.trackId}`,
    title: item.trackName.trim(),
    artist: item.artistName.trim(),
    album,
    language: inferLanguage(requestedLang, item.trackName, album, genre),
    genre,
    // iTunes preview audio streams are ~30 seconds
    durationSec: 30,
    audioUrl: item.previewUrl,
    coverUrl,
    source: 'itunes',
  };
}

function getStudioMatches(query: string, language: MusicLanguage): MusicTrack[] {
  const q = query.trim().toLowerCase();
  return STUDIO_LIBRARY.filter((t) => {
    if (language !== 'All' && language !== 'Instrumental' && language !== 'English') {
      return false;
    }
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.artist.toLowerCase().includes(q) ||
      t.genre.toLowerCase().includes(q)
    );
  }).map((t) => ({
    id: `studio_${t.slug}`,
    title: t.title,
    artist: t.artist,
    album: 'TuneRoom Studio Sessions',
    language: 'Instrumental',
    genre: t.genre,
    durationSec: t.durationSec,
    audioUrl: t.audioUrl,
    coverUrl: t.coverUrl,
    source: 'studio',
  }));
}

async function fetchItunesSongs(
  term: string,
  country: 'IN' | 'US',
  limit: number,
  requestedLang: MusicLanguage
): Promise<MusicTrack[]> {
  const url = new URL('https://itunes.apple.com/search');
  url.searchParams.set('term', term);
  url.searchParams.set('media', 'music');
  url.searchParams.set('entity', 'song');
  url.searchParams.set('country', country);
  url.searchParams.set('limit', String(limit));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);
  try {
    const res = await fetch(url.toString(), { signal: controller.signal });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: ItunesSongItem[] };
    const list = Array.isArray(data.results) ? data.results : [];
    const mapped: MusicTrack[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const track = mapItunesItem(item, requestedLang);
      if (!track) continue;
      const dedupeKey = `${track.title.toLowerCase()}::${track.artist.toLowerCase()}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      mapped.push(track);
    }
    return mapped;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export function sanitizeMusicLanguage(raw: unknown): MusicLanguage {
  if (typeof raw === 'string' && (MUSIC_LANGUAGES as string[]).includes(raw)) {
    return raw as MusicLanguage;
  }
  return 'All';
}

export async function searchMusicCatalog(
  rawQuery: string,
  language: MusicLanguage
): Promise<MusicTrack[]> {
  const cleanedRaw = rawQuery.trim().slice(0, 100);
  const normalizedTerm = normalizeSearchTerm(cleanedRaw);
  const cacheKey = `${language}::${normalizedTerm.toLowerCase()}`;

  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.tracks;
  }

  let results: MusicTrack[] = [];

  if (!normalizedTerm) {
    if (language === 'All') {
      // Blend Telugu, Hindi, Tamil, English, and Studio tracks for a rich "All Music" discovery view
      const [telugu, hindi, english] = await Promise.all([
        fetchItunesSongs('Hi Nanna', 'IN', 6, 'Telugu'),
        fetchItunesSongs('Arijit Singh', 'IN', 6, 'Hindi'),
        fetchItunesSongs('The Weeknd', 'US', 6, 'English'),
      ]);
      const studio = getStudioMatches('', 'Instrumental');
      results = [...telugu, ...hindi, ...english, ...studio];
    } else if (language === 'Instrumental') {
      const studio = getStudioMatches('', 'Instrumental');
      const liveInst = await fetchItunesSongs(LANGUAGE_DEFAULT_QUERIES.Instrumental, 'US', 10, 'Instrumental');
      results = [...studio, ...liveInst];
    } else {
      const defaultTerm = LANGUAGE_DEFAULT_QUERIES[language];
      const country: 'IN' | 'US' = INDIAN_LANGUAGES.has(language) ? 'IN' : 'US';
      results = await fetchItunesSongs(defaultTerm, country, 18, language);
    }
  } else {
    const queryWithLang =
      language !== 'All' &&
      !normalizedTerm.toLowerCase().includes(language.toLowerCase())
        ? `${normalizedTerm} ${language}`
        : normalizedTerm;

    const primaryCountry: 'IN' | 'US' =
      language === 'English' ? 'US' : 'IN';

    let live = await fetchItunesSongs(queryWithLang, primaryCountry, 24, language);

    // If language-qualified search returned few results, retry with direct query (e.g. searching "Hi Nanna" when a tab is set)
    if (live.length < 4 && queryWithLang !== normalizedTerm) {
      const direct = await fetchItunesSongs(normalizedTerm, primaryCountry, 24, language);
      const seenIds = new Set(live.map((t) => t.id));
      for (const t of direct) {
        if (!seenIds.has(t.id)) {
          live.push(t);
          seenIds.add(t.id);
        }
      }
    }

    // Fallback to US store if Indian store had sparse matches (e.g. Western pop / Lo-Fi searches)
    if (live.length < 4 && primaryCountry === 'IN') {
      const usResults = await fetchItunesSongs(normalizedTerm, 'US', 18, language);
      const seenIds = new Set(live.map((t) => t.id));
      for (const t of usResults) {
        if (!seenIds.has(t.id)) {
          live.push(t);
          seenIds.add(t.id);
        }
      }
    }

    const studioMatches = getStudioMatches(normalizedTerm, language);
    results = [...live, ...studioMatches];
  }

  // Fallback to studio tracks if external API returned empty
  if (results.length === 0) {
    results = getStudioMatches('', 'All');
  }

  searchCache.set(cacheKey, {
    tracks: results,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return results;
}
