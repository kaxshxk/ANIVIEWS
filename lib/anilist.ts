import { AniListAnime } from "@/types/koma";
import { createClient } from "./supabase/client";

const ANILIST_API_URL = process.env.NEXT_PUBLIC_ANILIST_API_URL || "https://graphql.anilist.co";

// In-memory cache for fast lookups and rate limit protection
const memoryCache = new Map<string, { timestamp: number; data: unknown }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export async function fetchAniList<T = unknown>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const cacheKey = JSON.stringify({ query, variables });
  const cached = memoryCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data as T;
  }

  const response = await fetch(ANILIST_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("AniList API Error:", response.status, errorText);
    throw new Error(`AniList API responded with status ${response.status}`);
  }

  const json = await response.json();
  if (json.errors) {
    console.error("AniList GraphQL errors:", json.errors);
    throw new Error(json.errors[0]?.message || "AniList GraphQL error");
  }

  memoryCache.set(cacheKey, { timestamp: Date.now(), data: json.data });
  return json.data as T;
}

export function getCurrentSeasonAndYear(): { season: "WINTER" | "SPRING" | "SUMMER" | "FALL"; year: number } {
  const now = new Date();
  const month = now.getMonth(); // 0 to 11
  const year = now.getFullYear();

  if (month === 11 || month <= 1) {
    return { season: "WINTER", year: month === 11 ? year + 1 : year };
  } else if (month <= 4) {
    return { season: "SPRING", year };
  } else if (month <= 7) {
    return { season: "SUMMER", year };
  } else {
    return { season: "FALL", year };
  }
}

const MEDIA_FRAGMENT = `
  id
  idMal
  title {
    romaji
    english
    native
  }
  coverImage {
    extraLarge
    large
    medium
    color
  }
  bannerImage
  format
  episodes
  duration
  status
  season
  seasonYear
  genres
  averageScore
  popularity
  description(asHtml: false)
`;

export async function getTrendingNow(page = 1, perPage = 12): Promise<AniListAnime[]> {
  const query = `
    query ($page: Int, $perPage: Int) {
      Page (page: $page, perPage: $perPage) {
        media (type: ANIME, sort: TRENDING_DESC) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `;

  const data = await fetchAniList<{ Page: { media: AniListAnime[] } }>(query, { page, perPage });
  return data.Page.media;
}

export async function getPopularThisSeason(page = 1, perPage = 12): Promise<AniListAnime[]> {
  const { season, year } = getCurrentSeasonAndYear();
  const query = `
    query ($season: MediaSeason, $seasonYear: Int, $page: Int, $perPage: Int) {
      Page (page: $page, perPage: $perPage) {
        media (type: ANIME, season: $season, seasonYear: $seasonYear, sort: POPULARITY_DESC) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `;

  const data = await fetchAniList<{ Page: { media: AniListAnime[] } }>(query, {
    season,
    seasonYear: year,
    page,
    perPage,
  });
  return data.Page.media;
}

