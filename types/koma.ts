export type WatchStatus = 'watching' | 'completed' | 'plan_to_watch' | 'on_hold' | 'dropped';

export interface Profile {
  id: string;
  username: string;
  avatar_url?: string | null;
  bio?: string | null;
  four_favorites?: number[];
  created_at?: string;
}

export interface AnimeCache {
  anilist_id: number;
  title_en: string | null;
  title_romaji: string;
  cover_url: string | null;
  banner_url: string | null;
  format: string | null;
  episodes: number | null;
  season_year: number | null;
  genres: string[];
  cached_avg_rating: number | null;
  updated_at?: string;
}

export interface WatchLog {
  id: string;
  user_id: string;
  anilist_id: number;
  status: WatchStatus;
  episodes_watched: number;
  rating: number | null; // 0.5 to 5.0
  liked: boolean;
  rewatch: boolean;
  review_text: string | null;
  has_spoilers: boolean;
  watched_date: string;
  created_at: string;
  // Joined fields for display
  anime?: AnimeCache | null;
  user?: Profile | null;
}

export interface EpisodeLog {
  id: string;
  user_id: string;
  anilist_id: number;
  episode_number: number;
  rating: number | null; // 0.5 to 5.0
  liked: boolean;
  review_text: string | null;
  has_spoilers: boolean;
  watched_date: string;
  created_at: string;
  // Joined fields for display
  anime?: AnimeCache | null;
  user?: Profile | null;
  episode_title?: string | null;
  thumbnail?: string | null;
}

export interface ReviewComment {
  id: string;
  review_id: string;
  user_id: string;
  comment_text: string;
  created_at: string;
  user?: Profile | null;
}

export interface CustomList {
  id: string;
  user_id: string;
  title: string;
  description: string;
  is_ranked: boolean;
  created_at: string;
  items_count?: number;
  preview_covers?: string[];
  items?: ListItem[];
  user?: Profile;
}

export interface ListItem {
  id: string;
  list_id: string;
  anilist_id: number;
  position: number;
  notes: string | null;
  created_at?: string;
  anime?: AnimeCache | null;
}

export interface Follow {
  follower_id: string;
  following_id: string;
  created_at: string;
}

export interface StreamingEpisode {
  title: string;
  thumbnail?: string | null;
  url?: string | null;
  site?: string | null;
}

export interface AniListAnime {
  id: number;
  idMal?: number | null;
  title: {
    romaji: string;
    english: string | null;
    native?: string | null;
  };
  coverImage: {
    extraLarge: string;
    large: string;
    medium?: string;
    color?: string | null;
  };
  bannerImage: string | null;
  format: string;
  episodes: number | null;
  duration?: number | null;
  status?: string;
  season?: string;
  seasonYear: number | null;
  genres: string[];
  averageScore: number | null; // 0-100
  popularity?: number;
  description: string | null;
  streamingEpisodes?: StreamingEpisode[];
  studios?: {
    nodes: Array<{ id: number; name: string }>;
  };
  stats?: {
    scoreDistribution: Array<{ score: number; amount: number }>;
  };
  relations?: {
    edges: Array<{
      relationType: string;
      node: {
        id: number;
        title: {
          romaji: string;
          english: string | null;
        };
        coverImage: {
          large: string;
          medium: string;
        };
        format: string;
        type: string;
        episodes?: number | null;
        seasonYear?: number | null;
      };
    }>;
  };
}
