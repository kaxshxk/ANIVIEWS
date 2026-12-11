import { createClient } from "./supabase/client";
import {
  Profile,
  WatchLog,
  EpisodeLog,
  ReviewComment,
  CustomList,
  AnimeCache,
  WatchStatus,
  AniListAnime,
} from "@/types/koma";

const LOCAL_STORAGE_KEY_LOGS = "koma_watch_logs_v1";
const LOCAL_STORAGE_KEY_EPISODE_LOGS = "koma_episode_logs_v1";
const LOCAL_STORAGE_KEY_COMMENTS = "aniviews_review_comments_v1";
const LOCAL_STORAGE_KEY_LISTS = "koma_custom_lists_v1";
const LOCAL_STORAGE_KEY_PROFILE = "koma_user_profile_v1";

export const DEFAULT_AVATARS = Array.from(
  { length: 9 },
  (_, i) => `/avatars/avatar-${i + 1}.jpg`
);

export function todayLocal(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getRandomDefaultAvatar(): string {
  return DEFAULT_AVATARS[Math.floor(Math.random() * DEFAULT_AVATARS.length)];
}

// Demo starter profile
export const DEFAULT_USER: Profile = {
  id: "00000000-0000-0000-0000-000000000001",
  username: "akira_cinema",
  avatar_url: "/avatars/avatar-1.jpg",
  bio: "Anime essayist & cinema archivist. Obsessed with 90s cel animation and modern cinematography.",
  four_favorites: [16498, 9253, 2904, 1535], // Attack on Titan, Steins;Gate, Code Geass, Death Note
  created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
};

// Demo starter seed logs
const INITIAL_DEMO_LOGS: WatchLog[] = [
  {
    id: "log-seed-1",
    user_id: "00000000-0000-0000-0000-000000000001",
    anilist_id: 16498, // Attack on Titan
    status: "completed",
    episodes_watched: 25,
    rating: 5.0,
    liked: true,
    rewatch: true,
    review_text: "A masterclass in narrative tension and pacing. The visual direction in the Trost arc remains peak action anime storytelling.",
    has_spoilers: false,
    watched_date: "2026-05-14",
    created_at: "2026-05-14T20:12:00Z",
    anime: {
      anilist_id: 16498,
      title_en: "Attack on Titan",
      title_romaji: "Shingeki no Kyojin",
      cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-73IhOXpJZiMF.jpg",
      banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/16498-8jpFfEkQXulz.jpg",
      format: "TV",
      episodes: 25,
      season_year: 2013,
      genres: ["Action", "Drama", "Fantasy", "Mystery"],
      cached_avg_rating: 4.8,
    },
    user: DEFAULT_USER,
  },
  {
    id: "log-seed-2",
    user_id: "00000000-0000-0000-0000-000000000001",
    anilist_id: 9253, // Steins;Gate
    status: "completed",
    episodes_watched: 24,
    rating: 5.0,
    liked: true,
    rewatch: false,
    review_text: "The pacing shifts from cozy slice-of-life sci-fi into an unrelenting emotional thrill ride. Okabe's descent and perseverance are unforgettable.",
    has_spoilers: false,
    watched_date: "2026-05-20",
    created_at: "2026-05-20T18:45:00Z",
    anime: {
      anilist_id: 9253,
      title_en: "Steins;Gate",
      title_romaji: "Steins;Gate",
      cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx9253-7pdcVzQSkKxT.jpg",
      banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/9253-73nNfg8qXn2T.jpg",
      format: "TV",
      episodes: 24,
      season_year: 2011,
      genres: ["Drama", "Psychological", "Sci-Fi", "Thriller"],
      cached_avg_rating: 4.9,
    },
    user: DEFAULT_USER,
  },
  {
    id: "log-seed-3",
    user_id: "00000000-0000-0000-0000-000000000002",
    anilist_id: 21519, // Your Name.
    status: "completed",
    episodes_watched: 1,
    rating: 4.5,
    liked: true,
    rewatch: true,
    review_text: "Makoto Shinkai's pinnacle of celestial skies and romantic longing. RADWIMPS' score elevates every emotional climax.",
    has_spoilers: false,
    watched_date: "2026-05-25",
    created_at: "2026-05-25T14:30:00Z",
    anime: {
      anilist_id: 21519,
      title_en: "Your Name.",
      title_romaji: "Kimi no Na wa.",
      cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx21519-90AlqgKnrn6f.jpg",
      banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/21519-74o2aWf21jF6.jpg",
      format: "MOVIE",
      episodes: 1,
      season_year: 2016,
      genres: ["Drama", "Romance", "Supernatural"],
      cached_avg_rating: 4.6,
    },
    user: {
      id: "00000000-0000-0000-0000-000000000002",
      username: "celestial_sky",
      avatar_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80",
      bio: "Crying over comets and lost memories.",
    },
  },
  {
    id: "log-seed-4",
    user_id: "00000000-0000-0000-0000-000000000003",
    anilist_id: 11061, // Hunter x Hunter (2011)
    status: "watching",
    episodes_watched: 131,
    rating: 5.0,
    liked: true,
    rewatch: false,
    review_text: "Chimera Ant arc has redefined how I evaluate shonen deconstruction. Meruem and Komugi's final gungi game is unmatched poetry.",
    has_spoilers: true,
    watched_date: "2026-05-28",
    created_at: "2026-05-28T16:00:00Z",
    anime: {
      anilist_id: 11061,
      title_en: "Hunter x Hunter (2011)",
      title_romaji: "HUNTER×HUNTER (2011)",
      cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx11061-n9CbtN9pTfZf.png",
      banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/11061-fF3ZJg2XJ4c1.jpg",
      format: "TV",
      episodes: 148,
      season_year: 2011,
      genres: ["Action", "Adventure", "Fantasy"],
      cached_avg_rating: 4.9,
    },
    user: {
      id: "00000000-0000-0000-0000-000000000003",
      username: "nen_scholar",
      avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
      bio: "Transmuter by nature. Anime critic.",
    },
  },
];

// Initial demo seed episode logs
const INITIAL_DEMO_EPISODE_LOGS: EpisodeLog[] = [
  {
    id: "ep-log-seed-1",
    user_id: "00000000-0000-0000-0000-000000000001",
    anilist_id: 16498, // Attack on Titan
    episode_number: 1,
    rating: 5.0,
    liked: true,
    review_text: "The opening 10 minutes set the stakes for the entire decade of dark fantasy anime. Sawano's score during the breach is unforgettable.",
    has_spoilers: false,
    watched_date: "2026-05-10",
    created_at: "2026-05-10T19:30:00Z",
    episode_title: "To You, in 2000 Years: The Fall of Shiganshina, Part 1",
    thumbnail: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/16498-8jpFfEkQXulz.jpg",
    anime: {
      anilist_id: 16498,
      title_en: "Attack on Titan",
      title_romaji: "Shingeki no Kyojin",
      cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-73IhOXpJZiMF.jpg",
      banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/16498-8jpFfEkQXulz.jpg",
      format: "TV",
      episodes: 25,
      season_year: 2013,
      genres: ["Action", "Drama", "Fantasy"],
      cached_avg_rating: 4.8,
    },
    user: DEFAULT_USER,
  },
  {
    id: "ep-log-seed-2",
    user_id: "00000000-0000-0000-0000-000000000001",
    anilist_id: 16498, // Attack on Titan
    episode_number: 5,
    rating: 4.5,
    liked: true,
    review_text: "Eren getting swallowed in episode 5 was the shock cut that proved nobody was safe.",
    has_spoilers: true,
    watched_date: "2026-05-12",
    created_at: "2026-05-12T21:00:00Z",
    episode_title: "First Battle: The Struggle for Trost, Part 1",
    thumbnail: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-73IhOXpJZiMF.jpg",
    anime: {
      anilist_id: 16498,
      title_en: "Attack on Titan",
      title_romaji: "Shingeki no Kyojin",
      cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-73IhOXpJZiMF.jpg",
      banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/16498-8jpFfEkQXulz.jpg",
      format: "TV",
      episodes: 25,
      season_year: 2013,
      genres: ["Action", "Drama", "Fantasy"],
      cached_avg_rating: 4.8,
    },
    user: DEFAULT_USER,
  },
  {
    id: "ep-log-seed-3",
    user_id: "00000000-0000-0000-0000-000000000003",
    anilist_id: 16498, // Attack on Titan
    episode_number: 1,
    rating: 5.0,
    liked: true,
    review_text: "Araki's direction in this pilot is breathless. The colossal titan silhouette peering over the 50m wall is ingrained in modern culture.",
    has_spoilers: false,
    watched_date: "2026-05-11",
    created_at: "2026-05-11T14:15:00Z",
    episode_title: "To You, in 2000 Years: The Fall of Shiganshina, Part 1",
    thumbnail: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/16498-8jpFfEkQXulz.jpg",
    anime: {
      anilist_id: 16498,
      title_en: "Attack on Titan",
      title_romaji: "Shingeki no Kyojin",
      cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-73IhOXpJZiMF.jpg",
      banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/16498-8jpFfEkQXulz.jpg",
      format: "TV",
      episodes: 25,
      season_year: 2013,
      genres: ["Action", "Drama", "Fantasy"],
      cached_avg_rating: 4.8,
    },
    user: {
      id: "00000000-0000-0000-0000-000000000003",
      username: "nen_scholar",
      avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
      bio: "Transmuter by nature. Anime critic.",
    },
  },
  {
    id: "ep-log-seed-4",
    user_id: "00000000-0000-0000-0000-000000000002",
    anilist_id: 9253, // Steins;Gate
    episode_number: 12,
    rating: 5.0,
    liked: true,
    review_text: "Mayuri's pocket watch stopping... the psychological dread that hits at the end of episode 12 is absolute cinema.",
    has_spoilers: true,
    watched_date: "2026-05-18",
    created_at: "2026-05-18T18:00:00Z",
    episode_title: "Dogma in Event Horizon",
    thumbnail: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/9253-73nNfg8qXn2T.jpg",
    anime: {
      anilist_id: 9253,
      title_en: "Steins;Gate",
      title_romaji: "Steins;Gate",
      cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx9253-7pdcVzQSkKxT.jpg",
      banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/9253-73nNfg8qXn2T.jpg",
      format: "TV",
      episodes: 24,
      season_year: 2011,
      genres: ["Sci-Fi", "Psychological"],
      cached_avg_rating: 4.9,
    },
    user: {
      id: "00000000-0000-0000-0000-000000000002",
      username: "celestial_sky",
      avatar_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80",
      bio: "Crying over comets and lost memories.",
    },
  },
];

const INITIAL_DEMO_LISTS: CustomList[] = [
  {
    id: "list-seed-1",
    user_id: "00000000-0000-0000-0000-000000000001",
    title: "Existential Psychological Masterpieces",
    description: "Anime that question morality, consciousness, human fragility, and the nature of reality.",
    is_ranked: true,
    created_at: "2026-04-10T12:00:00Z",
    items_count: 4,
    preview_covers: [
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx9253-7pdcVzQSkKxT.jpg",
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-73IhOXpJZiMF.jpg",
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx2904-4b5p73K279U3.jpg",
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx1535-4rPXHsbgomHf.jpg",
    ],
    items: [
      {
        id: "item-1",
        list_id: "list-seed-1",
        anilist_id: 9253,
        position: 1,
        notes: "Flawless causal logic paired with intense character trauma.",
        anime: {
          anilist_id: 9253,
          title_en: "Steins;Gate",
          title_romaji: "Steins;Gate",
          cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx9253-7pdcVzQSkKxT.jpg",
          banner_url: null,
          format: "TV",
          episodes: 24,
          season_year: 2011,
          genres: ["Sci-Fi", "Psychological"],
          cached_avg_rating: 4.9,
        },
      },
      {
        id: "item-2",
        list_id: "list-seed-1",
        anilist_id: 16498,
        position: 2,
        notes: "The relentless cycle of hatred portrayed with Shakespearean gravity.",
        anime: {
          anilist_id: 16498,
          title_en: "Attack on Titan",
          title_romaji: "Shingeki no Kyojin",
          cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-73IhOXpJZiMF.jpg",
          banner_url: null,
          format: "TV",
          episodes: 25,
          season_year: 2013,
          genres: ["Action", "Drama"],
          cached_avg_rating: 4.8,
        },
      },
    ],
    user: DEFAULT_USER,
  },
];

const INITIAL_DEMO_COMMENTS: ReviewComment[] = [
  {
    id: "comment-seed-1",
    review_id: "log-seed-1",
    user_id: "00000000-0000-0000-0000-000000000002",
    comment_text: "The ODM gear camera tracking sequences by WIT Studio in season 1 set a whole new bar for action animation.",
    created_at: "2026-05-15T09:12:00Z",
    user: {
      id: "00000000-0000-0000-0000-000000000002",
      username: "celestial_sky",
      avatar_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80",
      bio: "Crying over comets and lost memories.",
    },
  },
  {
    id: "comment-seed-2",
    review_id: "log-seed-1",
    user_id: "00000000-0000-0000-0000-000000000003",
    comment_text: "Totally agree! Especially when the survey corps dashes through the narrow city alleys in Trost. Peak direction.",
    created_at: "2026-05-15T11:45:00Z",
    user: {
      id: "00000000-0000-0000-0000-000000000003",
      username: "nen_scholar",
      avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
      bio: "Transmuter by nature. Anime critic.",
    },
  },
  {
    id: "comment-seed-3",
    review_id: "ep-log-seed-1",
    user_id: "00000000-0000-0000-0000-000000000002",
    comment_text: "That bloodcurdling cliffhanger in the pilot hooked the entire world instantly.",
    created_at: "2026-05-10T22:04:00Z",
    user: {
      id: "00000000-0000-0000-0000-000000000002",
      username: "celestial_sky",
      avatar_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80",
      bio: "Crying over comets and lost memories.",
    },
  },
];

// In-browser local storage helpers
function getStoredComments(): ReviewComment[] {
  if (typeof window === "undefined") return INITIAL_DEMO_COMMENTS;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_COMMENTS);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_KEY_COMMENTS, JSON.stringify(INITIAL_DEMO_COMMENTS));
      return INITIAL_DEMO_COMMENTS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_DEMO_COMMENTS;
  }
}