export async function searchAnime(params: {
  query?: string;
  format?: string;
  genre?: string;
  seasonYear?: number;
  sort?: string;
  page?: number;
  perPage?: number;
}): Promise<{ media: AniListAnime[]; pageInfo?: { total: number; hasNextPage: boolean } }> {
  const {
    query: search,
    format,
    genre,
    seasonYear,
    sort = "POPULARITY_DESC",
    page = 1,
    perPage = 20,
  } = params;

  const gqlQuery = `
    query ($search: String, $format: MediaFormat, $genre: String, $seasonYear: Int, $sort: [MediaSort], $page: Int, $perPage: Int) {
      Page (page: $page, perPage: $perPage) {
        pageInfo {
          total
          hasNextPage
        }
        media (type: ANIME, search: $search, format: $format, genre: $genre, seasonYear: $seasonYear, sort: $sort) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `;

  const variables: Record<string, unknown> = {
    page,
    perPage,
    sort: sort ? [sort] : ["POPULARITY_DESC"],
  };

  if (search && search.trim()) variables.search = search.trim();
  if (format && format !== "ALL") variables.format = format;
  if (genre && genre !== "ALL") variables.genre = genre;
  if (seasonYear && !isNaN(seasonYear)) variables.seasonYear = seasonYear;

  const data = await fetchAniList<{ Page: { media: AniListAnime[]; pageInfo: { total: number; hasNextPage: boolean } } }>(
    gqlQuery,
    variables
  );

  const anilistMedia = data.Page.media || [];

  if (search && search.trim() && process.env.NEXT_PUBLIC_TMDB_API_KEY) {
    try {
      const tmdbRes = await fetch(
        `https://api.themoviedb.org/3/search/tv?api_key=${process.env.NEXT_PUBLIC_TMDB_API_KEY}&query=${encodeURIComponent(search.trim())}`
      );
      if (tmdbRes.ok) {
        const tmdbJson = await tmdbRes.json();
        const existingTitles = new Set(
          anilistMedia.flatMap((m) =>
            [m.title.romaji, m.title.english]
              .filter(Boolean)
              .map((t) => t!.trim().toLowerCase())
          )
        );
        const tmdbResults = (tmdbJson?.results || []) as Array<{
          id: number;
          name?: string;
          original_name?: string;
          overview?: string;
          poster_path?: string | null;
          backdrop_path?: string | null;
          first_air_date?: string;
          genre_ids?: number[];
          vote_average?: number;
        }>;

        const mappedTmdb: AniListAnime[] = tmdbResults
          .filter((item) => {
            if (!Array.isArray(item.genre_ids) || !item.genre_ids.includes(16)) {
              return false;
            }
            const name = (item.name || item.original_name || "").trim().toLowerCase();
            return name && !existingTitles.has(name);
          })
          .map((item) => {
            const title = item.name || item.original_name || "Unknown";
            const poster = item.poster_path
              ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
              : "";
            const year = item.first_air_date
              ? parseInt(item.first_air_date.slice(0, 4), 10) || null
              : null;
            return {
              id: -item.id,
              title: {
                romaji: item.original_name || title,
                english: title,
                native: item.original_name || undefined,
              },
              coverImage: {
                extraLarge: poster,
                large: poster,
                medium: poster,
              },
              bannerImage: item.backdrop_path
                ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}`
                : null,
              description: item.overview || null,
              format: "TV",
              status: "FINISHED",
              episodes: null,
              duration: null,
              seasonYear: year,
              genres: ["Animation"],
              averageScore: item.vote_average ? Math.round(item.vote_average * 10) : null,
            };
          });

        return {
          media: [...anilistMedia, ...mappedTmdb],
          pageInfo: data.Page.pageInfo,
        };
      }
    } catch (err) {
      console.warn("TMDB search fallback failed:", err);
    }
  }

  return {
    media: anilistMedia,
    pageInfo: data.Page.pageInfo,
  };
}

export async function getAnimeById(
  id: number
): Promise<
  (AniListAnime & { nextAiringEpisode?: { episode?: number | null } | null }) | null
> {
  if (id < 0) {
    const tmdbApiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
    if (!tmdbApiKey) return null;
    try {
      const tmdbRes = await fetch(
        `https://api.themoviedb.org/3/tv/${Math.abs(id)}?api_key=${tmdbApiKey}`
      );
      if (!tmdbRes.ok) return null;
      const item = await tmdbRes.json();
      const title = item.name || item.original_name || "Unknown";
      const poster = item.poster_path
        ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
        : "";
      const year = item.first_air_date
        ? parseInt(item.first_air_date.slice(0, 4), 10) || null
        : null;

      const mapped: AniListAnime = {
        id,
        title: {
          romaji: item.original_name || title,
          english: title,
          native: item.original_name || undefined,
        },
        coverImage: {
          extraLarge: poster,
          large: poster,
          medium: poster,
        },
        bannerImage: item.backdrop_path
          ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}`
          : null,
        description: item.overview || null,
        format: "TV",
        status: item.status || "FINISHED",
        episodes: item.number_of_episodes || null,
        duration:
          Array.isArray(item.episode_run_time) && item.episode_run_time.length > 0
            ? item.episode_run_time[0]
            : null,
        seasonYear: year,
        genres: Array.isArray(item.genres)
          ? item.genres.map((g: { name: string }) => g.name)
          : ["Animation"],
        averageScore: item.vote_average ? Math.round(item.vote_average * 10) : null,
      };

      const supabase = createClient();
      if (supabase) {
        await supabase.from("anime_cache").upsert(
          {
            anilist_id: id,
            title_romaji: mapped.title.romaji,
            title_en: mapped.title.english || null,
            cover_url: poster || null,
            format: mapped.format || "TV",
            season_year: year || null,
            episodes: mapped.episodes || null,
          },
          { onConflict: "anilist_id" }
        );
      }

      return mapped;
    } catch (err) {
      console.error("Error fetching TMDB anime by id:", id, err);
      return null;
    }
  }
  const query = `
    query ($id: Int) {
      Media (id: $id, type: ANIME) {
        ${MEDIA_FRAGMENT}
        nextAiringEpisode {
          episode
        }
        streamingEpisodes {
          title
          thumbnail
          url
          site
        }
        studios (isMain: true) {
          nodes {
            id
            name
          }
        }
        stats {
          scoreDistribution {
            score
            amount
          }
        }
        relations {
          edges {
            relationType(version: 2)
            node {
              id
              title {
                romaji
                english
              }
              coverImage {
                large
                medium
              }
              format
              type
              episodes
              seasonYear
            }
          }
        }
      }
    }
  `;

  try {
    const data = await fetchAniList<{ Media: AniListAnime }>(query, { id });
    return data.Media;
  } catch (err) {
    console.error("Error fetching anime by id:", id, err);
    return null;
  }
}

export async function getAnimeByIds(ids: number[]): Promise<AniListAnime[]> {
  if (!ids || ids.length === 0) return [];

  const positiveIds = Array.from(new Set(ids.filter((id) => id > 0)));
  const negativeIds = Array.from(new Set(ids.filter((id) => id < 0)));
  const byId = new Map<number, AniListAnime>();

  if (positiveIds.length > 0) {
    const query = `
      query ($ids: [Int]) {
        Page (page: 1, perPage: 50) {
          media (id_in: $ids, type: ANIME) {
            ${MEDIA_FRAGMENT}
          }
        }
      }
    `;

    try {
      const data = await fetchAniList<{ Page: { media: AniListAnime[] } }>(query, {
        ids: positiveIds,
      });
      for (const media of data.Page.media || []) {
        byId.set(media.id, media);
      }
    } catch (err) {
      console.error("Error fetching anime by ids:", positiveIds, err);
    }
  }

  if (negativeIds.length > 0) {
    const tmdbResults = await Promise.all(
      negativeIds.map((id) => getAnimeById(id).catch(() => null))
    );
    for (const media of tmdbResults) {
      if (media) {
        byId.set(media.id, media);
      }
    }
  }

  return ids
    .map((id) => byId.get(id))
    .filter((media): media is AniListAnime => Boolean(media));
}

export async function getAnimeByMalIds(malIds: number[]): Promise<Record<number, AniListAnime>> {
  const uniqueIds = Array.from(new Set(malIds.filter((id) => id > 0)));
  const result: Record<number, AniListAnime> = {};
  if (uniqueIds.length === 0) return result;

  const BATCH_SIZE = 25;
  for (let i = 0; i < uniqueIds.length; i += BATCH_SIZE) {
    const batch = uniqueIds.slice(i, i + BATCH_SIZE);
    const query = `
      query ($idMalIn: [Int]) {
        Page(page: 1, perPage: 25) {
          media(idMal_in: $idMalIn, type: ANIME) {
            id
            idMal
            title { romaji english native }
            coverImage { large extraLarge }
            bannerImage
            format
            episodes
            seasonYear
            genres
            averageScore
            description
          }
        }
      }
    `;
    try {
      const data = await fetchAniList<{ Page: { media: AniListAnime[] } }>(query, {
        idMalIn: batch,
      });
      for (const media of data?.Page?.media || []) {
        if (media && media.id && media.idMal) {
          result[media.idMal] = media;
        }
      }
    } catch (err) {
      console.warn("Error mapping MAL IDs batch:", err);
    }
  }

  return result;
}

export interface AniListUserEntry {
  mediaId: number;
  status: string;
  score: number;
  progress: number;
  repeat: number;
  updatedAt: number;
  notes?: string;
  media: {
    id: number;
    title: { romaji: string; english: string | null };
    coverImage: { large: string };
    episodes: number | null;
    format: string;
    seasonYear: number | null;
  };
}

export async function fetchAniListUserList(username: string): Promise<AniListUserEntry[]> {
  const query = `
    query ($userName: String) {
      MediaListCollection (userName: $userName, type: ANIME) {
        lists {
          name
          isCustomList
          entries {
            mediaId
            status
            score(format: POINT_10_DECIMAL)
            progress
            repeat
            updatedAt
            notes
            media {
              id
              title {
                romaji
                english
              }
              coverImage {
                large
              }
              episodes
              format
              seasonYear
            }
          }
        }
      }
    }
  `;

  const data = await fetchAniList<{
    MediaListCollection: {
      lists: Array<{
        name: string;
        isCustomList: boolean;
        entries: AniListUserEntry[];
      }>;
    };
  }>(query, { userName: username });

  const entries: AniListUserEntry[] = [];
  const seenIds = new Set<number>();

  if (data?.MediaListCollection?.lists) {
    for (const list of data.MediaListCollection.lists) {
      if (list.entries) {
        for (const entry of list.entries) {
          if (!seenIds.has(entry.mediaId)) {
            seenIds.add(entry.mediaId);
            entries.push(entry);
          }
        }
      }
    }
  }

  return entries;
}

export const ANIME_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Ecchi",
  "Fantasy",
  "Horror",
  "Mahou Shoujo",
  "Mecha",
  "Music",
  "Mystery",
  "Psychological",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Sports",
  "Supernatural",
  "Thriller",
];

export const ANIME_FORMATS = [
  { label: "All Formats", value: "ALL" },
  { label: "TV Show", value: "TV" },
  { label: "Movie", value: "MOVIE" },
  { label: "TV Short", value: "TV_SHORT" },
  { label: "OVA", value: "OVA" },
  { label: "ONA", value: "ONA" },
  { label: "Special", value: "SPECIAL" },
];

export interface SeriesSegment {
  id: number;
  label: string;
  kind: "ARC" | "SEASON";
  fullTitle: string;
  episodes: number | null;
  seasonYear: number | null;
  format: string;
  coverUrl?: string;
  isCurrent: boolean;
}

interface MinimalChainNode {
  id: number;
  title: { romaji: string; english: string | null };
  coverImage?: { large?: string };
  format: string;
  type: string;
  episodes: number | null;
  seasonYear: number | null;
  relations?: {
    edges: Array<{
      relationType: string;
      node: {
        id: number;
        format: string;
        type: string;
      };
    }>;
  };
}

const SERIES_FORMATS = new Set(["TV", "TV_SHORT", "ONA", "SPECIAL", "MOVIE"]);

function deriveSegmentLabel(
  fullTitle: string,
  format: string,
  baseRootTitle: string,
  currentSeasonNum: number
): { label: string; kind: "ARC" | "SEASON"; nextSeasonNum: number } {
  const title = fullTitle.trim();
  const fmt = (format || "").toUpperCase();

  if (fmt === "MOVIE") {
    return { label: "Movie", kind: "SEASON", nextSeasonNum: currentSeasonNum };
  }

  // Check if title specifies an Arc explicitly
  const arcColonMatch = title.match(/:\s*([^:]*\bArc\b.*)$/i);
  if (arcColonMatch) {
    return { label: arcColonMatch[1].trim(), kind: "ARC", nextSeasonNum: currentSeasonNum };
  }

  // Match "Final Season" with optional Part N or Special N
  if (/Final\s+Season/i.test(title)) {
    const partMatch = title.match(/\bPart\s*(\d+)\b/i);
    const specialMatch = title.match(/\bSpecial\s*(\d+)\b/i);
    const nextSeason = Math.max(1, currentSeasonNum);
    if (partMatch) {
      return { label: `Final Season Part ${partMatch[1]}`, kind: "SEASON", nextSeasonNum: nextSeason };
    }
    if (specialMatch) {
      return { label: `Final Season Special ${specialMatch[1]}`, kind: "SEASON", nextSeasonNum: nextSeason };
    }
    return { label: "Final Season", kind: "SEASON", nextSeasonNum: nextSeason };
  }

  // Match explicit "Season X (Part Y)" or "Xth Season (Part Y)" anywhere in title
  const seasonNumMatch = title.match(/\bSeason\s*(\d+)(?:\s*Part\s*(\d+))?/i);
  if (seasonNumMatch) {
    const sNum = parseInt(seasonNumMatch[1], 10);
    const pNum = seasonNumMatch[2];
    return {
      label: pNum ? `Season ${sNum} Part ${pNum}` : `Season ${sNum}`,
      kind: "SEASON",
      nextSeasonNum: sNum,
    };
  }

  const ordinalSeasonMatch = title.match(/\b(\d+)(?:st|nd|rd|th)\s+Season(?:\s*Part\s*(\d+))?/i);
  if (ordinalSeasonMatch) {
    const sNum = parseInt(ordinalSeasonMatch[1], 10);
    const pNum = ordinalSeasonMatch[2];
    return {
      label: pNum ? `Season ${sNum} Part ${pNum}` : `Season ${sNum}`,
      kind: "SEASON",
      nextSeasonNum: sNum,
    };
  }

  // Match standalone "Part Y" (without an explicit Season) -> format as "Season X Part Y"
  const partOnlyMatch = title.match(/\bPart\s*(\d+)\b/i);
  if (partOnlyMatch) {
    const partNum = partOnlyMatch[1];
    const seasonNum = Math.max(1, currentSeasonNum);
    return { label: `Season ${seasonNum} Part ${partNum}`, kind: "SEASON", nextSeasonNum: seasonNum };
  }

  // Strip shared prefix from baseRootTitle if present to isolate arc/season suffix
  const cleanBase = baseRootTitle.split(":")[0].trim();
  if (cleanBase && title.toLowerCase().startsWith(cleanBase.toLowerCase()) && title.length > cleanBase.length) {
    const suffix = title.slice(cleanBase.length).replace(/^[:\s\-–—]+/, "").trim();
    if (/\bArc\b/i.test(suffix) || /-hen\b/i.test(suffix)) {
      return { label: suffix, kind: "ARC", nextSeasonNum: currentSeasonNum };
    }
    if (suffix.length > 0 && suffix.length <= 48 && fmt === "SPECIAL") {
      return { label: suffix, kind: "SEASON", nextSeasonNum: currentSeasonNum };
    }
  }

  // Match explicit "... Arc" suffix
  const arcWordsMatch = title.match(/([A-Za-z0-9'’\-\s]{2,45}\bArc)\b/i);
  if (arcWordsMatch) {
    return { label: arcWordsMatch[1].trim(), kind: "ARC", nextSeasonNum: currentSeasonNum };
  }

  if (fmt === "SPECIAL") {
    return { label: "Special", kind: "SEASON", nextSeasonNum: currentSeasonNum };
  }

  const seasonNum = currentSeasonNum + 1;
  return { label: `Season ${seasonNum}`, kind: "SEASON", nextSeasonNum: seasonNum };
}

export async function getSeriesSegments(currentAnime: AniListAnime): Promise<SeriesSegment[]> {
  if ((currentAnime.format || "").toUpperCase() === "MOVIE") {
    return [];
  }

  if (currentAnime.id < 0) {
    const tmdbApiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
    if (!tmdbApiKey) return [];
    try {
      const tmdbRes = await fetch(
        `https://api.themoviedb.org/3/tv/${Math.abs(currentAnime.id)}?api_key=${tmdbApiKey}`
      );
      if (!tmdbRes.ok) return [];
      const show = await tmdbRes.json();
      const seasons = Array.isArray(show?.seasons)
        ? show.seasons
            .filter((s: { season_number?: number }) => typeof s.season_number === "number" && s.season_number > 0)
            .sort((a: { season_number: number }, b: { season_number: number }) => a.season_number - b.season_number)
        : [];
      return seasons.map((s: { season_number: number; name?: string; episode_count?: number; poster_path?: string | null }) => ({
        id: currentAnime.id,
        label: `Season ${s.season_number}`,
        fullTitle: s.name || `Season ${s.season_number}`,
        kind: "SEASON" as const,
        episodes: s.episode_count || null,
        seasonYear: null,
        coverUrl: s.poster_path
          ? `https://image.tmdb.org/t/p/w500${s.poster_path}`
          : currentAnime.coverImage.large,
        isCurrent: s.season_number === 1,
      }));
    } catch {
      return [];
    }
  }

  const cacheKey = `series_segments_${currentAnime.id}`;
  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    const segs = cached.data as SeriesSegment[];
    return segs.map((s) => ({ ...s, isCurrent: s.id === currentAnime.id }));
  }

  const CHAIN_QUERY = `
    query ($id: Int) {
      Media (id: $id, type: ANIME) {
        id
        title { romaji english }
        coverImage { large }
        format
        type
        episodes
        seasonYear
        relations {
          edges {
            relationType(version: 2)
            node {
              id
              format
              type
            }
          }
        }
      }
    }
  `;

  const nodesMap = new Map<number, MinimalChainNode>();
  const prequelTo = new Map<number, number>();
  const sequelTo = new Map<number, number>();

  nodesMap.set(currentAnime.id, {
    id: currentAnime.id,
    title: { romaji: currentAnime.title.romaji, english: currentAnime.title.english },
    coverImage: { large: currentAnime.coverImage.large },
    format: currentAnime.format,
    type: "ANIME",
    episodes: currentAnime.episodes,
    seasonYear: currentAnime.seasonYear,
    relations: currentAnime.relations
      ? {
          edges: currentAnime.relations.edges.map((e) => ({
            relationType: e.relationType,
            node: { id: e.node.id, format: e.node.format, type: e.node.type },
          })),
        }
      : undefined,
  });

  const queue: number[] = [currentAnime.id];
  const visited = new Set<number>([currentAnime.id]);

  while (queue.length > 0 && nodesMap.size < 12) {
    const id = queue.shift()!;
    let node = nodesMap.get(id);

    if (!node) {
      try {
        const res = await fetchAniList<{ Media: MinimalChainNode }>(CHAIN_QUERY, { id });
        if (res?.Media) {
          node = res.Media;
          nodesMap.set(id, node);
        }
      } catch {
        continue;
      }
    }

    if (!node?.relations?.edges) continue;

    for (const edge of node.relations.edges) {
      if (edge.node.type !== "ANIME") continue;
      if (edge.relationType !== "PREQUEL" && edge.relationType !== "SEQUEL") continue;

      if (edge.relationType === "SEQUEL") {
        prequelTo.set(id, edge.node.id);
        sequelTo.set(edge.node.id, id);
      } else if (edge.relationType === "PREQUEL") {
        sequelTo.set(id, edge.node.id);
        prequelTo.set(edge.node.id, id);
      }

      if (!visited.has(edge.node.id) && nodesMap.size + queue.length < 12) {
        visited.add(edge.node.id);
        queue.push(edge.node.id);
      }
    }
  }

  let headId = currentAnime.id;
  const walkGuard = new Set<number>();
  while (sequelTo.has(headId) && !walkGuard.has(headId)) {
    walkGuard.add(headId);
    const prev = sequelTo.get(headId)!;
    if (nodesMap.has(prev)) {
      headId = prev;
    } else {
      break;
    }
  }

  const isTvSeries = (currentAnime.format || "").toUpperCase() === "TV";
  const isAllowedFormat = (fmt?: string | null) => {
    const upper = (fmt || "").toUpperCase();
    if (isTvSeries) return upper === "TV" || upper === "TV_SHORT";
    return SERIES_FORMATS.has(upper);
  };

  const orderedNodes: MinimalChainNode[] = [];
  const added = new Set<number>();
  let curr: number | undefined = headId;
  while (curr && !added.has(curr)) {
    added.add(curr);
    const n = nodesMap.get(curr);
    if (n && isAllowedFormat(n.format)) {
      orderedNodes.push(n);
    }
    curr = prequelTo.get(curr);
  }

  for (const n of nodesMap.values()) {
    if (!added.has(n.id) && isAllowedFormat(n.format)) {
      added.add(n.id);
      orderedNodes.push(n);
    }
  }

  if (orderedNodes.length === 0) {
    return [];
  }

  const mainRootNode =
    orderedNodes.find((n) => ["TV", "TV_SHORT", "ONA"].includes((n.format || "").toUpperCase())) ||
    orderedNodes[0];
  const rootTitle = mainRootNode.title.english || mainRootNode.title.romaji;
  let currentSeasonNum = 0;
  const segments: SeriesSegment[] = orderedNodes.map((node) => {
    const fullTitle = node.title.english || node.title.romaji;
    const { label, kind, nextSeasonNum } = deriveSegmentLabel(
      fullTitle,
      node.format,
      rootTitle,
      currentSeasonNum
    );
    currentSeasonNum = nextSeasonNum;
    return {
      id: node.id,
      label,
      kind,
      fullTitle,
      episodes: node.episodes,
      seasonYear: node.seasonYear,
      format: node.format,
      coverUrl: node.coverImage?.large,
      isCurrent: node.id === currentAnime.id,
    };
  });

  memoryCache.set(cacheKey, { timestamp: Date.now(), data: segments });
  return segments;
}

