"use client";

import React, { Suspense, useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Star,
  Heart,
  Tv,
  Clock,
  Building,
  CheckCircle,
  Plus,
  ArrowRight,
  Film,
  Layers,
  MessageSquare,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
} from "lucide-react";
import {
  getAnimeById,
  getSeriesSegments,
  getSeriesEpisodesMetadata,
  SeriesSegment,
  EpisodeMetadata,
} from "@/lib/anilist";
import {
  getCommunityRatingDistribution,
  getWatchLogs,
  getAnimeUserLog,
  getEpisodeLogs,
  getAllEpisodesCommunityStats,
  getCurrentUser,
  getAuthenticatedUser,
  upsertWatchLog,
  deleteWatchLog,
} from "@/lib/koma-store";
import { HalfStarRating } from "@/components/HalfStarRating";
import { RatingHistogram } from "@/components/RatingHistogram";
import { LogModal } from "@/components/LogModal";
import { EpisodeLogModal } from "@/components/EpisodeLogModal";
import { SpoilerReviewText } from "@/components/SpoilerReviewText";
import { ReviewThread } from "@/components/ReviewThread";
import { AniListAnime, WatchLog, WatchStatus, EpisodeLog, Profile } from "@/types/koma";

function sanitizeSynopsisHtml(raw: string): string {
  return raw
    .replace(/<(?!\/?(?:br|i|b|em|strong|p)\b)[^>]*>/gi, "")
    .replace(/<(\/?)(br|i|b|em|strong|p)\b[^>]*>/gi, "<$1$2>");
}