function setStoredComments(comments: ReviewComment[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_COMMENTS, JSON.stringify(comments));
  } catch (e) {
    console.error("Failed saving comments to localStorage:", e);
  }
}

function getStoredLogs(): WatchLog[] {
  if (typeof window === "undefined") return INITIAL_DEMO_LOGS;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_LOGS);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_KEY_LOGS, JSON.stringify(INITIAL_DEMO_LOGS));
      return INITIAL_DEMO_LOGS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_DEMO_LOGS;
  }
}

function setStoredLogs(logs: WatchLog[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_LOGS, JSON.stringify(logs));
  } catch (e) {
    console.error("Failed saving logs to localStorage:", e);
  }
}

function getStoredEpisodeLogs(): EpisodeLog[] {
  if (typeof window === "undefined") return INITIAL_DEMO_EPISODE_LOGS;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_EPISODE_LOGS);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_KEY_EPISODE_LOGS, JSON.stringify(INITIAL_DEMO_EPISODE_LOGS));
      return INITIAL_DEMO_EPISODE_LOGS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_DEMO_EPISODE_LOGS;
  }
}

function setStoredEpisodeLogs(logs: EpisodeLog[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_EPISODE_LOGS, JSON.stringify(logs));
  } catch (e) {
    console.error("Failed saving episode logs to localStorage:", e);
  }
}

