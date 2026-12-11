import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAnimeById } from "@/lib/anilist";

export interface CachedEpisodeRow {
  anilist_id: number;
  episode_number: number;
  title: string;
  title_japanese: string | null;
  aired: string | null;
  filler: boolean;
  recap: boolean;
}

interface KitsuEpisodeAttributes {
  number?: number | null;
  canonicalTitle?: string | null;
  titles?: {
    en?: string | null;
    en_us?: string | null;
    en_jp?: string | null;
    ja_jp?: string | null;
  } | null;
  airdate?: string | null;
}

interface KitsuEpisodeResource {
  id: string;
  attributes?: KitsuEpisodeAttributes;
}

const KITSU_HEADERS = {
  Accept: "application/vnd.api+json",
  "Content-Type": "application/vnd.api+json",
};

function getSupabaseServerClient(requireServiceRole = false) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = requireServiceRole
    ? process.env.SUPABASE_SERVICE_ROLE_KEY
    : process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key || url.includes("your-project-id")) {
    return null;
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

function parseStreamingEpisodeTitle(
  rawTitle: string,
  fallbackIdx: number
): { num: number; cleanTitle: string } {
  const match = rawTitle.match(/^Episode\s+(\d+(?:\.\d+)?)\s*[-:]\s*(.+)$/i);
  if (match) {
    const parsed = Number(match[1]);
    if (!Number.isInteger(parsed)) {
      return { num: -1, cleanTitle: match[2].trim() };
    }
    return { num: parsed, cleanTitle: match[2].trim() };
  }
  const numOnly = rawTitle.match(/^Episode\s+(\d+(?:\.\d+)?)$/i);
  if (numOnly) {
    const parsed = Number(numOnly[1]);
    if (!Number.isInteger(parsed)) {
      return { num: -1, cleanTitle: rawTitle.trim() };
    }
    return { num: parsed, cleanTitle: `Episode ${parsed}` };
  }
  return { num: fallbackIdx + 1, cleanTitle: rawTitle.trim() };
}

function padRemainingEpisodes(
  anilistId: number,
  rows: CachedEpisodeRow[],
  airedCount: number,
  totalEpisodes: number
): CachedEpisodeRow[] {
  const byNum = new Map<number, CachedEpisodeRow>();
  for (const row of rows) {
    byNum.set(row.episode_number, row);
  }

  // Fill every missing episode from 1..limit; for releasing shows (0 < airedCount < totalEpisodes),
  // cap at airedCount so we don't invent unaired episodes.
  const limit =
    airedCount > 0 && airedCount < totalEpisodes ? airedCount : totalEpisodes;
  for (let ep = 1; ep <= limit; ep++) {
    if (!byNum.has(ep)) {
      byNum.set(ep, {
        anilist_id: anilistId,
        episode_number: ep,
        title: `Episode ${ep}`,
        title_japanese: null,
        aired: null,
        filler: false,
        recap: false,
      });
    }
  }

  return Array.from(byNum.values()).sort(
    (a, b) => a.episode_number - b.episode_number
  );
}

async function resolveKitsuId(
  anilistId: number,
  idMal: number | null,
  anime: Awaited<ReturnType<typeof getAnimeById>>
): Promise<string | null> {
  // 1. Try exact external mappings first (AniList ID, then MAL ID)
  const mappingLookups: Array<{ site: string; id: number }> = [
    { site: "anilist/anime", id: anilistId },
  ];
  if (idMal && !Number.isNaN(idMal)) {
    mappingLookups.push({ site: "myanimelist/anime", id: idMal });
  }

  for (const { site, id } of mappingLookups) {
    try {
      const mappingUrl = `https://kitsu.app/api/edge/mappings?filter[externalSite]=${encodeURIComponent(
        site
      )}&filter[externalId]=${id}&include=item`;
      const res = await fetch(mappingUrl, {
        headers: KITSU_HEADERS,
        next: { revalidate: 3600 },
      });
      if (res.ok) {
        const json = await res.json();
        const itemId =
          json?.data?.[0]?.relationships?.item?.data?.id ||
          json?.included?.[0]?.id;
        if (itemId) {
          return String(itemId);
        }
      }
    } catch (err) {
      console.warn(`Kitsu ${site} mapping lookup failed:`, err);
    }
  }

  // 2. Fallback to title search, but validate against seasonYear & episodeCount
  //    so Season 2 never accidentally matches Season 1.
  const title =
    anime?.title?.english || anime?.title?.romaji || anime?.title?.native || null;
  if (title) {
    try {
      const searchUrl = `https://kitsu.app/api/edge/anime?filter[text]=${encodeURIComponent(
        title
      )}&page[limit]=10`;
      const res = await fetch(searchUrl, {
        headers: KITSU_HEADERS,
        next: { revalidate: 3600 },
      });
      if (res.ok) {
        const json = await res.json();
        const candidates: Array<{
          id: string;
          attributes?: {
            startDate?: string | null;
            episodeCount?: number | null;
            canonicalTitle?: string | null;
            titles?: { en?: string; en_jp?: string; en_us?: string };
          };
        }> = Array.isArray(json?.data) ? json.data : [];

        const targetYear = anime?.seasonYear ?? null;
        const targetEps = anime?.episodes ?? null;
        const normTitle = title.trim().toLowerCase();

        let bestId: string | null = null;
        let bestScore = -1;

        for (const c of candidates) {
          const attrs = c.attributes || {};
          const startYear = attrs.startDate
            ? parseInt(attrs.startDate.slice(0, 4), 10)
            : null;

          // If we know the seasonYear and the candidate's year differs by > 1, skip it
          if (targetYear && startYear && Math.abs(startYear - targetYear) > 1) {
            continue;
          }

          let score = 0;
          if (targetYear && startYear === targetYear) score += 4;
          if (targetEps && attrs.episodeCount === targetEps) score += 3;

          const candidateTitles = [
            attrs.canonicalTitle,
            attrs.titles?.en,
            attrs.titles?.en_us,
            attrs.titles?.en_jp,
          ]
            .filter(Boolean)
            .map((t) => t!.trim().toLowerCase());

          if (candidateTitles.includes(normTitle)) score += 5;
          else if (candidateTitles.some((t) => t.includes(normTitle) || normTitle.includes(t))) {
            score += 2;
          }

          if (score > bestScore) {
            bestScore = score;
            bestId = String(c.id);
          }
        }

        if (bestId && bestScore > 0) {
          return bestId;
        }
      }
    } catch (err) {
      console.warn("Kitsu title search failed:", err);
    }
  }

  return null;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ anilistId: string }> }
) {
  const { anilistId: rawId } = await context.params;
  const anilistId = parseInt(rawId, 10);

  if (Number.isNaN(anilistId) || anilistId === 0) {
    return NextResponse.json({ error: "Invalid anilistId" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  const anime = await getAnimeById(anilistId);

  const isReleasing = anime?.status === "RELEASING";
  const airedCount = anime?.nextAiringEpisode?.episode
    ? Math.max(0, anime.nextAiringEpisode.episode - 1)
    : 0;
  const totalEpisodes = anime?.episodes || 0;

  // 1. Check Supabase episode_cache first unless RELEASING cache is stale
  if (supabase) {
    try {
      const { data: cachedRows, error: cacheError } = await supabase
        .from("episode_cache")
        .select(
          "anilist_id, episode_number, title, title_japanese, aired, filler, recap"
        )
        .eq("anilist_id", anilistId)
        .order("episode_number", { ascending: true });

      const isStaleReleasing =
        isReleasing && (cachedRows?.length ?? 0) < airedCount;

      if (!cacheError && cachedRows && cachedRows.length > 0 && !isStaleReleasing) {
        const maxFetchedEpisodeNumber = cachedRows.reduce(
          (max, row) => Math.max(max, row.episode_number || 0),
          0
        );
        const effectiveEpisodeCount = Math.max(
          totalEpisodes || 0,
          airedCount,
          maxFetchedEpisodeNumber,
          1
        );
        const episodes = padRemainingEpisodes(
          anilistId,
          cachedRows,
          airedCount,
          effectiveEpisodeCount
        );
        return NextResponse.json({ episodes, cached: true });
      }
    } catch (err) {
      console.warn("episode_cache lookup failed:", err);
    }
  }

  if (anilistId < 0) {
    try {
      const tmdbId = Math.abs(anilistId);
      const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
      if (!apiKey) {
        return NextResponse.json({ episodes: [], cached: false });
      }
      const showRes = await fetch(
        `https://api.themoviedb.org/3/tv/${tmdbId}?api_key=${apiKey}`,
        { next: { revalidate: 3600 } }
      );
      if (!showRes.ok) {
        return NextResponse.json({ episodes: [], cached: false });
      }
      const showJson = await showRes.json();
      const seasonNumbers: number[] = Array.isArray(showJson?.seasons)
        ? showJson.seasons
            .map((s: { season_number?: number }) => s.season_number)
            .filter((n: unknown): n is number => typeof n === "number" && n > 0)
            .sort((a: number, b: number) => a - b)
        : [];

      const seasonPayloads = await Promise.all(
        seasonNumbers.map(async (s) => {
          const sRes = await fetch(
            `https://api.themoviedb.org/3/tv/${tmdbId}/season/${s}?api_key=${apiKey}`,
            { next: { revalidate: 3600 } }
          );
          if (!sRes.ok) return [];
          const sJson = await sRes.json();
          return Array.isArray(sJson?.episodes) ? sJson.episodes : [];
        })
      );

      // episode_cache is keyed by (anilist_id, episode_number), so we assign a
      // sequential global episode_number across seasons and prefix multi-season titles with SxEy.
      let flatIndex = 0;
      const multiSeason = seasonNumbers.length > 1;
      const tmdbEpisodes: CachedEpisodeRow[] = seasonPayloads.flatMap(
        (seasonEps, idx) => {
          const seasonNum = seasonNumbers[idx];
          return (
            seasonEps as Array<{
              episode_number?: number;
              name?: string | null;
              air_date?: string | null;
            }>
          ).map((ep, epIdx) => {
            flatIndex += 1;
            const epInSeason = ep.episode_number ?? epIdx + 1;
            const baseTitle = ep.name?.trim() || `Episode ${epInSeason}`;
            return {
              anilist_id: anilistId,
              episode_number: flatIndex,
              title: multiSeason ? `S${seasonNum}E${epInSeason} · ${baseTitle}` : baseTitle,
              title_japanese: null,
              aired: ep.air_date || null,
              filler: false,
              recap: false,
            };
          });
        }
      );

      const adminSupabase = getSupabaseServerClient(true);
      if (adminSupabase && tmdbEpisodes.length > 0) {
        await adminSupabase
          .from("episode_cache")
          .upsert(tmdbEpisodes, { onConflict: "anilist_id,episode_number" });
      }

      return NextResponse.json({ episodes: tmdbEpisodes, cached: false });
    } catch (err) {
      console.error("TMDB episodes fetch failed:", err);
      return NextResponse.json({ episodes: [], cached: false });
    }
  }

  // 2. Seed from AniList streamingEpisodes
  const mergedByEp = new Map<number, CachedEpisodeRow>();
  (anime?.streamingEpisodes || []).forEach((ep, idx) => {
    const { num, cleanTitle } = parseStreamingEpisodeTitle(ep.title, idx);
    if (num <= 0) return;
    mergedByEp.set(num, {
      anilist_id: anilistId,
      episode_number: num,
      title: cleanTitle,
      title_japanese: null,
      aired: null,
      filler: false,
      recap: false,
    });
  });

  // 3. Resolve kitsuId and paginate Kitsu episodes
  const idMal = anime?.idMal ?? null;
  const kitsuId = await resolveKitsuId(anilistId, idMal, anime);

  if (kitsuId) {
    let offset = 0;
    const limit = 20;
    let hasNext = true;
    let pageCount = 0;
    const MAX_KITSU_PAGES = 10;
    const startTime = Date.now();
    const MAX_KITSU_MS = 5000;

    while (hasNext && pageCount < MAX_KITSU_PAGES && Date.now() - startTime < MAX_KITSU_MS) {
      pageCount++;
      try {
        const url = `https://kitsu.app/api/edge/anime/${kitsuId}/episodes?page[limit]=${limit}&page[offset]=${offset}&sort=number`;
        const res = await fetch(url, {
          headers: KITSU_HEADERS,
          next: { revalidate: 3600 },
        });

        if (!res.ok) {
          console.warn(
            `Kitsu API returned ${res.status} for kitsuId=${kitsuId} offset=${offset}`
          );
          break;
        }

        const json = await res.json();
        const data: KitsuEpisodeResource[] = Array.isArray(json?.data)
          ? json.data
          : [];

        for (const ep of data) {
          const attrs = ep.attributes;
          const epNum = attrs?.number;
          if (!epNum || epNum <= 0) continue;

          const kitsuTitle =
            attrs?.canonicalTitle?.trim() ||
            attrs?.titles?.en_us?.trim() ||
            attrs?.titles?.en?.trim() ||
            attrs?.titles?.en_jp?.trim() ||
            `Episode ${epNum}`;

          const existing = mergedByEp.get(epNum);
          const kitsuIsGeneric = /^Episode\s+\d+$/i.test(kitsuTitle);

          mergedByEp.set(epNum, {
            anilist_id: anilistId,
            episode_number: epNum,
            title:
              existing && kitsuIsGeneric
                ? existing.title
                : !kitsuIsGeneric
                ? kitsuTitle
                : existing?.title || kitsuTitle,
            title_japanese: attrs?.titles?.ja_jp?.trim() || null,
            aired: attrs?.airdate || null,
            filler: false,
            recap: false,
          });
        }

        hasNext = Boolean(json?.links?.next);
        if (hasNext) {
          offset += limit;
        }
      } catch (err) {
        console.warn("Kitsu fetch error:", err);
        break;
      }
    }
  }

  const realEpisodes = Array.from(mergedByEp.values()).sort(
    (a, b) => a.episode_number - b.episode_number
  );

  const maxFetchedEpisodeNumber = realEpisodes.reduce(
    (max, row) => Math.max(max, row.episode_number || 0),
    0
  );
  const effectiveEpisodeCount = Math.max(
    totalEpisodes || 0,
    airedCount,
    maxFetchedEpisodeNumber,
    1
  );

  // 4. Upsert merged real episode titles into episode_cache (without empty placeholders)
  const supabaseAdmin = getSupabaseServerClient(true);
  if (supabaseAdmin && realEpisodes.length > 0) {
    try {
      const { error: upsertError } = await supabaseAdmin
        .from("episode_cache")
        .upsert(realEpisodes, {
          onConflict: "anilist_id,episode_number",
        });

      if (upsertError) {
        console.warn("episode_cache upsert failed:", upsertError);
      }
    } catch (err) {
      console.warn("episode_cache upsert error:", err);
    }
  }

  // 5. Update anime_cache.episodes when effectiveEpisodeCount exceeds cached count
  if (supabaseAdmin && effectiveEpisodeCount > 0) {
    try {
      const { data: cachedAnime } = await supabaseAdmin
        .from("anime_cache")
        .select("episodes")
        .eq("anilist_id", anilistId)
        .maybeSingle();

      if (cachedAnime && effectiveEpisodeCount > (cachedAnime.episodes || 0)) {
        await supabaseAdmin
          .from("anime_cache")
          .update({ episodes: effectiveEpisodeCount })
          .eq("anilist_id", anilistId);
      }
    } catch (err) {
      console.warn("anime_cache episodes update failed:", err);
    }
  }

  const episodesToReturn = padRemainingEpisodes(
    anilistId,
    realEpisodes,
    airedCount,
    effectiveEpisodeCount
  );

  return NextResponse.json({
    episodes: episodesToReturn,
    cached: false,
  });
}
