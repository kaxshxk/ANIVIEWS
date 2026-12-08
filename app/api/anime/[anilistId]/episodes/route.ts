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

function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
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
    return { num: Math.floor(Number(match[1])), cleanTitle: match[2].trim() };
  }
  const numOnly = rawTitle.match(/^Episode\s+(\d+(?:\.\d+)?)$/i);
  if (numOnly) {
    const n = Math.floor(Number(numOnly[1]));
    return { num: n, cleanTitle: `Episode ${n}` };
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

  const start = Math.max(1, airedCount + 1);
  for (let ep = start; ep <= totalEpisodes; ep++) {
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
  idMal: number | null,
  title: string | null
): Promise<string | null> {
  if (idMal && !Number.isNaN(idMal)) {
    try {
      const mappingUrl = `https://kitsu.app/api/edge/mappings?filter[externalSite]=myanimelist/anime&filter[externalId]=${idMal}&include=item`;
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
      console.warn("Kitsu mapping lookup failed:", err);
    }
  }

  if (title) {
    try {
      const searchUrl = `https://kitsu.app/api/edge/anime?filter[text]=${encodeURIComponent(
        title
      )}`;
      const res = await fetch(searchUrl, {
        headers: KITSU_HEADERS,
        next: { revalidate: 3600 },
      });
      if (res.ok) {
        const json = await res.json();
        const firstId = json?.data?.[0]?.id;
        if (firstId) {
          return String(firstId);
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

  if (Number.isNaN(anilistId) || anilistId <= 0) {
    return NextResponse.json({ error: "Invalid anilistId" }, { status: 400 });
  }

  const searchParams = request.nextUrl.searchParams;
  const refresh = searchParams.get("refresh") === "true";
  const idMalParam = searchParams.get("idMal");
  const episodesParam = searchParams.get("episodes");

  const supabase = getSupabaseServerClient();
  const anime = await getAnimeById(anilistId);

  const isReleasing = anime?.status === "RELEASING";
  const airedCount = anime?.nextAiringEpisode?.episode
    ? Math.max(0, anime.nextAiringEpisode.episode - 1)
    : 0;
  const totalEpisodes =
    (episodesParam ? parseInt(episodesParam, 10) : 0) || anime?.episodes || 0;

  // 1. Check Supabase episode_cache first unless ?refresh=true or RELEASING cache is stale
  if (supabase && !refresh) {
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
  const idMal =
    (idMalParam ? parseInt(idMalParam, 10) : null) ?? anime?.idMal ?? null;
  const animeTitle =
    anime?.title?.english || anime?.title?.romaji || anime?.title?.native || null;
  const kitsuId = await resolveKitsuId(idMal, animeTitle);

  if (kitsuId) {
    let offset = 0;
    const limit = 20;
    let hasNext = true;

    while (hasNext) {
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
  if (supabase && realEpisodes.length > 0) {
    try {
      const { error: upsertError } = await supabase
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
  if (supabase && effectiveEpisodeCount > 0) {
    try {
      const { data: cachedAnime } = await supabase
        .from("anime_cache")
        .select("episodes")
        .eq("id", anilistId)
        .maybeSingle();

      if (cachedAnime && effectiveEpisodeCount > (cachedAnime.episodes || 0)) {
        await supabase
          .from("anime_cache")
          .update({ episodes: effectiveEpisodeCount })
          .eq("id", anilistId);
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