function getStoredLists(): CustomList[] {
  if (typeof window === "undefined") return INITIAL_DEMO_LISTS;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_LISTS);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_KEY_LISTS, JSON.stringify(INITIAL_DEMO_LISTS));
      return INITIAL_DEMO_LISTS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_DEMO_LISTS;
  }
}

function setStoredLists(lists: CustomList[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_LISTS, JSON.stringify(lists));
  } catch (e) {
    console.error("Failed saving lists to localStorage:", e);
  }
}

export function getStoredProfile(): Profile {
  if (typeof window === "undefined") return DEFAULT_USER;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_PROFILE);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_KEY_PROFILE, JSON.stringify(DEFAULT_USER));
      return DEFAULT_USER;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_USER;
  }
}

export function setStoredProfile(profile: Profile) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_PROFILE, JSON.stringify(profile));
    const currentRaw = localStorage.getItem("koma_current_user");
    if (currentRaw) {
      const current = JSON.parse(currentRaw) as Profile;
      if (current?.id === profile.id) {
        localStorage.setItem("koma_current_user", JSON.stringify(profile));
      }
    }
  } catch (e) {
    console.error("Failed saving profile to localStorage:", e);
  }
}

// ------------------------------------------------------------------------------
// Core API Methods (Supabase + Local fallback)
// ------------------------------------------------------------------------------

export async function getAuthenticatedUser(): Promise<Profile | null> {
  const supabase = createClient();
  if (!supabase) {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("koma_current_user");
        if (raw) {
          const parsed = JSON.parse(raw) as Profile;
          const storedRaw = localStorage.getItem(LOCAL_STORAGE_KEY_PROFILE);
          if (storedRaw) {
            const stored = JSON.parse(storedRaw) as Profile;
            if (stored?.id === parsed?.id) return stored;
          }
          return parsed;
        }
      } catch {
        return null;
      }
    }
    return null;
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profile) return profile as Profile;

  const username =
    (user.user_metadata?.username as string | undefined) ||
    user.email?.split("@")[0] ||
    "user";
  return {
    id: user.id,
    username,
    avatar_url: null,
    bio: null,
    four_favorites: [],
    created_at: user.created_at || new Date().toISOString(),
  };
}

export async function getCurrentUser(): Promise<Profile | null> {
  return getAuthenticatedUser();
}

export async function getProfileByUsername(username: string): Promise<Profile | null> {
  const clean = username.trim().toLowerCase();
  const supabase = createClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", clean)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Profile) || null;
  }
  const stored = getStoredProfile();
  return stored.username.toLowerCase() === clean ? stored : null;
}

async function attachAnimeCache<T extends { anilist_id: number }>(
  supabase: NonNullable<ReturnType<typeof createClient>>,
  rows: T[]
): Promise<Array<T & { anime?: AnimeCache | null }>> {
  const ids = Array.from(new Set(rows.map((r) => r.anilist_id).filter(Boolean)));
  if (ids.length === 0) return rows;

  const { data: cacheRows, error } = await supabase
    .from("anime_cache")
    .select("*")
    .in("anilist_id", ids);

  if (error || !cacheRows) return rows;

  const map = new Map<number, AnimeCache>();
  for (const row of cacheRows as AnimeCache[]) {
    map.set(row.anilist_id, row);
  }

  return rows.map((r) => ({
    ...r,
    anime: map.get(r.anilist_id) ?? null,
  }));
}

export async function getWatchLogs(filter?: {
  userId?: string;
  anilistId?: number;
  status?: WatchStatus;
}): Promise<WatchLog[]> {
  const supabase = createClient();
  if (supabase) {
    let query = supabase
      .from("watch_logs")
      .select(`
        *,
        user:profiles(id, username, avatar_url, bio)
      `)
      .order("watched_date", { ascending: false });

    if (filter?.userId) query = query.eq("user_id", filter.userId);
    if (filter?.anilistId) query = query.eq("anilist_id", filter.anilistId);
    if (filter?.status) query = query.eq("status", filter.status);

    const { data, error } = await query;
    if (error) {
      if (error.code === "PGRST205" || error.message.includes("schema cache")) {
        return [];
      }
      throw new Error(error.message);
    }
    return attachAnimeCache(supabase, (data ?? []) as WatchLog[]);
  }

  // Fallback to local storage
  let logs = getStoredLogs();
  if (filter?.userId) logs = logs.filter((l) => l.user_id === filter.userId);
  if (filter?.anilistId) logs = logs.filter((l) => l.anilist_id === filter.anilistId);
  if (filter?.status) logs = logs.filter((l) => l.status === filter.status);

  return logs.sort((a, b) => new Date(b.watched_date).getTime() - new Date(a.watched_date).getTime());
}

export async function getRecentSocialFeed(limit = 20): Promise<WatchLog[]> {
  const logs = await getWatchLogs();
  return logs.slice(0, limit);
}

export async function getAnimeUserLog(anilistId: number, userId?: string): Promise<WatchLog | null> {
  const currentUser = userId ? null : await getCurrentUser();
  const targetUserId = userId || currentUser?.id;
  if (!targetUserId) return null;
  const logs = await getWatchLogs({ anilistId, userId: targetUserId });
  return logs[0] || null;
}

async function upsertAnimeCacheSafe(
  supabase: NonNullable<ReturnType<typeof createClient>>,
  rows: Array<AnimeCache & { updated_at: string }>
) {
  if (rows.length === 0) return;
  const { error } = await supabase.from("anime_cache").upsert(rows);
  if (error) {
    if (error.code === "42501" || error.code === "PGRST205") {
      console.warn("anime_cache client upsert skipped:", error.message);
      return;
    }
    throw new Error(error.message);
  }
}

export async function upsertWatchLog(
  logInput: {
    id?: string;
    anilist_id: number;
    status: WatchStatus;
    episodes_watched: number;
    rating: number | null;
    liked: boolean;
    rewatch: boolean;
    review_text?: string | null;
    has_spoilers?: boolean;
    watched_date?: string;
  },
  animeMedia?: AniListAnime
): Promise<WatchLog> {
  const currentUser = await getCurrentUser();
  if (!currentUser) throw new Error("You must be signed in to log anime.");
  const now = new Date().toISOString();
  const watchedDate = logInput.watched_date || todayLocal();

  const animeCacheData: AnimeCache | undefined = animeMedia
    ? {
        anilist_id: logInput.anilist_id,
        title_en: animeMedia.title?.english || null,
        title_romaji: animeMedia.title?.romaji || "Anime",
        cover_url: animeMedia.coverImage?.large || null,
        banner_url: animeMedia.bannerImage || null,
        format: animeMedia.format || "TV",
        episodes: animeMedia.episodes || null,
        season_year: animeMedia.seasonYear || null,
        genres: animeMedia.genres || [],
        cached_avg_rating: animeMedia.averageScore ? animeMedia.averageScore / 20 : null,
      }
    : undefined;

  const newLog: WatchLog = {
    id: logInput.id || crypto.randomUUID(),
    user_id: currentUser.id,
    anilist_id: logInput.anilist_id,
    status: logInput.status,
    episodes_watched: logInput.episodes_watched,
    rating: logInput.rating,
    liked: logInput.liked,
    rewatch: logInput.rewatch,
    review_text: logInput.review_text?.trim() || null,
    has_spoilers: !!logInput.has_spoilers,
    watched_date: watchedDate,
    created_at: now,
    anime: animeCacheData,
    user: currentUser,
  };

  const supabase = createClient();
  if (supabase) {
    if (animeCacheData) {
      await upsertAnimeCacheSafe(supabase, [{ ...animeCacheData, updated_at: now }]);
    }

    const payload = {
      user_id: currentUser.id,
      anilist_id: logInput.anilist_id,
      status: logInput.status,
      episodes_watched: logInput.episodes_watched,
      rating: logInput.rating,
      liked: logInput.liked,
      rewatch: logInput.rewatch,
      review_text: logInput.review_text?.trim() || null,
      has_spoilers: !!logInput.has_spoilers,
      watched_date: watchedDate,
    };

    let existingId = logInput.id;
    if (!existingId) {
      const { data: existingRow, error: lookupError } = await supabase
        .from("watch_logs")
        .select("id")
        .eq("user_id", currentUser.id)
        .eq("anilist_id", logInput.anilist_id)
        .maybeSingle();
      if (lookupError) throw new Error(lookupError.message);
      existingId = existingRow?.id;
    }

    const { data: dbLog, error } = existingId
      ? await supabase
          .from("watch_logs")
          .update(payload)
          .eq("id", existingId)
          .select()
          .single()
      : await supabase
          .from("watch_logs")
          .insert(payload)
          .select()
          .single();

    if (error) throw new Error(error.message);
    if (dbLog) {
      newLog.id = dbLog.id;
    }
    return newLog;
  }

  // Update local storage
  const currentLogs = getStoredLogs();
  const existingIndex = currentLogs.findIndex(
    (l) => l.anilist_id === logInput.anilist_id && l.user_id === currentUser.id
  );

  if (existingIndex >= 0) {
    const existing = currentLogs[existingIndex];
    const preservedId = logInput.id || existing.id;
    currentLogs[existingIndex] = {
      ...existing,
      ...newLog,
      id: preservedId,
      created_at: existing.created_at,
      anime: animeCacheData || existing.anime,
    };
    newLog.id = preservedId;
  } else {
    currentLogs.unshift(newLog);
  }
  setStoredLogs(currentLogs);

  return newLog;
}

