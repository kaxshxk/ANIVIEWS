"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Heart,
  Plus,
  CheckCircle,
  Layers,
  MessageSquare,
  Tv,
  Calendar,
} from "lucide-react";
import {
  getAnimeById,
  getSeriesSegments,
  SeriesSegment,
} from "@/lib/anilist";
import {
  getCommunityRatingDistribution,
  getWatchLogs,
  getAnimeUserLog,
} from "@/lib/koma-store";
import { HalfStarRating } from "@/components/HalfStarRating";
import { RatingHistogram } from "@/components/RatingHistogram";
import { LogModal } from "@/components/LogModal";
import { SpoilerReviewText } from "@/components/SpoilerReviewText";
import { ReviewThread } from "@/components/ReviewThread";
import { AniListAnime, WatchLog } from "@/types/koma";

export default function SeasonRatingPage({
  params,
}: {
  params: Promise<{ anilistId: string }>;
}) {
  const resolvedParams = use(params);
  const anilistId = parseInt(resolvedParams.anilistId);

  const [anime, setAnime] = useState<AniListAnime | null>(null);
  const [segments, setSegments] = useState<SeriesSegment[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLog, setUserLog] = useState<WatchLog | null>(null);
  const [seasonReviews, setSeasonReviews] = useState<WatchLog[]>([]);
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

  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  const reloadData = () => {
    if (!anilistId || isNaN(anilistId)) {
      setLoading(false);
      return;
    }

    getAnimeById(anilistId)
      .then((data) => {
        setAnime(data);
        setLoading(false);
        if (data && (data.format || "").toUpperCase() !== "MOVIE") {
          getSeriesSegments(data).then(setSegments);
        }
      })
      .catch(() => setLoading(false));

    getAnimeUserLog(anilistId).then(setUserLog);
    getWatchLogs({ anilistId }).then((logs) =>
      setSeasonReviews(
        logs.filter(
          (l) =>
            l.status !== "plan_to_watch" &&
            (l.rating !== null || Boolean(l.review_text?.trim()))
        )
      )
    );
    getCommunityRatingDistribution(anilistId).then(setRatingStats);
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
        <h1 className="text-xl font-bold text-white">404 // SEASON NOT FOUND</h1>
        <Link
          href="/search"
          className="inline-block px-4 py-2 bg-[#00F59B] text-black font-bold text-xs uppercase rounded-xl"
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  const animeTitle = anime.title?.english || anime.title?.romaji || "Anime";
  const currentSegment = segments.find((s) => s.id === anime.id);
  const seasonLabel = currentSegment?.label || "Complete Season";
  const isMovie = (anime.format || "").toUpperCase() === "MOVIE";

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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-mono">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2C3640] pb-4">
        <Link
          href={`/anime/${anilistId}`}
          className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-[#00F59B] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>BACK TO SERIES & EPISODES // {animeTitle}</span>
        </Link>

        {!isMovie && (
          <Link
            href={`/anime/${anilistId}?tab=episodes`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1E252B] border border-[#2C3640] hover:border-[#00E054] text-xs font-bold text-neutral-300 hover:text-white transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-[#00E054]" />
            <span>Rate Individual Episodes</span>
          </Link>
        )}
      </div>

      {/* Season / Arc Switcher (Series Only) */}
      {!isMovie && segments.length > 1 && (
        <div className="space-y-2">
          <span className="block text-[10px] font-bold uppercase tracking-widest text-neutral-400">
            SEASONS &amp; ARCS
          </span>
          <div className="flex flex-wrap gap-2">
            {segments.map((seg) => (
              <Link
                key={seg.id}
                href={`/anime/${seg.id}/season`}
                className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-2 ${
                  seg.isCurrent
                    ? "bg-[#00E054]/15 text-[#00E054] border-[#00E054]/50 shadow-sm"
                    : "bg-[#1E252B] text-neutral-300 border-[#2C3640] hover:border-[#00E054]/40"
                }`}
              >
                {!seg.label.toLowerCase().includes("season") &&
                  seg.label.toLowerCase() !== "movie" &&
                  seg.label.toLowerCase() !== "special" && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-black/30 text-neutral-300 uppercase">
                    {seg.kind}
                  </span>
                )}
                <span>{seg.label}</span>
                {seg.episodes && (
                  <span className="text-[10px] opacity-70">({seg.episodes} ep)</span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Complete Season Header Card */}
      <div className="rounded-2xl overflow-hidden bg-[#1E252B] border border-[#2C3640] shadow-xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-5">
          {anime.coverImage?.large && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={anime.coverImage.large}
              alt={animeTitle}
              className="w-20 sm:w-24 aspect-[3/4] object-cover rounded-none border border-[#2C3640] shrink-0 shadow-lg"
            />
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold tracking-widest uppercase text-[#00E054] px-2 py-0.5 rounded bg-[#00E054]/10 border border-[#00E054]/30">
                [ COMPLETE {currentSegment?.kind || "SEASON"} RATINGS ]
              </span>
              {anime.seasonYear && (
                <span className="text-xs text-neutral-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {anime.seasonYear}
                </span>
              )}
              {anime.episodes && (
                <span className="text-xs text-neutral-400 flex items-center gap-1">
                  <Tv className="w-3 h-3" />
                  {anime.episodes} Episodes
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-3xl font-black text-white font-sans">
              {animeTitle}
            </h1>

            <p className="text-xs text-neutral-400">
              Segment: <span className="text-[#00E054] font-bold">{seasonLabel}</span> • Whole-season ratings &amp; reviews are kept separate from per-episode logs.
            </p>
          </div>
        </div>

        {/* User Complete Season Rating CTA */}
        <div className="flex flex-col sm:items-end gap-2.5 w-full md:w-auto pt-4 md:pt-0 border-t md:border-t-0 border-[#2C3640]">
          {userLog ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#14181C] border border-[#00E054]/30 text-xs">
              <CheckCircle className="w-4 h-4 text-[#00E054]" />
              <span className="text-white font-bold uppercase">{userLog.status.replace(/_/g, " ")}</span>
              {userLog.rating && (
                <HalfStarRating rating={userLog.rating} readOnly size="sm" showValue />
              )}
              {userLog.liked && <Heart className="w-3.5 h-3.5 fill-[#FF4757] text-[#FF4757]" />}
            </div>
          ) : (
            <span className="text-xs text-neutral-400">Not rated as a whole season yet</span>
          )}

          <button
            onClick={() => setIsLogModalOpen(true)}
            className="px-5 py-2.5 bg-[#00E054] hover:bg-[#00F55C] text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_16px_rgba(0,224,84,0.3)] transition-all flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{userLog ? "Update Season Rating" : "Rate Complete Season"}</span>
          </button>
        </div>
      </div>

      {/* Main Content: Community Season Reviews + Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-[#2C3640] pb-2">
            <h2 className="text-xs uppercase tracking-widest font-bold text-neutral-300 flex items-center gap-2">
              <MessageSquare className="w-3.5 h-3.5 text-[#00E054]" />
              <span>COMPLETE SEASON REVIEWS ({seasonReviews.length})</span>
            </h2>
            <button
              onClick={() => setIsLogModalOpen(true)}
              className="text-xs text-[#00E054] hover:underline font-bold"
            >
              Write season review →
            </button>
          </div>

          {seasonReviews.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-400 bg-[#1E252B] rounded-2xl border border-[#2C3640]">
              No complete-season reviews logged yet. Be the first to rate this season as a whole!
            </div>
          ) : (
            <div className="space-y-3">
              {seasonReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-2xl bg-[#1E252B] border border-[#2C3640] space-y-2.5 shadow-lg"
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
                          className="w-5 h-5 rounded-full object-cover border border-[#00E054]"
                        />
                      </Link>
                      <Link
                        href={`/u/${rev.user?.username || "user"}`}
                        className="text-xs font-bold text-white hover:text-[#00E054]"
                      >
                        @{rev.user?.username || "user"}
                      </Link>
                      {rev.rating && (
                        <HalfStarRating rating={rev.rating} readOnly size="sm" showValue />
                      )}
                      {rev.liked && (
                        <Heart className="w-3.5 h-3.5 fill-[#FF4757] text-[#FF4757]" />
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

                  <ReviewThread reviewId={rev.id} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Col: Complete Season Rating Histogram */}
        <div className="space-y-6">
          <RatingHistogram
            distribution={effectiveDistribution}
            totalRatings={totalVotes}
            averageRating={averageRating}
          />
        </div>
      </div>

      {/* Season Log Modal */}
      {anime && (
        <LogModal
          anime={anime}
          isOpen={isLogModalOpen}
          onClose={() => setIsLogModalOpen(false)}
          onLogSaved={reloadData}
          onLogDeleted={reloadData}
          defaultCompleted
        />
      )}
    </div>
  );
}
