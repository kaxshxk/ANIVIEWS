"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Star,
  Heart,
  Plus,
  CheckCircle,
} from "lucide-react";
import { getAnimeById, getSeriesEpisodesMetadata, EpisodeMetadata } from "@/lib/anilist";
import {
  getEpisodeLogs,
  getUserEpisodeLog,
  getEpisodeCommunityStats,
} from "@/lib/koma-store";
import { HalfStarRating } from "@/components/HalfStarRating";
import { RatingHistogram } from "@/components/RatingHistogram";
import { EpisodeLogModal } from "@/components/EpisodeLogModal";
import { SpoilerReviewText } from "@/components/SpoilerReviewText";
import { ReviewThread } from "@/components/ReviewThread";
import { AniListAnime, EpisodeLog } from "@/types/koma";

export default function EpisodeDetailPage({
  params,
}: {
  params: Promise<{ anilistId: string; number: string }>;
}) {
  const resolvedParams = use(params);
  const anilistId = parseInt(resolvedParams.anilistId);
  const episodeNumber = parseInt(resolvedParams.number);
  const router = useRouter();

  const [anime, setAnime] = useState<AniListAnime | null>(null);
  const [loading, setLoading] = useState(true);
  const [userLog, setUserLog] = useState<EpisodeLog | null>(null);
  const [episodeReviews, setEpisodeReviews] = useState<EpisodeLog[]>([]);
  const [stats, setStats] = useState<{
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
  const [epMeta, setEpMeta] = useState<EpisodeMetadata | null>(null);

  const reloadData = () => {
    if (!anilistId || isNaN(anilistId) || !episodeNumber || isNaN(episodeNumber)) {
      setLoading(false);
      return;
    }

    getAnimeById(anilistId)
      .then((data) => {
        setAnime(data);
        setLoading(false);
        if (data) {
          getSeriesEpisodesMetadata(data).then((metaMap) => {
            setEpMeta(metaMap[episodeNumber] || null);
          });
        }
      })
      .catch(() => setLoading(false));

    getUserEpisodeLog(anilistId, episodeNumber).then(setUserLog);
    getEpisodeLogs({ anilistId, episodeNumber }).then((logs) =>
      setEpisodeReviews(
        logs.filter((l) => l.rating !== null || Boolean(l.review_text?.trim()))
      )
    );
    getEpisodeCommunityStats(anilistId, episodeNumber).then(setStats);
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setEpMeta(null);
      setUserLog(null);
      reloadData();
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anilistId, episodeNumber]);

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
        <h1 className="text-xl font-bold text-white">404 // EPISODE NOT FOUND</h1>
        <p className="text-neutral-400 text-xs">Could not locate anime series data.</p>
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
  const episodeTitle = epMeta?.title || `Episode ${episodeNumber}`;
  const thumbnail = epMeta?.thumbnail || anime.bannerImage || anime.coverImage?.extraLarge;
  const nextAiringEp = (anime as { nextAiringEpisode?: { episode?: number } })
    .nextAiringEpisode?.episode;
  const nextAiringMax = nextAiringEp ? nextAiringEp - 1 : null;
  const totalEpisodes = anime.episodes ?? nextAiringMax ?? 0;
  const hasPrev = episodeNumber > 1;
  const hasNext = totalEpisodes > 0 ? episodeNumber < totalEpisodes : true;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-mono">
      {/* Top Breadcrumb & Episode Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/anime/${anilistId}`}
            className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-[#00F59B] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>SERIES // {animeTitle}</span>
          </Link>
          <span className="text-neutral-600">•</span>
          <Link
            href={`/anime/${anilistId}/season`}
            className="text-xs font-bold text-[#00F59B] hover:underline"
          >
            Rate Complete Season →
          </Link>
        </div>

        {/* Prev / Next Episode Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push(`/anime/${anilistId}/episode/${episodeNumber - 1}`)}
            disabled={!hasPrev}
            className="px-3 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-xs font-bold text-neutral-300 hover:text-white disabled:opacity-20 border border-white/[0.08] flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>EP {episodeNumber - 1}</span>
          </button>

          <span className="text-xs font-bold text-[#00F59B] px-2">
            EP {episodeNumber < 10 ? `0${episodeNumber}` : episodeNumber}
          </span>

          <button
            onClick={() => router.push(`/anime/${anilistId}/episode/${episodeNumber + 1}`)}
            disabled={!hasNext}
            className="px-3 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-xs font-bold text-neutral-300 hover:text-white disabled:opacity-20 border border-white/[0.08] flex items-center gap-1 transition-colors"
          >
            <span>EP {episodeNumber + 1}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Episode Hero Frame Card */}
      <div className="relative rounded-2xl overflow-hidden bg-[#0D1015] border border-white/[0.08] shadow-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          {/* Episode Thumbnail */}
          {thumbnail && (
            <div className="w-full sm:w-48 h-32 rounded-none overflow-hidden border border-white/[0.12] flex-shrink-0 bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnail}
                alt={episodeTitle}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-widest uppercase text-[#00F59B] px-2 py-0.5 rounded bg-[#00F59B]/10 border border-[#00F59B]/30">
                [ EPISODE #{episodeNumber} ]
              </span>
              {stats.averageRating && (
                <div className="flex items-center gap-1 text-[#00F59B] text-xs font-bold">
                  <Star className="w-3.5 h-3.5 fill-[#00F59B]" />
                  <span>{stats.averageRating.toFixed(1)} / 5.0</span>
                </div>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-white font-sans">{episodeTitle}</h1>

            <Link
              href={`/anime/${anilistId}`}
              className="text-xs text-neutral-400 hover:text-[#00F59B] block transition-colors"
            >
              Series: {animeTitle}
            </Link>

            {epMeta?.url && (
              <a
                href={epMeta.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-[#38BDF8] hover:underline pt-1"
              >
                <span>Watch on {epMeta.site || "Streaming Site"}</span>
                <ArrowRight className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* User Log Action */}
        <div className="flex flex-col sm:items-end gap-2 w-full md:w-auto pt-4 md:pt-0 border-t md:border-t-0 border-white/[0.06]">
          {userLog ? (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#08090B] border border-[#00F59B]/30 text-xs">
              <CheckCircle className="w-4 h-4 text-[#00F59B]" />
              <span className="text-white font-bold">LOGGED</span>
              {userLog.rating && (
                <HalfStarRating rating={userLog.rating} readOnly size="sm" showValue />
              )}
              {userLog.liked && <Heart className="w-3.5 h-3.5 fill-[#FF3B30] text-[#FF3B30]" />}
            </div>
          ) : (
            <span className="text-xs text-neutral-400">You haven&apos;t logged this episode</span>
          )}

          <button
            onClick={() => setIsLogModalOpen(true)}
            className="px-5 py-2.5 bg-[#00F59B] hover:bg-[#34fab1] text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_16px_rgba(0,245,155,0.25)] transition-all flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{userLog ? "Update Episode Review" : "Rate & Review Episode"}</span>
          </button>
        </div>
      </div>

      {/* Grid: Rating Histogram & Micro-Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left 2 Cols: Micro-Reviews / Discussion */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
            <h2 className="text-xs uppercase tracking-widest font-bold text-neutral-300">
              EPISODE DISCUSSION & MICRO-REVIEWS ({episodeReviews.length})
            </h2>
            <button
              onClick={() => setIsLogModalOpen(true)}
              className="text-xs text-[#00F59B] hover:underline"
            >
              Post review →
            </button>
          </div>

          {episodeReviews.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-400 bg-[#0D1015] rounded-2xl border border-white/[0.08]">
              No reviews logged for this episode yet. Be the first to share your verdict!
            </div>
          ) : (
            <div className="space-y-3">
              {episodeReviews.map((rev) => {
                return (
                  <div
                    key={rev.id}
                    className="p-4 rounded-2xl bg-[#0D1015] border border-white/[0.08] space-y-2.5 shadow-lg"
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

        {/* Right Col: Rating Distribution Histogram */}
        <div className="space-y-6">
          <RatingHistogram
            distribution={stats.distribution}
            totalRatings={stats.totalRatings}
            averageRating={stats.averageRating}
          />

          <div className="p-4 rounded-2xl bg-[#0D1015] border border-white/[0.08] text-xs space-y-2">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-widest block">
              EPISODE TELEMETRY
            </span>
            <div className="flex justify-between text-neutral-300">
              <span className="text-neutral-500">Cut Position</span>
              <span className="font-bold text-white">
                {episodeNumber} of {totalEpisodes > 0 ? totalEpisodes : "—"}
              </span>
            </div>
            <div className="flex justify-between text-neutral-300">
              <span className="text-neutral-500">Reviews Recorded</span>
              <span className="text-[#00F59B] font-bold">{stats.totalRatings} logs</span>
            </div>
          </div>
        </div>
      </div>

      {/* Episode Log Modal */}
      <EpisodeLogModal
        anime={anime}
        episodeNumber={episodeNumber}
        episodeTitle={episodeTitle}
        thumbnail={thumbnail}
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        onLogSaved={reloadData}
        onLogDeleted={reloadData}
      />
    </div>
  );
}