export async function deleteWatchLog(logId: string): Promise<boolean> {
  const supabase = createClient();
  if (supabase) {
    const { error } = await supabase.from("watch_logs").delete().eq("id", logId);
    if (error) throw new Error(error.message);
    return true;
  }

  const logs = getStoredLogs().filter((l) => l.id !== logId);
  setStoredLogs(logs);
  return true;
}

// ------------------------------------------------------------------------------
// Episode-by-Episode Logging & Micro-Reviews
// ------------------------------------------------------------------------------

export async function getEpisodeLogs(filter?: {
  anilistId?: number;
  episodeNumber?: number;
  userId?: string;
}): Promise<EpisodeLog[]> {
  const supabase = createClient();
  if (supabase) {
    let query = supabase
      .from("episode_logs")
      .select(`
        *,
        user:profiles(id, username, avatar_url, bio)
      `)
      .order("watched_date", { ascending: false });

    if (filter?.anilistId) query = query.eq("anilist_id", filter.anilistId);
    if (filter?.episodeNumber) query = query.eq("episode_number", filter.episodeNumber);
    if (filter?.userId) query = query.eq("user_id", filter.userId);

    const { data, error } = await query;
    if (error) {
      if (error.code === "PGRST205" || error.message.includes("schema cache")) {
        return [];
      }
      throw new Error(error.message);
    }
    return attachAnimeCache(supabase, (data ?? []) as EpisodeLog[]);
  }

  let logs = getStoredEpisodeLogs();
  if (filter?.anilistId) logs = logs.filter((l) => l.anilist_id === filter.anilistId);
  if (filter?.episodeNumber) logs = logs.filter((l) => l.episode_number === filter.episodeNumber);
  if (filter?.userId) logs = logs.filter((l) => l.user_id === filter.userId);

  return logs.sort((a, b) => new Date(b.watched_date).getTime() - new Date(a.watched_date).getTime());
}

export async function getUserEpisodeLog(
  anilistId: number,
  episodeNumber: number,
  userId?: string
): Promise<EpisodeLog | null> {
  const currentUser = userId ? null : await getCurrentUser();
  const targetUserId = userId || currentUser?.id;
  if (!targetUserId) return null;
  const logs = await getEpisodeLogs({ anilistId, episodeNumber, userId: targetUserId });
  return logs[0] || null;
}

export async function getEpisodeCommunityStats(
  anilistId: number,
  episodeNumber: number
): Promise<{
  distribution: Array<{ rating: number; count: number; percentage: number }>;
  totalRatings: number;
  averageRating: number | null;
}> {
  const logs = await getEpisodeLogs({ anilistId, episodeNumber });
  const counts: Record<number, number> = {
    0.5: 0, 1.0: 0, 1.5: 0, 2.0: 0, 2.5: 0,
    3.0: 0, 3.5: 0, 4.0: 0, 4.5: 0, 5.0: 0,
  };

  let sum = 0;
  let totalWithRating = 0;

  for (const log of logs) {
    if (log.rating && counts[log.rating] !== undefined) {
      counts[log.rating] += 1;
      sum += log.rating;
      totalWithRating += 1;
    }
  }

  const ratingsOrder = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0];
  const maxCount = Math.max(...Object.values(counts), 1);

  const distribution = ratingsOrder.map((r) => ({
    rating: r,
    count: counts[r],
    percentage: Math.round((counts[r] / maxCount) * 100),
  }));

  return {
    distribution,
    totalRatings: totalWithRating,
    averageRating: totalWithRating > 0 ? Number((sum / totalWithRating).toFixed(1)) : null,
  };
}

export async function getAllEpisodesCommunityStats(anilistId: number): Promise<
  Record<number, { averageRating: number | null; totalRatings: number }>
> {
  const logs = await getEpisodeLogs({ anilistId });
  const map: Record<number, { sum: number; count: number }> = {};

  for (const log of logs) {
    if (!map[log.episode_number]) {
      map[log.episode_number] = { sum: 0, count: 0 };
    }
    if (log.rating) {
      map[log.episode_number].sum += log.rating;
      map[log.episode_number].count += 1;
    }
  }

  const result: Record<number, { averageRating: number | null; totalRatings: number }> = {};
  for (const ep in map) {
    const item = map[ep];
    result[Number(ep)] = {
      averageRating: item.count > 0 ? Number((item.sum / item.count).toFixed(1)) : null,
      totalRatings: item.count,
    };
  }

  return result;
}