export interface EpisodeMetadata {
  number: number;
  title: string;
  thumbnail?: string | null;
  url?: string | null;
  site?: string | null;
  aired?: string | null;
  filler?: boolean;
  recap?: boolean;
}

function parseStreamingEpisodeInfo(rawTitle: string | undefined, fallbackIdx: number): { num: number; cleanTitle: string } {
  if (!rawTitle) return { num: fallbackIdx + 1, cleanTitle: `Episode ${fallbackIdx + 1}` };
  const match = rawTitle.match(/^(?:Episode|Ep\.?)\s*(\d+(?:\.\d+)?)\s*(?:[-–—:]\s*(.+))?$/i);
  if (match) {
    const parsed = Number(match[1]);
    if (!Number.isInteger(parsed)) {
      return { num: -1, cleanTitle: rawTitle.trim() };
    }
    const rest = (match[2] || "").trim();
    return {
      num: parsed,
      cleanTitle: rest || `Episode ${parsed}`,
    };
  }
  return { num: fallbackIdx + 1, cleanTitle: rawTitle.trim() };
}

export async function getSeriesEpisodesMetadata(anime: AniListAnime): Promise<Record<number, EpisodeMetadata>> {
  const result: Record<number, EpisodeMetadata> = {};
  if ((anime.format || "").toUpperCase() === "MOVIE") {
    return result;
  }

  // 1. Seed from AniList streamingEpisodes
  (anime.streamingEpisodes || []).forEach((ep, idx) => {
    const { num, cleanTitle } = parseStreamingEpisodeInfo(ep.title, idx);
    if (num <= 0) return;
    result[num] = {
      number: num,
      title: cleanTitle,
      thumbnail: ep.thumbnail,
      url: ep.url,
      site: ep.site,
    };
  });

  // 2. Fetch real episode names from internal /api/anime/[anilistId]/episodes route
  try {
    const serverSiteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
    if (typeof window === "undefined" && !serverSiteUrl && process.env.NODE_ENV !== "development") {
      return result;
    }
    const baseUrl =
      typeof window === "undefined"
        ? serverSiteUrl || "http://localhost:3000"
        : "";
    const params = new URLSearchParams();
    if (anime.idMal) params.set("idMal", String(anime.idMal));
    if (anime.episodes) params.set("episodes", String(anime.episodes));
    const query = params.toString();
    const res = await fetch(
      `${baseUrl}/api/anime/${anime.id}/episodes${query ? `?${query}` : ""}`
    );

    if (res.ok) {
      const json = await res.json();
      const episodes: Array<{
        episode_number: number;
        title?: string;
        aired?: string | null;
        filler?: boolean;
        recap?: boolean;
      }> = Array.isArray(json?.episodes) ? json.episodes : [];

      for (const ep of episodes) {
        const epNum = ep.episode_number;
        if (!epNum) continue;
        const existing = result[epNum];
        const realTitle = ep.title?.trim();
        const existingIsGeneric =
          !existing?.title || /^Episode\s+\d+$/i.test(existing.title);

        result[epNum] = {
          number: epNum,
          title:
            existingIsGeneric && realTitle
              ? realTitle
              : existing?.title || realTitle || `Episode ${epNum}`,
          thumbnail: existing?.thumbnail,
          url: existing?.url,
          site: existing?.site,
          aired: ep.aired || null,
          filler: ep.filler,
          recap: ep.recap,
        };
      }
    }
  } catch (err) {
    console.warn("Episode metadata fetch skipped:", err);
  }

  return result;
}
