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

interface JikanEpisode {
  mal_id: number;
  title?: string | null;
  title_romanji?: string | null;
  title_japanese?: string | null;
  aired?: string | null;
  filler?: boolean;
  recap?: boolean;
}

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

function generateFallbackEpisodes(
  anilistId: number,
  totalEpisodes: number
): CachedEpisodeRow[] {
  const count = Math.max(0, totalEpisodes);
  return Array.from({ length: count }, (_, idx) => ({
    anilist_id: anilistId,
    episode_number: idx + 1,
    title: `Episode ${idx + 1}`,
    title_japanese: null,
    aired: null,
    filler: false,
    recap: false,
  }));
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
  const idMalParam = searchParams.get("idMal");
  const episodesParam = searchParams.get("episodes");

  const supabase = getSupabaseServerClient();

  // 1. Check Supabase episode_cache first
  if (supabase) {
    try {
      const { data: cachedRows, error: cacheError } = await supabase
        .from("episode_cache")
        .select(
          "anilist_id, episode_number, title, title_japanese, aired, filler, recap"
        )
        .eq("anilist_id", anilistId)
        .order("episode_number", { ascending: true });

      if (!cacheError && cachedRows && cachedRows.length > 0) {
        return NextResponse.json({ episodes: cachedRows, cached: true });
      }
    } catch (err) {
      console.warn("episode_cache lookup failed:", err);
    }
  }

  // 2. Resolve idMal and total episodes if not provided in query params
  let idMal = idMalParam ? parseInt(idMalParam, 10) : null;
  let totalEpisodes = episodesParam ? parseInt(episodesParam, 10) : 0;

  if (!idMal || Number.isNaN(idMal)) {
    const anime = await getAnimeById(anilistId);
    idMal = anime?.idMal ?? null;
    if (!totalEpisodes && anime?.episodes) {
      totalEpisodes = anime.episodes;
    }
  }

  // 3. Fetch all pages from Jikan if idMal is available
  const fetchedEpisodes: CachedEpisodeRow[] = [];

  if (idMal && !Number.isNaN(idMal)) {
    let page = 1;
    let hasNextPage = true;

    while (hasNextPage) {
      try {
        const res = await fetch(
          `https://api.jikan.moe/v4/anime/${idMal}/episodes?page=${page}`,
          { next: { revalidate: 3600 } }
        );

        if (!res.ok) {
          console.warn(
            `Jikan API returned ${res.status} for idMal=${idMal} page=${page}`
          );
          break;
        }

        const json = await res.json();
        const data: JikanEpisode[] = Array.isArray(json?.data) ? json.data : [];

        for (const ep of data) {
          if (!ep.mal_id) continue;
          const title =
            ep.title?.trim() ||
            ep.title_romanji?.trim() ||
            `Episode ${ep.mal_id}`;

          fetchedEpisodes.push({
            anilist_id: anilistId,
            episode_number: ep.mal_id,
            title,
            title_japanese: ep.title_japanese?.trim() || null,
            aired: ep.aired || null,
            filler: Boolean(ep.filler),
            recap: Boolean(ep.recap),
          });
        }

        hasNextPage = Boolean(json?.pagination?.has_next_page);
        if (hasNextPage) {
          page += 1;
          // Respect Jikan's 3 requests/sec rate limit
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      } catch (err) {
        console.warn(`Jikan fetch failed on page ${page}:`, err);
        break;
      }
    }
  }

  // 4. Upsert into Supabase episode_cache if we got episodes from Jikan
  if (fetchedEpisodes.length > 0) {
    if (supabase) {
      try {
        const { error: upsertError } = await supabase
          .from("episode_cache")
          .upsert(fetchedEpisodes, {
            onConflict: "anilist_id,episode_number",
          });

        if (upsertError) {
          console.warn("episode_cache upsert failed:", upsertError.message);
        }
      } catch (err) {
        console.warn("episode_cache upsert exception:", err);
      }
    }

    return NextResponse.json({ episodes: fetchedEpisodes, cached: false });
  }

  // 5. Fallback numbered placeholders if idMal is null or Jikan returned empty
  const fallback = generateFallbackEpisodes(anilistId, totalEpisodes);
  return NextResponse.json({ episodes: fallback, cached: false, fallback: true });
}