export async function upsertEpisodeLog(
  logInput: {
    id?: string;
    anilist_id: number;
    episode_number: number;
    rating: number | null;
    liked: boolean;
    review_text?: string | null;
    has_spoilers?: boolean;
    watched_date?: string;
  },
  animeMedia?: AniListAnime,
  episodeTitle?: string,
  thumbnail?: string
): Promise<EpisodeLog> {
  const currentUser = await getCurrentUser();
  if (!currentUser) throw new Error("You must be signed in to log anime.");
  const now = new Date().toISOString();
  const watchedDate = logInput.watched_date || todayLocal();

  const animeCacheData: AnimeCache | undefined = animeMedia
    ? {
        anilist_id: logInput.anilist_id,
        title_en: animeMedia.title?.english || null,
        title_romaji: animeMedia.title?.romaji || "Anime",
        cover_url: animeMedia.coverImage?.large || null,
        banner_url: animeMedia.bannerImage || null,
        format: animeMedia.format || "TV",
        episodes: animeMedia.episodes || null,
        season_year: animeMedia.seasonYear || null,
        genres: animeMedia.genres || [],
        cached_avg_rating: animeMedia.averageScore ? animeMedia.averageScore / 20 : null,
      }
    : undefined;

  const newEpLog: EpisodeLog = {
    id: logInput.id || crypto.randomUUID(),
    user_id: currentUser.id,
    anilist_id: logInput.anilist_id,
    episode_number: logInput.episode_number,
    rating: logInput.rating,
    liked: logInput.liked,
    review_text: logInput.review_text?.trim() || null,
    has_spoilers: !!logInput.has_spoilers,
    watched_date: watchedDate,
    created_at: now,
    episode_title: episodeTitle || `Episode ${logInput.episode_number}`,
    thumbnail: thumbnail || null,
    anime: animeCacheData,
    user: currentUser,
  };

  const supabase = createClient();
  if (supabase) {
    if (animeCacheData) {
      await upsertAnimeCacheSafe(supabase, [{ ...animeCacheData, updated_at: now }]);
    }

    const payload = {
      user_id: currentUser.id,
      anilist_id: logInput.anilist_id,
      episode_number: logInput.episode_number,
      rating: logInput.rating,
      liked: logInput.liked,
      review_text: logInput.review_text?.trim() || null,
      has_spoilers: !!logInput.has_spoilers,
      watched_date: watchedDate,
    };

    let existingId = logInput.id;
    if (!existingId) {
      const { data: existingRow, error: lookupError } = await supabase
        .from("episode_logs")
        .select("id")
        .eq("user_id", currentUser.id)
        .eq("anilist_id", logInput.anilist_id)
        .eq("episode_number", logInput.episode_number)
        .maybeSingle();
      if (lookupError) throw new Error(lookupError.message);
      existingId = existingRow?.id;
    }

    const { data: dbLog, error } = existingId
      ? await supabase
          .from("episode_logs")
          .update(payload)
          .eq("id", existingId)
          .select()
          .single()
      : await supabase
          .from("episode_logs")
          .insert(payload)
          .select()
          .single();

    if (error) throw new Error(error.message);
    if (dbLog) {
      newEpLog.id = dbLog.id;
    }
  } else {
    // Save to local storage when Supabase is not configured
    const currentEpLogs = getStoredEpisodeLogs();
    const existingIndex = currentEpLogs.findIndex(
      (l) =>
        l.anilist_id === logInput.anilist_id &&
        l.episode_number === logInput.episode_number &&
        l.user_id === currentUser.id
    );

    if (existingIndex >= 0) {
      const existing = currentEpLogs[existingIndex];
      const preservedId = logInput.id || existing.id;
      currentEpLogs[existingIndex] = {
        ...existing,
        ...newEpLog,
        id: preservedId,
        created_at: existing.created_at,
        anime: animeCacheData || existing.anime,
      };
      newEpLog.id = preservedId;
    } else {
      currentEpLogs.unshift(newEpLog);
    }
    setStoredEpisodeLogs(currentEpLogs);
  }

  // AUTOMATIC SYNC WITH SERIES WATCH_LOGS:
  // "Saving an episode log should also automatically update episodes_watched in the user's watch_logs row for that series if episode_number is higher than their current count."
  try {
    const existingSeriesLog = await getAnimeUserLog(logInput.anilist_id, currentUser.id);
    const totalEpisodes = animeMedia?.episodes || 0;
    const isNowCompleted = totalEpisodes > 0 && logInput.episode_number >= totalEpisodes;

    if (!existingSeriesLog) {
      // Create initial series log
      await upsertWatchLog(
        {
          anilist_id: logInput.anilist_id,
          status: isNowCompleted ? "completed" : "watching",
          episodes_watched: logInput.episode_number,
          rating: null,
          liked: false,
          rewatch: false,
          watched_date: watchedDate,
        },
        animeMedia
      );
    } else if (existingSeriesLog.episodes_watched < logInput.episode_number) {
      // Update episodes_watched
      await upsertWatchLog(
        {
          id: existingSeriesLog.id,
          anilist_id: logInput.anilist_id,
          status: isNowCompleted
            ? "completed"
            : existingSeriesLog.status === "plan_to_watch"
            ? "watching"
            : existingSeriesLog.status,
          episodes_watched: logInput.episode_number,
          rating: existingSeriesLog.rating,
          liked: existingSeriesLog.liked,
          rewatch: existingSeriesLog.rewatch,
          review_text: existingSeriesLog.review_text,
          has_spoilers: existingSeriesLog.has_spoilers,
          watched_date: watchedDate,
        },
        animeMedia
      );
    }
  } catch (err) {
    console.warn("Failed auto-syncing episode progress to watch_logs:", err);
  }

  return newEpLog;
}

export async function deleteEpisodeLog(logId: string): Promise<boolean> {
  const supabase = createClient();
  if (supabase) {
    const { error } = await supabase.from("episode_logs").delete().eq("id", logId);
    if (error) throw new Error(error.message);
    return true;
  }

  const logs = getStoredEpisodeLogs().filter((l) => l.id !== logId);
  setStoredEpisodeLogs(logs);
  return true;
}

// ------------------------------------------------------------------------------
// Unified Activity Feed Item (Series Logs + Episode Logs)
// ------------------------------------------------------------------------------

export interface UnifiedActivityItem {
  id: string;
  type: "series" | "episode";
  user: Profile | null;
  anime: AnimeCache | null;
  anilist_id: number;
  rating: number | null;
  liked: boolean;
  review_text: string | null;
  has_spoilers: boolean;
  watched_date: string;
  created_at: string;
  // Specific to series
  status?: WatchStatus;
  episodes_watched?: number;
  rewatch?: boolean;
  // Specific to episode
  episode_number?: number;
  episode_title?: string | null;
  thumbnail?: string | null;
}

// Built-in cache dictionary for known anime to prevent missing images in feed
export const KNOWN_ANIME_MAP: Record<number, AnimeCache> = {
  16498: {
    anilist_id: 16498,
    title_en: "Attack on Titan",
    title_romaji: "Shingeki no Kyojin",
    cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-73IhOXpJZiMF.jpg",
    banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/16498-8jpFfEkQXulz.jpg",
    format: "TV",
    episodes: 25,
    season_year: 2013,
    genres: ["Action", "Drama", "Fantasy"],
    cached_avg_rating: 4.8,
  },
  9253: {
    anilist_id: 9253,
    title_en: "Steins;Gate",
    title_romaji: "Steins;Gate",
    cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx9253-7pdcVzQSkKxT.jpg",
    banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/9253-73nNfg8qXn2T.jpg",
    format: "TV",
    episodes: 24,
    season_year: 2011,
    genres: ["Drama", "Psychological", "Sci-Fi", "Thriller"],
    cached_avg_rating: 4.9,
  },
  21519: {
    anilist_id: 21519,
    title_en: "Your Name.",
    title_romaji: "Kimi no Na wa.",
    cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx21519-90AlqgKnrn6f.jpg",
    banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/21519-74o2aWf21jF6.jpg",
    format: "MOVIE",
    episodes: 1,
    season_year: 2016,
    genres: ["Drama", "Romance", "Supernatural"],
    cached_avg_rating: 4.6,
  },
  11061: {
    anilist_id: 11061,
    title_en: "Hunter x Hunter (2011)",
    title_romaji: "HUNTER×HUNTER (2011)",
    cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx11061-n9CbtN9pTfZf.png",
    banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/11061-fF3ZJg2XJ4c1.jpg",
    format: "TV",
    episodes: 148,
    season_year: 2011,
    genres: ["Action", "Adventure", "Fantasy"],
    cached_avg_rating: 4.9,
  },
  2904: {
    anilist_id: 2904,
    title_en: "Code Geass: Lelouch of the Rebellion",
    title_romaji: "Code Geass: Hangyaku no Lelouch",
    cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx2904-4b5p73K279U3.jpg",
    banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/2904-a9Y4aBf4K4Q3.jpg",
    format: "TV",
    episodes: 25,
    season_year: 2006,
    genres: ["Action", "Drama", "Mecha", "Sci-Fi"],
    cached_avg_rating: 4.7,
  },
  1535: {
    anilist_id: 1535,
    title_en: "Death Note",
    title_romaji: "DEATH NOTE",
    cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx1535-4rPXHsbgomHf.jpg",
    banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/1535-xwhmbfzJzGgS.jpg",
    format: "TV",
    episodes: 37,
    season_year: 2006,
    genres: ["Mystery", "Psychological", "Supernatural", "Thriller"],
    cached_avg_rating: 4.7,
  },
  154587: {
    anilist_id: 154587,
    title_en: "Frieren: Beyond Journey's End",
    title_romaji: "Sousou no Frieren",
    cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx154587-n2bcsBxqdcEl.jpg",
    banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/154587-ivXNJr3APk6z.jpg",
    format: "TV",
    episodes: 28,
    season_year: 2023,
    genres: ["Adventure", "Drama", "Fantasy"],
    cached_avg_rating: 4.9,
  },
  113415: {
    anilist_id: 113415,
    title_en: "Jujutsu Kaisen",
    title_romaji: "Jujutsu Kaisen",
    cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx113415-bbBWj4pEFseh.jpg",
    banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/113415-jQGo78V04yec.jpg",
    format: "TV",
    episodes: 24,
    season_year: 2020,
    genres: ["Action", "Fantasy", "Supernatural"],
    cached_avg_rating: 4.7,
  },
  127230: {
    anilist_id: 127230,
    title_en: "Chainsaw Man",
    title_romaji: "Chainsaw Man",
    cover_url: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx127230-FloCoGoZOAOH.png",
    banner_url: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/127230-floC1248g2.jpg",
    format: "TV",
    episodes: 12,
    season_year: 2022,
    genres: ["Action", "Supernatural"],
    cached_avg_rating: 4.7,
  },
};