function AnimeDetailContent({
  anilistId,
}: {
  anilistId: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tabParam = searchParams.get("tab");
  const initialTab = tabParam === "episodes" ? "episodes" : tabParam === "reviews" ? "reviews" : "overview";
  const [activeTab, setActiveTab] = useState<"overview" | "episodes" | "reviews">(initialTab);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);

  const [anime, setAnime] = useState<AniListAnime | null>(null);
  const [segments, setSegments] = useState<SeriesSegment[]>([]);
  const [episodesMeta, setEpisodesMeta] = useState<Record<number, EpisodeMetadata>>({});
  const [loading, setLoading] = useState(true);
  const [userLog, setUserLog] = useState<WatchLog | null>(null);
  const [communityReviews, setCommunityReviews] = useState<WatchLog[]>([]);
  const [userEpisodeLogs, setUserEpisodeLogs] = useState<Record<number, EpisodeLog>>({});
  const [episodesStats, setEpisodesStats] = useState<
    Record<number, { averageRating: number | null; totalRatings: number }>
  >({});

  const [ratingStats, setRatingStats] = useState<{
    distribution: Array<{ rating: number; count: number; percentage: number }>;
    totalRatings: number;
    averageRating: number | null;
  }>({
    distribution: [
      { rating: 0.5, count: 0, percentage: 0 },
      { rating: 1.0, count: 0, percentage: 0 },
      { rating: 1.5, count: 0, percentage: 0 },
      { rating: 2.0, count: 0, percentage: 0 },
      { rating: 2.5, count: 0, percentage: 0 },
      { rating: 3.0, count: 0, percentage: 0 },
      { rating: 3.5, count: 0, percentage: 0 },
      { rating: 4.0, count: 0, percentage: 0 },
      { rating: 4.5, count: 0, percentage: 0 },
      { rating: 5.0, count: 0, percentage: 0 },
    ],
    totalRatings: 0,
    averageRating: null,
  });

  const [isSeriesLogModalOpen, setIsSeriesLogModalOpen] = useState(false);
  const [selectedEpisodeForLog, setSelectedEpisodeForLog] = useState<{
    number: number;
    title?: string;
    thumbnail?: string;
  } | null>(null);

  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const isInWatchlist = userLog?.status === "plan_to_watch";

  const handleOpenSeriesLogModal = async () => {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      router.push("/login");
      return;
    }
    setIsSeriesLogModalOpen(true);
  };

  const handleStatusChange = async (nextStatus: WatchStatus) => {
    if (!anime) return;
    if (!currentUser) {
      window.dispatchEvent(new CustomEvent("koma:open-auth-modal"));
      return;
    }
    setWatchlistLoading(true);
    try {
      const updated = await upsertWatchLog(
        {
          id: userLog?.id,
          anilist_id: anilistId,
          status: nextStatus,
          episodes_watched:
            nextStatus === "completed"
              ? Math.max(userLog?.episodes_watched ?? 0, anime.episodes ?? 0)
              : userLog?.episodes_watched ?? 0,
          rating: userLog?.rating ?? null,
          liked: userLog?.liked ?? false,
          rewatch: userLog?.rewatch ?? false,
          review_text: userLog?.review_text ?? null,
          has_spoilers: userLog?.has_spoilers ?? false,
          watched_date: userLog?.watched_date,
        },
        anime
      );
      setUserLog(updated);
    } catch (err) {
      console.error("Failed to update watch status:", err);
    } finally {
      setWatchlistLoading(false);
    }
  };

  const handleToggleWatchlist = async () => {
    if (!anime) return;
    if (!currentUser) {
      window.dispatchEvent(new CustomEvent("koma:open-auth-modal"));
      return;
    }
    setWatchlistLoading(true);
    try {
      if (isInWatchlist && userLog) {
        const hasRatingOrReview =
          userLog.rating !== null || Boolean(userLog.review_text?.trim());
        if (hasRatingOrReview) {
          const fallbackStatus =
            anime.episodes && userLog.episodes_watched >= anime.episodes
              ? "completed"
              : userLog.episodes_watched > 0
              ? "watching"
              : "on_hold";
          const updated = await upsertWatchLog(
            {
              id: userLog.id,
              anilist_id: anilistId,
              status: fallbackStatus,
              episodes_watched: userLog.episodes_watched,
              rating: userLog.rating,
              liked: userLog.liked,
              rewatch: userLog.rewatch,
              review_text: userLog.review_text,
              has_spoilers: userLog.has_spoilers,
              watched_date: userLog.watched_date,
            },
            anime
          );
          setUserLog(updated);
        } else {
          await deleteWatchLog(userLog.id);
          setUserLog(null);
        }
      } else {
        const updated = await upsertWatchLog(
          {
            id: userLog?.id,
            anilist_id: anilistId,
            status: "plan_to_watch",
            episodes_watched: userLog?.episodes_watched ?? 0,
            rating: userLog?.rating ?? null,
            liked: userLog?.liked ?? false,
            rewatch: userLog?.rewatch ?? false,
            review_text: userLog?.review_text ?? null,
            has_spoilers: userLog?.has_spoilers ?? false,
            watched_date: userLog?.watched_date,
          },
          anime
        );
        setUserLog(updated);
      }
    } catch (err) {
      console.error("Failed to toggle watchlist:", err);
    } finally {
      setWatchlistLoading(false);
    }
  };

  useEffect(() => {
    const nextTab =
      tabParam === "episodes" ? "episodes" : tabParam === "reviews" ? "reviews" : "overview";
    const id = requestAnimationFrame(() => setActiveTab(nextTab));
    return () => cancelAnimationFrame(id);
  }, [tabParam]);

  const reloadData = async () => {
    if (!anilistId || isNaN(anilistId)) {
      setLoading(false);
      return;
    }

    const user = await getCurrentUser();
    setCurrentUser(user);

    getAnimeById(anilistId)
      .then((data) => {
        setAnime(data);
        setLoading(false);
        if (data && (data.format || "").toUpperCase() !== "MOVIE") {
          getSeriesSegments(data).then(setSegments);
          getSeriesEpisodesMetadata(data).then((baseMeta) => {
            setEpisodesMeta(baseMeta);
          });
        } else {
          setSegments([]);
          setEpisodesMeta({});
        }
      })
      .catch(() => setLoading(false));

    getAnimeUserLog(anilistId).then(setUserLog);
    getWatchLogs({ anilistId }).then((logs) => {
      setCommunityReviews(
        logs.filter(
          (l) =>
            l.status !== "plan_to_watch" &&
            (l.rating !== null || Boolean(l.review_text?.trim()))
        )
      );
      getCommunityRatingDistribution(anilistId, logs).then(setRatingStats);
    });
    getAllEpisodesCommunityStats(anilistId).then(setEpisodesStats);

    if (user?.id) {
      getEpisodeLogs({ anilistId, userId: user.id }).then((logs) => {
        const map: Record<number, EpisodeLog> = {};
        for (const l of logs) {
          map[l.episode_number] = l;
        }
        setUserEpisodeLogs(map);
      });
    } else {
      setUserEpisodeLogs({});
    }
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      reloadData();
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anilistId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#00F59B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!anime) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4 font-mono">
        <h1 className="text-xl font-bold text-white">404 // ANIMATION CUT NOT FOUND</h1>
        <p className="text-neutral-400 text-xs">Could not locate data for AniList identifier #{anilistId}.</p>
        <Link
          href="/search"
          className="inline-block px-4 py-2 bg-[#00F59B] text-black font-bold text-xs uppercase rounded-xl"
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  const titleEnglish = anime.title?.english;
  const titleRomaji = anime.title?.romaji || "Anime";
  const coverUrl = anime.coverImage?.extraLarge || anime.coverImage?.large;
  const studioName = anime.studios?.nodes?.[0]?.name;
  const isMovie = (anime.format || "").toUpperCase() === "MOVIE";
  const totalEpisodes = anime.episodes || 0;

  const effectiveDistribution =
    ratingStats.totalRatings > 0
      ? ratingStats.distribution
      : anime.stats?.scoreDistribution && anime.stats.scoreDistribution.length > 0
      ? [
          { rating: 0.5, count: anime.stats.scoreDistribution.find((s) => s.score <= 10)?.amount || 0 },
          { rating: 1.0, count: anime.stats.scoreDistribution.find((s) => s.score > 10 && s.score <= 20)?.amount || 0 },
          { rating: 1.5, count: anime.stats.scoreDistribution.find((s) => s.score > 20 && s.score <= 30)?.amount || 0 },
          { rating: 2.0, count: anime.stats.scoreDistribution.find((s) => s.score > 30 && s.score <= 40)?.amount || 0 },
          { rating: 2.5, count: anime.stats.scoreDistribution.find((s) => s.score > 40 && s.score <= 50)?.amount || 0 },
          { rating: 3.0, count: anime.stats.scoreDistribution.find((s) => s.score > 50 && s.score <= 60)?.amount || 0 },
          { rating: 3.5, count: anime.stats.scoreDistribution.find((s) => s.score > 60 && s.score <= 70)?.amount || 0 },
          { rating: 4.0, count: anime.stats.scoreDistribution.find((s) => s.score > 70 && s.score <= 80)?.amount || 0 },
          { rating: 4.5, count: anime.stats.scoreDistribution.find((s) => s.score > 80 && s.score <= 90)?.amount || 0 },
          { rating: 5.0, count: anime.stats.scoreDistribution.find((s) => s.score > 90)?.amount || 0 },
        ]
      : ratingStats.distribution;

  const totalVotes =
    ratingStats.totalRatings > 0
      ? ratingStats.totalRatings
      : effectiveDistribution.reduce((acc, curr) => acc + curr.count, 0);

  const averageRating =
    ratingStats.averageRating ||
    (anime.averageScore ? Number((anime.averageScore / 20).toFixed(1)) : null);

  const relations = (anime.relations?.edges || []).filter(
    (edge) => edge.node?.type === "ANIME"
  );
  const nextAiringEp = (
    anime as { nextAiringEpisode?: { episode?: number | null } | null }
  ).nextAiringEpisode;
  const maxFetchedEpisodeNumber = Object.keys(episodesMeta).reduce(
    (max, key) => Math.max(max, Number(key) || 0),
    0
  );
  const effectiveEpisodeCount = Math.max(
    anime.episodes || 0,
    nextAiringEp?.episode ? nextAiringEp.episode - 1 : 0,
    maxFetchedEpisodeNumber,
    1
  );

  const episodesCount = effectiveEpisodeCount;
  const episodeNumbers = Array.from({ length: episodesCount }, (_, i) => i + 1);

  return (
    <div className="min-h-screen">
      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 relative z-10 space-y-8 pb-20">
        {/* Top Header Row */}
        <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 items-start">
          {/* Poster */}
          <div className="flex-shrink-0 w-48 sm:w-60 space-y-3 mx-auto sm:mx-0">
            <div className="overflow-hidden shadow-2xl border-2 border-white/[0.12] bg-[#0D1015]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverUrl}
                alt={titleEnglish || titleRomaji}
                className="w-full h-auto object-cover"
              />
            </div>

            {/* Quick Watchlist Action */}
            <button
              onClick={handleToggleWatchlist}
              disabled={watchlistLoading}
              className={`w-full py-2.5 px-3 rounded-xl font-mono text-xs font-bold border transition-all flex items-center justify-center gap-2 ${
                isInWatchlist
                  ? "bg-[#00F59B]/15 text-[#00F59B] border-[#00F59B]/40 hover:bg-[#00F59B]/25 shadow-[0_0_12px_rgba(0,245,155,0.2)]"
                  : "bg-[#1E252B] text-neutral-200 border-[#2C3640] hover:border-[#00E054]/50 hover:text-white"
              }`}
            >
              {isInWatchlist ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5 text-[#00F59B]" />
                  <span>In Watchlist</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Add to Watchlist</span>
                </>
              )}
            </button>
          </div>

          {/* Details & Actions */}
          <div className="flex-1 space-y-4">
            <div data-dark-surface="true">
              <div className="flex flex-wrap items-center gap-2 mb-2 font-mono">
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg bg-[#00F59B]/15 text-[#00F59B] border border-[#00F59B]/30 shadow-[0_0_10px_rgba(0,245,155,0.2)]">
                  {anime.format || "TV"}
                </span>
                {anime.seasonYear && (
                  <span className="text-xs text-neutral-400">
                    {anime.seasonYear}
                  </span>
                )}
                {studioName && (
                  <span className="text-xs text-neutral-400 flex items-center gap-1">
                    <Building className="w-3.5 h-3.5" />
                    {studioName}
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                {titleEnglish || titleRomaji}
              </h1>

              {titleEnglish && titleRomaji !== titleEnglish && (
                <p className="text-sm font-mono text-neutral-400 italic mt-0.5">{titleRomaji}</p>
              )}
            </div>

            {/* Quick Metrics */}
            <div data-dark-surface="true" className="flex flex-wrap items-center gap-4 py-2.5 border-y border-white/[0.08] text-xs font-mono text-neutral-300">
              {totalEpisodes > 0 && (
                <div className="flex items-center gap-1.5">
                  <Tv className="w-3.5 h-3.5 text-neutral-400" />
                  <span>{totalEpisodes} Episodes</span>
                </div>
              )}
              {anime.duration && (
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-neutral-400" />
                  <span>{anime.duration} mins / ep</span>
                </div>
              )}
              {averageRating && (
                <div className="flex items-center gap-1.5 text-[#00F59B] font-bold">
                  <Star className="w-3.5 h-3.5 fill-[#00F59B]" />
                  <span>{averageRating} / 5.0</span>
                </div>
              )}
            </div>

            {/* Genres */}
            <div className="flex flex-wrap gap-1.5 font-mono">
              {anime.genres.map((genre) => (
                <Link
                  key={genre}
                  href={`/search?genre=${encodeURIComponent(genre)}`}
                  className="px-2.5 py-1 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-neutral-300 hover:text-white text-xs border border-white/[0.08] transition-colors"
                >
                  {genre}
                </Link>
              ))}
            </div>

            {/* User Log Status Card */}
            <div className="p-4 rounded-2xl bg-[#1E252B] border border-[#2C3640] flex flex-wrap items-center justify-between gap-4 shadow-xl">
              <div>
                <span className="block text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-widest">
                  YOUR LEDGER STATUS
                </span>
                <div className="mt-1 flex items-center gap-2 font-mono">
                  {userLog ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs uppercase font-bold px-2 py-0.5 rounded bg-[#00F59B]/15 text-[#00F59B] border border-[#00F59B]/30">
                        {userLog.status.replace(/_/g, " ")}
                      </span>
                      <span className="text-xs text-neutral-300">
                        ({userLog.episodes_watched} / {totalEpisodes > 0 ? totalEpisodes : "—"} eps)
                      </span>
                      {userLog.rating && (
                        <HalfStarRating rating={userLog.rating} readOnly size="sm" showValue />
                      )}
                      {userLog.liked && <Heart className="w-3.5 h-3.5 fill-[#FF3B30] text-[#FF3B30]" />}
                    </div>
                  ) : (
                    <span className="text-xs text-neutral-300">Not recorded in your ledger yet</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!isMovie && (
                  <Link
                    href={`/anime/${anilistId}/season`}
                    className="h-10 min-w-[165px] px-4 font-mono font-bold text-xs uppercase tracking-wider rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-neutral-200 hover:text-white border border-[#2C3640] transition-all flex items-center justify-center gap-1.5"
                  >
                    <Star className="w-3.5 h-3.5 text-[#00E054]" />
                    <span>Season Ratings</span>
                  </Link>
                )}

                <div className="relative">
                  <button
                    type="button"
                    aria-label="Watch Status"
                    disabled={watchlistLoading}
                    onClick={() => setStatusMenuOpen((o) => !o)}
                    className="h-10 min-w-[165px] px-4 bg-[#00F59B] hover:bg-[#34fab1] text-black font-mono font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_16px_rgba(0,245,155,0.3)] focus:outline-none cursor-pointer disabled:opacity-50 transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>
                      {userLog
                        ? userLog.status.replace(/_/g, " ")
                        : "Watch Status"}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  </button>

                  {statusMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setStatusMenuOpen(false)}
                      />
                      <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl bg-[#14181C] border border-[#2C3640] shadow-2xl overflow-hidden py-1">
                        {(
                          [
                            { value: "completed", label: "Completed" },
                            { value: "watching", label: "Watching" },
                            { value: "plan_to_watch", label: "Plan to Watch" },
                            { value: "on_hold", label: "On Hold" },
                            { value: "dropped", label: "Dropped" },
                          ] as Array<{ value: WatchStatus; label: string }>
                        ).map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setStatusMenuOpen(false);
                              handleStatusChange(opt.value);
                            }}
                            className={`w-full px-3 py-2 text-center text-xs font-mono font-bold uppercase tracking-wider transition-colors ${
                              userLog?.status === opt.value
                                ? "bg-[#00F59B]/20 text-[#00F59B]"
                                : "text-white hover:bg-white/[0.08] hover:text-[#00F59B]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <button
                  onClick={handleOpenSeriesLogModal}
                  className="h-10 min-w-[165px] px-4 bg-[#00F59B] hover:bg-[#34fab1] text-black font-mono font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_16px_rgba(0,245,155,0.3)] transition-all flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>
                    {userLog &&
                    (userLog.rating !== null ||
                      Boolean(userLog.review_text?.trim()) ||
                      userLog.liked ||
                      userLog.rewatch)
                      ? isMovie
                        ? "Update Movie Log"
                        : "Update Series Log"
                      : isMovie
                      ? "Log Movie"
                      : "Log Series"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Seasons & Arcs Divider (Series Only — Not Movies) */}
        {!isMovie && segments.length > 0 && (
          <div className="p-4 rounded-2xl bg-[#1E252B] border border-[#2C3640] space-y-2.5 font-mono">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#00E054]">
                SEASONS &amp; ARCS
              </span>
              <span className="text-[10px] text-neutral-400">
                {segments.length} {segments.length === 1 ? "Segment" : "Segments"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {segments.map((seg) => (
                <Link
                  key={`${seg.id}-${seg.label}`}
                  href={`/anime/${seg.id}`}
                  title={seg.fullTitle}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-2 ${
                    seg.isCurrent
                      ? "bg-[#00E054]/15 text-[#00E054] border-[#00E054]/50 shadow-sm"
                      : "bg-white/[0.04] text-neutral-300 border-[#2C3640] hover:border-[#00E054]/40 hover:text-white"
                  }`}
                >
                  {!seg.label.toLowerCase().includes("season") &&
                    seg.label.toLowerCase() !== "movie" &&
                    seg.label.toLowerCase() !== "special" && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded uppercase ${
                        seg.kind === "ARC"
                          ? "bg-purple-500/20 text-purple-300 border border-purple-400/30"
                          : "bg-white/[0.08] text-neutral-300"
                      }`}
                    >
                      {seg.kind}
                    </span>
                  )}
                  <span>{seg.label}</span>
                  {seg.episodes && (
                    <span className="text-[10px] opacity-70 font-normal">({seg.episodes} ep)</span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Tab Navigation: Overview, Episodes (Series Only), Reviews */}
        <div className="border-b border-white/[0.08] flex items-center gap-2 overflow-x-auto font-mono text-xs">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2.5 font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === "overview" || (isMovie && activeTab === "episodes")
                ? "text-[#00F59B] border-[#00F59B]"
                : "text-neutral-400 border-transparent hover:text-white"
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Overview</span>
          </button>

          {!isMovie && (
            <button
              onClick={() => setActiveTab("episodes")}
              className={`px-4 py-2.5 font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 ${
                activeTab === "episodes"
                  ? "text-[#00F59B] border-[#00F59B]"
                  : "text-neutral-400 border-transparent hover:text-white"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Episodes ({episodesCount})</span>
            </button>
          )}

          <button
            onClick={() => setActiveTab("reviews")}
            className={`px-4 py-2.5 font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === "reviews"
                ? "text-[#00F59B] border-[#00F59B]"
                : "text-neutral-400 border-transparent hover:text-white"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Reviews ({communityReviews.length})</span>
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {(activeTab === "overview" || (isMovie && activeTab === "episodes")) && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              {/* Synopsis */}
              <div className="space-y-3">
                <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-[#00F59B] border-b border-white/[0.08] pb-2">
                  SYNOPSIS
                </h2>
                <div
                  className="text-xs sm:text-sm text-neutral-300 leading-relaxed space-y-3 text-justify [text-align-last:left]"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeSynopsisHtml(anime.description || "No synopsis available."),
                  }}
                />
              </div>

              {/* Franchise Relations */}
              {relations.length > 0 && (
                <div className="space-y-4 font-mono">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400 border-b border-white/[0.08] pb-2">
                    FRANCHISE RELATIONS
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {relations.map((rel, index) => {
                      const node = rel.node;
                      const relationType = rel.relationType.replace("_", " ");
                      return (
                        <Link
                          key={index}
                          href={`/anime/${node.id}`}
                          className="group p-2.5 rounded-xl bg-[#0D1015] border border-white/[0.08] hover:border-[#00F59B] transition-all flex flex-col space-y-1.5"
                        >
                          <span className="text-[9px] font-bold text-[#00F59B] uppercase tracking-wider">
                            {relationType}
                          </span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={node.coverImage?.large}
                            alt={node.title?.english || node.title?.romaji}
                            className="w-full h-28 object-cover rounded-none shadow"
                          />
                          <span className="text-[11px] font-bold text-white group-hover:text-[#00F59B] line-clamp-2">
                            {node.title?.english || node.title?.romaji}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right Col: 10-bar Rating Histogram & Blueprint */}
            <div className="space-y-6">
              <RatingHistogram
                distribution={effectiveDistribution}
                totalRatings={totalVotes}
                averageRating={averageRating}
              />

              <div className="p-5 rounded-2xl bg-[#1E252B] border border-[#2C3640] space-y-3 font-mono text-xs shadow-xl">
                <h3 className="uppercase tracking-widest font-bold text-neutral-400 text-[10px]">
                  PRODUCTION BLUEPRINT
                </h3>
                <div className="space-y-2 text-neutral-300 text-[11px] divide-y divide-white/[0.04]">
                  {isMovie ? (
                    <>
                      <div className="flex justify-between pt-1.5">
                        <span className="text-neutral-400">Title</span>
                        <span className="text-right text-white font-sans font-bold">
                          {anime.title?.english || anime.title?.romaji || "—"}
                        </span>
                      </div>
                      {anime.title?.native && (
                        <div className="flex justify-between pt-1.5">
                          <span className="text-neutral-400">Original Title</span>
                          <span className="text-right text-white">{anime.title.native}</span>
                        </div>
                      )}
                      <div className="flex justify-between pt-1.5">
                        <span className="text-neutral-400">Format</span>
                        <span className="text-white">Movie</span>
                      </div>
                      <div className="flex justify-between pt-1.5">
                        <span className="text-neutral-400">Run Time</span>
                        <span className="text-white">{anime.duration ? `${anime.duration} mins` : "—"}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between pt-1.5">
                        <span className="text-neutral-400">Romaji Title</span>
                        <span className="text-right text-white">{anime.title?.romaji || "—"}</span>
                      </div>
                      <div className="flex justify-between pt-1.5">
                        <span className="text-neutral-400">Format</span>
                        <span className="text-white">{anime.format || "TV"}</span>
                      </div>
                      <div className="flex justify-between pt-1.5">
                        <span className="text-neutral-400">Status</span>
                        <span className="capitalize text-white">{anime.status?.toLowerCase().replace("_", " ") || "—"}</span>
                      </div>
                      <div className="flex justify-between pt-1.5">
                        <span className="text-neutral-400">Season</span>
                        <span className="text-white">{anime.season || "—"} {anime.seasonYear || ""}</span>
                      </div>
                      <div className="flex justify-between pt-1.5">
                        <span className="text-neutral-400">Total Run</span>
                        <span className="text-white">{totalEpisodes > 0 ? `${totalEpisodes} episodes` : "—"}</span>
                      </div>
                      <div className="flex justify-between pt-1.5">
                        <span className="text-neutral-400">Studio</span>
                        <span className="text-[#00F59B] font-bold">{studioName || "—"}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: EPISODES GRID (EPISODE-BY-EPISODE RATING & LOGGING — SERIES ONLY) */}
        {!isMovie && activeTab === "episodes" && (
          <div className="space-y-6 font-mono">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#00F59B] tracking-widest block">
                  EPISODE-BY-EPISODE LEDGER
                </span>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Each episode has its own dedicated rating &amp; review page.{" "}
                  <Link href={`/anime/${anilistId}/season`} className="text-[#00F59B] hover:underline font-bold">
                    Rate complete season instead →
                  </Link>
                </p>
              </div>
              <span className="text-xs text-neutral-400">
                {Object.keys(userEpisodeLogs).length} of {episodesCount} logged
              </span>
            </div>

            {/* Episode Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {episodeNumbers.map((epNum) => {
                const meta = episodesMeta[epNum];
                const title = meta?.title || `Episode ${epNum}`;
                const thumb = meta?.thumbnail || anime.bannerImage || anime.coverImage?.large;
                const userEpLog = userEpisodeLogs[epNum];
                const epStats = episodesStats[epNum];

                return (
                  <div
                    key={epNum}
                    className="group relative bg-[#0D1015] border border-white/[0.08] hover:border-[#00F59B] transition-all flex flex-col justify-between overflow-hidden shadow-lg"
                  >
                    {/* Thumbnail & Badges */}
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-black">
                      {thumb && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb}
                          alt={title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 group-hover:brightness-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/30 to-transparent" />

                      {/* Episode Badge & Filler Badge (Top Left) */}
                      <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-black/80 backdrop-blur-md text-white rounded border border-white/10">
                          EP {epNum < 10 ? `0${epNum}` : epNum}
                        </span>
                        {meta?.filler && (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-amber-500/20 backdrop-blur-md text-amber-300 rounded border border-amber-500/30">
                            Filler
                          </span>
                        )}
                      </div>

                      {/* Community Rating Badge (Top Right) */}
                      {epStats?.averageRating && (
                        <div className="absolute top-2 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/80 backdrop-blur-md border border-[#00F59B]/30 text-[#00F59B] text-[10px] font-bold z-10">
                          <Star className="w-2.5 h-2.5 fill-[#00F59B]" />
                          <span>{epStats.averageRating.toFixed(1)}</span>
                        </div>
                      )}

                      {/* User Logged Stamp (Bottom Left of Thumbnail) */}
                      {userEpLog && (
                        <div className="absolute bottom-2 left-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#00F59B]/90 text-black text-[9px] font-black z-10 shadow">
                          <CheckCircle className="w-3 h-3 stroke-[3]" />
                          <span>LOGGED {userEpLog.rating ? `★${userEpLog.rating.toFixed(1)}` : ""}</span>
                        </div>
                      )}
                    </div>

                    {/* Episode Title & Actions */}
                    <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <Link
                          href={`/anime/${anilistId}/episode/${epNum}`}
                          className="text-xs font-bold text-white hover:text-[#00F59B] line-clamp-2 transition-colors font-sans leading-tight block"
                          title={title}
                        >
                          {title}
                        </Link>

                        {meta?.aired && (
                          <p className="text-[10px] text-neutral-500">
                            {new Date(meta.aired).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </p>
                        )}

                        {userEpLog?.review_text && (
                          <p className="text-[11px] text-neutral-400 italic line-clamp-1">
                            &ldquo;{userEpLog.review_text}&rdquo;
                          </p>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
                        <button
                          onClick={() =>
                            setSelectedEpisodeForLog({
                              number: epNum,
                              title,
                              thumbnail: thumb,
                            })
                          }
                          className="flex-1 py-1 px-2 rounded-lg bg-white/[0.04] hover:bg-[#00F59B] hover:text-black text-[10px] font-bold text-[#00F59B] border border-white/[0.08] transition-all flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3 h-3 stroke-[3]" />
                          <span>{userEpLog ? "Edit Log" : "Log Episode"}</span>
                        </button>

                        <Link
                          href={`/anime/${anilistId}/episode/${epNum}`}
                          className="p-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-neutral-400 hover:text-white border border-white/[0.08] transition-colors"
                          title="View Episode Discussion"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: COMMUNITY REVIEWS */}
        {activeTab === "reviews" && (
          <div className="space-y-4 font-mono">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
              <h2 className="text-xs uppercase tracking-widest font-bold text-neutral-400">
                SERIES DISPATCHES ({communityReviews.length})
              </h2>
              <button
                onClick={() => setIsSeriesLogModalOpen(true)}
                className="text-xs text-[#00F59B] hover:underline"
              >
                Write review →
              </button>
            </div>

            {communityReviews.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#0D1015] border border-white/[0.08] text-center text-xs text-neutral-400">
                No written reviews yet for this title. Be the first to stamp the ledger!
              </div>
            ) : (
              <div className="space-y-3">
                {communityReviews.map((rev) => {
                  return (
                    <div
                      key={rev.id}
                      className="p-4 rounded-2xl bg-[#0D1015] border border-white/[0.08] space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Link href={`/u/${rev.user?.username || "user"}`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={
                                rev.user?.avatar_url ||
                                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
                              }
                              alt={rev.user?.username || "user"}
                              className="w-5 h-5 rounded-full object-cover border border-[#00F59B]"
                            />
                          </Link>
                          <Link
                            href={`/u/${rev.user?.username || "user"}`}
                            className="text-xs font-bold text-white hover:text-[#00F59B]"
                          >
                            @{rev.user?.username || "user"}
                          </Link>
                          {rev.rating && (
                            <HalfStarRating rating={rev.rating} readOnly size="sm" showValue />
                          )}
                          {rev.liked && (
                            <Heart className="w-3.5 h-3.5 fill-[#FF3B30] text-[#FF3B30]" />
                          )}
                        </div>
                        <span className="text-[10px] text-neutral-400">{rev.watched_date}</span>
                      </div>

                      {rev.review_text && (
                        <div className="pt-1">
                          <SpoilerReviewText
                            text={rev.review_text}
                            hasSpoilers={rev.has_spoilers}
                          />
                        </div>
                      )}

                      {/* X/Twitter Style Threaded Comments */}
                      <ReviewThread reviewId={rev.id} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Series Log Modal */}
      {anime && (
        <LogModal
          anime={anime}
          isOpen={isSeriesLogModalOpen}
          onClose={() => setIsSeriesLogModalOpen(false)}
          onLogSaved={reloadData}
          onLogDeleted={reloadData}
        />
      )}

      {/* Episode Log Modal */}
      {anime && selectedEpisodeForLog && (
        <EpisodeLogModal
          anime={anime}
          episodeNumber={selectedEpisodeForLog.number}
          episodeTitle={selectedEpisodeForLog.title}
          thumbnail={selectedEpisodeForLog.thumbnail}
          isOpen={!!selectedEpisodeForLog}
          onClose={() => setSelectedEpisodeForLog(null)}
          onLogSaved={reloadData}
          onLogDeleted={reloadData}
        />
      )}
    </div>
  );
}

export default function AnimeDetailPage({
  params,
}: {
  params: Promise<{ anilistId: string }>;
}) {
  const resolvedParams = use(params);
  const anilistId = parseInt(resolvedParams.anilistId, 10);

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[#00F59B] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AnimeDetailContent anilistId={anilistId} />
    </Suspense>
  );
}