export async function getUnifiedActivityFeed(limit = 25): Promise<UnifiedActivityItem[]> {
  const [seriesLogs, episodeLogs] = await Promise.all([
    getWatchLogs(),
    getEpisodeLogs(),
  ]);

  const items: UnifiedActivityItem[] = [
    ...seriesLogs
      .filter((log) => log.status !== "plan_to_watch")
      .map((log) => ({
      id: log.id,
      type: "series" as const,
      user: log.user || null,
      anime: log.anime || null,
      anilist_id: log.anilist_id,
      rating: log.rating,
      liked: log.liked,
      review_text: log.review_text,
      has_spoilers: log.has_spoilers,
      watched_date: log.watched_date,
      created_at: log.created_at,
      status: log.status,
      episodes_watched: log.episodes_watched,
      rewatch: log.rewatch,
    })),
    ...episodeLogs.map((ep) => ({
      id: ep.id,
      type: "episode" as const,
      user: ep.user || null,
      anime: ep.anime || null,
      anilist_id: ep.anilist_id,
      rating: ep.rating,
      liked: ep.liked,
      review_text: ep.review_text,
      has_spoilers: ep.has_spoilers,
      watched_date: ep.watched_date,
      created_at: ep.created_at,
      episode_number: ep.episode_number,
      episode_title: ep.episode_title,
      thumbnail: ep.thumbnail,
    })),
  ];

  // Hydrate missing anime or cover_url
  for (const item of items) {
    if (!item.anime || !item.anime.cover_url) {
      const known = KNOWN_ANIME_MAP[item.anilist_id];
      if (known) {
        item.anime = { ...(item.anime || {}), ...known } as AnimeCache;
      }
    }
  }

  return items
    .sort((a, b) => new Date(b.watched_date).getTime() - new Date(a.watched_date).getTime())
    .slice(0, limit);
}

export async function getUserUnifiedDiary(userId: string): Promise<UnifiedActivityItem[]> {
  const [seriesLogs, episodeLogs] = await Promise.all([
    getWatchLogs({ userId }),
    getEpisodeLogs({ userId }),
  ]);

  const items: UnifiedActivityItem[] = [
    ...seriesLogs
      .filter((log) => log.status !== "plan_to_watch")
      .map((log) => ({
      id: log.id,
      type: "series" as const,
      user: log.user || null,
      anime: log.anime || null,
      anilist_id: log.anilist_id,
      rating: log.rating,
      liked: log.liked,
      review_text: log.review_text,
      has_spoilers: log.has_spoilers,
      watched_date: log.watched_date,
      created_at: log.created_at,
      status: log.status,
      episodes_watched: log.episodes_watched,
      rewatch: log.rewatch,
    })),
    ...episodeLogs.map((ep) => ({
      id: ep.id,
      type: "episode" as const,
      user: ep.user || null,
      anime: ep.anime || null,
      anilist_id: ep.anilist_id,
      rating: ep.rating,
      liked: ep.liked,
      review_text: ep.review_text,
      has_spoilers: ep.has_spoilers,
      watched_date: ep.watched_date,
      created_at: ep.created_at,
      episode_number: ep.episode_number,
      episode_title: ep.episode_title,
      thumbnail: ep.thumbnail,
    })),
  ];

  // Hydrate missing anime or cover_url
  for (const item of items) {
    if (!item.anime || !item.anime.cover_url) {
      const known = KNOWN_ANIME_MAP[item.anilist_id];
      if (known) {
        item.anime = { ...(item.anime || {}), ...known } as AnimeCache;
      }
    }
  }

  return items.sort(
    (a, b) => new Date(b.watched_date).getTime() - new Date(a.watched_date).getTime()
  );
}

export class UsernameCheckError extends Error {
  constructor(message = "Couldn't verify username availability. Please try again.") {
    super(message);
    this.name = "UsernameCheckError";
  }
}

export async function isUsernameAvailable(username: string, currentUserId: string): Promise<boolean> {
  const clean = username.trim().toLowerCase();
  if (!clean) return false;

  const reservedUsers = [
    { id: "00000000-0000-0000-0000-000000000001", username: "akira_cinema" },
    { id: "00000000-0000-0000-0000-000000000002", username: "celestial_sky" },
    { id: "00000000-0000-0000-0000-000000000003", username: "nen_scholar" },
  ];

  for (const ru of reservedUsers) {
    if (ru.id !== currentUserId && ru.username.toLowerCase() === clean) {
      return false;
    }
  }

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("aniviews_all_profiles");
      if (raw) {
        const list = JSON.parse(raw) as Profile[];
        for (const p of list) {
          if (p.id !== currentUserId && p.username?.toLowerCase() === clean) {
            return false;
          }
        }
      }
    } catch {}
  }

  const supabase = createClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username")
        .eq("username", clean);
      if (error) throw new Error(error.message);
      if (data && data.length > 0) {
        const taken = data.some((p) => p.id !== currentUserId);
        if (taken) return false;
      }
    } catch (e) {
      console.warn("Supabase username check:", e);
      throw new UsernameCheckError(
        e instanceof Error && e.message
          ? `Couldn't verify username availability: ${e.message}`
          : "Couldn't verify username availability. Please try again."
      );
    }
  }

  return true;
}

export async function updateProfile(updates: Partial<Profile>): Promise<Profile> {
  const current = await getCurrentUser();
  if (!current) throw new Error("You must be signed in to update your profile.");

  const newUsername = updates.username
    ? updates.username.trim().toLowerCase()
    : current.username;
  const usernameChanged = newUsername !== current.username.toLowerCase();

  if (updates.username && usernameChanged) {
    const available = await isUsernameAvailable(newUsername, current.id);
    if (!available) {
      throw new Error(`Username @${newUsername} is already taken by another archivist.`);
    }
  }

  const updated: Profile = {
    ...current,
    ...updates,
    username: newUsername,
  };

  const supabase = createClient();
  if (supabase) {
    let updatedAuthViaAdmin = false;

    if (usernameChanged) {
      const newEmail = `${newUsername}@aniviews.app`;
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      if (accessToken) {
        try {
          const res = await fetch("/api/profile/username", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ username: newUsername }),
          });
          const payload = (await res.json().catch(() => ({}))) as {
            updatedViaAdmin?: boolean;
            error?: string;
          };
          if (!res.ok) {
            throw new Error(payload.error || "Failed to update sign-in username.");
          }
          if (payload.updatedViaAdmin) {
            updatedAuthViaAdmin = true;
            await supabase.auth.refreshSession().catch(() => {});
          }
        } catch (err) {
          if (err instanceof Error && err.message !== "Failed to fetch") {
            throw err;
          }
        }
      }

      if (!updatedAuthViaAdmin) {
        const { data: authData, error: authError } = await supabase.auth.updateUser({
          email: newEmail,
          data: { username: newUsername },
        });
        if (authError) {
          throw new Error(authError.message);
        }
        if (authData.user?.email?.toLowerCase() !== newEmail) {
          throw new Error(
            "Username change requires email confirmation in Supabase, which would break sign-in. Configure SUPABASE_SERVICE_ROLE_KEY or disable email confirmation for email changes."
          );
        }
      }
    }

    const { error } = await supabase.from("profiles").upsert(updated);
    if (error) {
      if (usernameChanged) {
        // Roll back auth email/username if profile upsert fails
        const oldUsername = current.username.toLowerCase();
        const oldEmail = `${oldUsername}@aniviews.app`;
        if (updatedAuthViaAdmin) {
          const { data: sessionData } = await supabase.auth.getSession();
          const token = sessionData.session?.access_token;
          if (token) {
            await fetch("/api/profile/username", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ username: oldUsername }),
            }).catch(() => {});
          }
        } else {
          await supabase.auth
            .updateUser({
              email: oldEmail,
              data: { username: oldUsername },
            })
            .catch(() => {});
        }
      }
      throw new Error(error.message);
    }
  }

  setStoredProfile(updated);

  // Sync updated profile to logs, comments, and registry
  if (typeof window !== "undefined") {
    try {
      const currentLogs = getStoredLogs();
      let logsChanged = false;
      for (const log of currentLogs) {
        if (log.user_id === current.id) {
          log.user = updated;
          logsChanged = true;
        }
      }
      if (logsChanged) setStoredLogs(currentLogs);

      const currentEpLogs = getStoredEpisodeLogs();
      let epChanged = false;
      for (const ep of currentEpLogs) {
        if (ep.user_id === current.id) {
          ep.user = updated;
          epChanged = true;
        }
      }
      if (epChanged) setStoredEpisodeLogs(currentEpLogs);

      const currentComments = getStoredComments();
      let commentsChanged = false;
      for (const c of currentComments) {
        if (c.user_id === current.id) {
          c.user = updated;
          commentsChanged = true;
        }
      }
      if (commentsChanged) setStoredComments(currentComments);

      const allProfilesRaw = localStorage.getItem("aniviews_all_profiles");
      const allProfiles: Profile[] = allProfilesRaw ? JSON.parse(allProfilesRaw) : [];
      const idx = allProfiles.findIndex((p) => p.id === current.id);
      if (idx >= 0) {
        allProfiles[idx] = updated;
      } else {
        allProfiles.push(updated);
      }
      localStorage.setItem("aniviews_all_profiles", JSON.stringify(allProfiles));
    } catch (err) {
      console.warn("Failed syncing profile updates to related items:", err);
    }
  }

  return updated;
}

export async function getLists(userId?: string): Promise<CustomList[]> {
  const supabase = createClient();
  if (supabase) {
    let query = supabase
      .from("lists")
      .select(`
      *,
      user:profiles(id, username, avatar_url),
      items:list_items(*)
    `)
      .order("created_at", { ascending: false })
      .order("position", { referencedTable: "list_items", ascending: true });

    if (userId) query = query.eq("user_id", userId);

    const { data, error } = await query;
    if (error) {
      if (error.code === "PGRST205" || error.message.includes("schema cache")) {
        return [];
      }
      throw new Error(error.message);
    }

    const rawLists = (data ?? []) as CustomList[];
    const allItems = rawLists.flatMap((l) => l.items || []);
    const enrichedItems = await attachAnimeCache(supabase, allItems);
    const itemById = new Map(enrichedItems.map((it) => [it.id, it]));

    return rawLists.map((list) => {
      const items = (list.items || [])
        .map((it) => itemById.get(it.id) || it)
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      return {
        ...list,
        items,
        items_count: items.length,
        preview_covers: items
          .slice(0, 5)
          .map((item) => item.anime?.cover_url)
          .filter(Boolean) as string[],
      };
    });
  }

  let lists = getStoredLists();
  if (userId) {
    lists = lists.filter((l) => l.user_id === userId);
  }
  return lists;
}

export async function getListById(listId: string): Promise<CustomList | null> {
  const lists = await getLists();
  return lists.find((l) => l.id === listId) || null;
}

export async function saveList(listData: {
  id?: string;
  title: string;
  description: string;
  is_ranked: boolean;
  items: Array<{
    anilist_id: number;
    position: number;
    notes?: string;
    anime?: AnimeCache | null;
  }>;
}): Promise<CustomList> {
  const currentUser = await getCurrentUser();
  if (!currentUser) throw new Error("You must be signed in to save a list.");
  const isUpdate = Boolean(listData.id);
  const listId = listData.id || crypto.randomUUID();
  const now = new Date().toISOString();

  const previewCovers = listData.items
    .slice(0, 5)
    .map((item) => item.anime?.cover_url)
    .filter(Boolean) as string[];

  const supabase = createClient();
  if (supabase) {
    let existingCreatedAt = now;
    const existingItemIdByAnilistId = new Map<number, string>();

    if (isUpdate) {
      const [{ data: existingList }, { data: existingItems }] = await Promise.all([
        supabase.from("lists").select("created_at").eq("id", listId).maybeSingle(),
        supabase.from("list_items").select("id, anilist_id").eq("list_id", listId),
      ]);
      if (existingList?.created_at) {
        existingCreatedAt = existingList.created_at;
      }
      for (const item of existingItems || []) {
        existingItemIdByAnilistId.set(item.anilist_id, item.id);
      }
    }

    const newList: CustomList = {
      id: listId,
      user_id: currentUser.id,
      title: listData.title,
      description: listData.description,
      is_ranked: listData.is_ranked,
      created_at: existingCreatedAt,
      items_count: listData.items.length,
      preview_covers: previewCovers,
      items: listData.items.map((item, index) => ({
        id: existingItemIdByAnilistId.get(item.anilist_id) || crypto.randomUUID(),
        list_id: listId,
        anilist_id: item.anilist_id,
        position: item.position ?? index + 1,
        notes: item.notes || "",
        anime: item.anime || null,
      })),
      user: currentUser,
    };

    const listPayload: {
      id: string;
      user_id: string;
      title: string;
      description: string;
      is_ranked: boolean;
      created_at?: string;
    } = {
      id: newList.id,
      user_id: currentUser.id,
      title: newList.title,
      description: newList.description,
      is_ranked: newList.is_ranked,
    };
    if (!isUpdate) {
      listPayload.created_at = now;
    }

    const { error: listError } = await supabase.from("lists").upsert(listPayload);
    if (listError) throw new Error(listError.message);

    if (isUpdate) {
      const keptAnilistIds = new Set((newList.items || []).map((item) => item.anilist_id));
      const removedIds = Array.from(existingItemIdByAnilistId.entries())
        .filter(([anilistId]) => !keptAnilistIds.has(anilistId))
        .map(([, id]) => id);

      if (removedIds.length > 0) {
        const { error: deleteError } = await supabase
          .from("list_items")
          .delete()
          .in("id", removedIds);
        if (deleteError) throw new Error(deleteError.message);
      }
    }

    if (newList.items && newList.items.length > 0) {
      const animeToCache = newList.items
        .map((item) => item.anime)
        .filter((a): a is AnimeCache => Boolean(a && a.anilist_id));
      if (animeToCache.length > 0) {
        await upsertAnimeCacheSafe(
          supabase,
          animeToCache.map((a) => ({ ...a, updated_at: now }))
        );
      }

      const { error: upsertItemsError } = await supabase.from("list_items").upsert(
        newList.items.map((item) => ({
          id: item.id,
          list_id: newList.id,
          anilist_id: item.anilist_id,
          position: item.position,
          notes: item.notes,
        })),
        { onConflict: "id" }
      );
      if (upsertItemsError) throw new Error(upsertItemsError.message);
    }

    return newList;
  }

  const storedLists = getStoredLists();
  const existingIdx = storedLists.findIndex((l) => l.id === listId);
  const existingLocal = existingIdx >= 0 ? storedLists[existingIdx] : null;
  const existingLocalItemIds = new Map<number, string>();
  for (const item of existingLocal?.items || []) {
    existingLocalItemIds.set(item.anilist_id, item.id);
  }

  const newList: CustomList = {
    id: listId,
    user_id: currentUser.id,
    title: listData.title,
    description: listData.description,
    is_ranked: listData.is_ranked,
    created_at: existingLocal?.created_at || now,
    items_count: listData.items.length,
    preview_covers: previewCovers,
    items: listData.items.map((item, index) => ({
      id: existingLocalItemIds.get(item.anilist_id) || crypto.randomUUID(),
      list_id: listId,
      anilist_id: item.anilist_id,
      position: item.position ?? index + 1,
      notes: item.notes || "",
      anime: item.anime || null,
    })),
    user: currentUser,
  };

  if (existingIdx >= 0) {
    storedLists[existingIdx] = newList;
  } else {
    storedLists.unshift(newList);
  }
  setStoredLists(storedLists);

  return newList;
}

export async function deleteList(listId: string): Promise<boolean> {
  const supabase = createClient();
  if (supabase) {
    const { error } = await supabase.from("lists").delete().eq("id", listId);
    if (error) throw new Error(error.message);
    return true;
  }

  const storedLists = getStoredLists().filter((l) => l.id !== listId);
  setStoredLists(storedLists);
  return true;
}

// Compute 10-bar rating histogram (0.5 to 5.0 in 0.5 increments)
export async function getCommunityRatingDistribution(
  anilistId: number,
  prefetchedLogs?: WatchLog[]
): Promise<{
  distribution: Array<{ rating: number; count: number; percentage: number }>;
  totalRatings: number;
  averageRating: number | null;
}> {
  const logs = prefetchedLogs ?? (await getWatchLogs({ anilistId }));
  const counts: Record<number, number> = {
    0.5: 0, 1.0: 0, 1.5: 0, 2.0: 0, 2.5: 0,
    3.0: 0, 3.5: 0, 4.0: 0, 4.5: 0, 5.0: 0,
  };

  let sum = 0;
  let totalWithRating = 0;

  for (const log of logs) {
    if (log.rating && counts[log.rating] !== undefined) {
      counts[log.rating] += 1;
      sum += log.rating;
      totalWithRating += 1;
    }
  }

  const ratingsOrder = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0];
  const maxCount = Math.max(...Object.values(counts), 1);

  const distribution = ratingsOrder.map((r) => ({
    rating: r,
    count: counts[r],
    percentage: Math.round((counts[r] / maxCount) * 100),
  }));

  return {
    distribution,
    totalRatings: totalWithRating,
    averageRating: totalWithRating > 0 ? Number((sum / totalWithRating).toFixed(1)) : null,
  };
}

export async function getLedgerTelemetry(): Promise<{
  totalLogs: number;
  positiveSentimentPercent: number | null;
} | null> {
  try {
    const logs = await getWatchLogs({});
    const rated = logs.filter((l) => l.rating !== null && l.rating !== undefined);
    const positive = rated.filter((l) => (l.rating || 0) >= 3.5);
    return {
      totalLogs: logs.length,
      positiveSentimentPercent:
        rated.length > 0 ? (positive.length / rated.length) * 100 : null,
    };
  } catch {
    return null;
  }
}

export function computeEpisodesWatched(
  logs: Array<{
    anilist_id: number;
    status?: string | null;
    episodes_watched?: number | null;
    rating?: number | null;
    anime?: { format?: string | null; episodes?: number | null } | null;
  }>,
  episodeLogs: Array<{
    anilist_id: number;
    episode_number: number;
  }>
): number {
  const seriesEpisodesByAnilistId = new Map<number, number>();

  for (const log of logs) {
    const isMovie = (log.anime?.format || "").toUpperCase() === "MOVIE";
    const eps = isMovie
      ? log.status === "completed" ||
        log.rating !== null ||
        (log.episodes_watched || 0) > 0
        ? 1
        : 0
      : Math.max(
          log.episodes_watched || 0,
          log.status === "completed" ? log.anime?.episodes || 0 : 0
        );

    const prev = seriesEpisodesByAnilistId.get(log.anilist_id) ?? 0;
    seriesEpisodesByAnilistId.set(log.anilist_id, Math.max(prev, eps));
  }

  const episodeOnlyByAnilistId = new Map<number, Set<number>>();
  for (const epLog of episodeLogs) {
    if (seriesEpisodesByAnilistId.has(epLog.anilist_id)) {
      continue;
    }
    let epSet = episodeOnlyByAnilistId.get(epLog.anilist_id);
    if (!epSet) {
      epSet = new Set<number>();
      episodeOnlyByAnilistId.set(epLog.anilist_id, epSet);
    }
    epSet.add(epLog.episode_number);
  }

  let total = 0;
  for (const count of seriesEpisodesByAnilistId.values()) {
    total += count;
  }
  for (const epSet of episodeOnlyByAnilistId.values()) {
    total += epSet.size;
  }

  return total;
}

export async function getUserStats(userId: string): Promise<{
  totalAnime: number;
  episodesWatched: number;
  listsCount: number;
  ratingDistribution: Array<{ rating: number; count: number }>;
}> {
  const logs = await getWatchLogs({ userId });
  const episodeLogs = await getEpisodeLogs({ userId });
  const lists = await getLists(userId);

  const episodesWatched = computeEpisodesWatched(logs, episodeLogs);
  const ratingCounts: Record<number, number> = {
    0.5: 0, 1.0: 0, 1.5: 0, 2.0: 0, 2.5: 0,
    3.0: 0, 3.5: 0, 4.0: 0, 4.5: 0, 5.0: 0,
  };

  for (const log of logs) {
    if (log.rating && ratingCounts[log.rating] !== undefined) {
      ratingCounts[log.rating] += 1;
    }
  }

  const distribution = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0].map((r) => ({
    rating: r,
    count: ratingCounts[r],
  }));

  return {
    totalAnime: logs.length,
    episodesWatched,
    listsCount: lists.length,
    ratingDistribution: distribution,
  };
}

// ------------------------------------------------------------------------------
// Review Thread Comments (X / Twitter Style)
// ------------------------------------------------------------------------------

export async function getReviewComments(reviewId: string): Promise<ReviewComment[]> {
  const supabase = createClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("review_comments")
      .select(`
        *,
        user:profiles(id, username, avatar_url, bio)
      `)
      .eq("review_id", reviewId)
      .order("created_at", { ascending: true });

    if (error) {
      if (error.code === "PGRST205" || error.message.includes("schema cache")) {
        return [];
      }
      throw new Error(error.message);
    }
    return (data ?? []) as ReviewComment[];
  }

  const comments = getStoredComments();
  return comments
    .filter((c) => c.review_id === reviewId)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

export async function addReviewComment(
  reviewId: string,
  commentText: string
): Promise<ReviewComment> {
  const currentUser = await getCurrentUser();
  if (!currentUser) throw new Error("You must be signed in to add a comment.");
  const now = new Date().toISOString();
  const newComment: ReviewComment = {
    id: crypto.randomUUID(),
    review_id: reviewId,
    user_id: currentUser.id,
    comment_text: commentText.trim(),
    created_at: now,
    user: currentUser,
  };

  const supabase = createClient();
  if (supabase) {
    const { data: dbComment, error } = await supabase
      .from("review_comments")
      .insert({
        id: newComment.id,
        review_id: reviewId,
        user_id: currentUser.id,
        comment_text: newComment.comment_text,
        created_at: now,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    if (dbComment) {
      newComment.id = dbComment.id;
    }
    return newComment;
  }

  const allComments = getStoredComments();
  allComments.push(newComment);
  setStoredComments(allComments);

  return newComment;
}

export async function deleteReviewComment(commentId: string): Promise<boolean> {
  const supabase = createClient();
  if (supabase) {
    const { error } = await supabase.from("review_comments").delete().eq("id", commentId);
    if (error) throw new Error(error.message);
    return true;
  }

  const comments = getStoredComments().filter((c) => c.id !== commentId);
  setStoredComments(comments);
  return true;
}

