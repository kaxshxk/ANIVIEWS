"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Flame,
  Sparkles,
  Activity,
  Heart,
  Repeat,
  ArrowRight,
  Star,
  Eye,
  AlertTriangle,
  Quote,
  TrendingUp,
  Layers,
} from "lucide-react";
import { getTrendingNow, getPopularThisSeason } from "@/lib/anilist";
import { getUnifiedActivityFeed, UnifiedActivityItem, getLedgerTelemetry } from "@/lib/koma-store";
import { getDailyAnimeQuote } from "@/lib/anime-quotes";
import { PosterCard } from "@/components/PosterCard";
import { HalfStarRating } from "@/components/HalfStarRating";
import { LogModal } from "@/components/LogModal";
import { SpoilerReviewText } from "@/components/SpoilerReviewText";
import { ReviewThread } from "@/components/ReviewThread";
import { AniListAnime } from "@/types/koma";

export default function HomePage() {
  const [trending, setTrending] = useState<AniListAnime[]>([]);
  const [popularSeason, setPopularSeason] = useState<AniListAnime[]>([]);
  const [activityFeed, setActivityFeed] = useState<UnifiedActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedAnimeForLog, setSelectedAnimeForLog] = useState<AniListAnime | null>(null);
  const [telemetry, setTelemetry] = useState<{
    totalLogs: number;
    positiveSentimentPercent: number | null;
  } | null>(null);

  useEffect(() => {
    getLedgerTelemetry().then(setTelemetry).catch(() => setTelemetry(null));
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const [trendingData, seasonData, feedData] = await Promise.all([
          getTrendingNow(1, 10),
          getPopularThisSeason(1, 10),
          getUnifiedActivityFeed(25),
        ]);

        if (isMounted) {
          setTrending(trendingData || []);
          setPopularSeason(seasonData || []);
          setActivityFeed(
            (feedData || []).filter(
              (item) => item.rating !== null || Boolean(item.review_text?.trim())
            )
          );
        }
      } catch (err) {
        console.error("Failed to load home discovery data:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const { quote: dailyQuote, dateLabel: dailyQuoteDate } = getDailyAnimeQuote();

  return (
    <div className="min-h-screen space-y-12 pb-12">
      {/* Main Sections */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-14">
        {/* Top Long Rectangle: Daily Anime Quote */}
        <section className="rounded-2xl p-5 sm:p-6 bg-[#0D1015] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <Quote className="w-3.5 h-3.5 text-[#00F59B]" />
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#00F59B]">
                DAILY ANIME QUOTE
              </span>
              <span className="text-[10px] font-mono text-neutral-400">
                • {dailyQuoteDate}
              </span>
            </div>
            <p className="text-sm sm:text-base text-white italic leading-relaxed font-serif">
              &ldquo;{dailyQuote.text}&rdquo;
            </p>
          </div>
          <div className="sm:text-right shrink-0 border-t sm:border-t-0 sm:border-l border-white/[0.08] pt-3 sm:pt-0 sm:pl-6 font-mono">
            <span className="block text-xs font-bold text-white">
              — {dailyQuote.character}
            </span>
            <span className="block text-[10px] text-[#00F59B]">
              {dailyQuote.anime}
            </span>
          </div>
        </section>
        {/* Section 01: Trending Cuts */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2.5">
              <Flame className="w-4 h-4 text-[#FF3B30]" />
              <h2 className="text-sm sm:text-base font-black tracking-wider uppercase text-white font-mono">
                Trending Cuts
              </h2>
            </div>
            <Link
              href="/search?sort=TRENDING_DESC"
              className="text-[11px] font-mono text-neutral-400 hover:text-[#00F59B] flex items-center gap-1 transition-colors uppercase tracking-wider"
            >
              All Trends <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="aspect-[3/4.2] bg-[#0D1015] animate-pulse rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {trending.slice(0, 10).map((anime, index) => (
                <PosterCard
                  key={anime.id}
                  anime={anime}
                  rank={index + 1}
                  onQuickLog={() => setSelectedAnimeForLog(anime)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Section 02: Now Airing */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#00F59B]" />
              <h2 className="text-sm sm:text-base font-black tracking-wider uppercase text-white font-mono">
                Now Airing
              </h2>
            </div>
            <Link
              href="/search"
              className="text-[11px] font-mono text-neutral-400 hover:text-[#00F59B] flex items-center gap-1 transition-colors uppercase tracking-wider"
            >
              Browse Catalog <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {popularSeason.slice(0, 10).map((anime, index) => (
              <PosterCard
                key={anime.id}
                anime={anime}
                rank={index + 1}
                onQuickLog={() => setSelectedAnimeForLog(anime)}
              />
            ))}
          </div>
        </section>

        {/* Section 03: Unified Social Activity Feed (Series + Episode Logs) */}
        <section className="space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2.5">
              <Activity className="w-4 h-4 text-[#38BDF8]" />
              <h2 className="text-sm sm:text-base font-black tracking-wider uppercase text-white font-mono">
                Critical Dispatches
              </h2>
            </div>
            <span className="text-[10px] font-mono text-neutral-400">UNIFIED SOCIAL LEDGER</span>
          </div>

          {activityFeed.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-[#1E252B] border border-[#2C3640] text-xs font-mono text-neutral-400">
              No dispatches yet — log an anime
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activityFeed.map((item) => {
              const isEpisode = item.type === "episode";
              const animeTitle = item.anime?.title_en || item.anime?.title_romaji || "Anime Title";
              const userAvatar =
                item.user?.avatar_url ||
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80";
              const thumb =
                item.anime?.cover_url ||
                item.thumbnail ||
                "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&auto=format&fit=crop&q=80";

              return (
                <div
                  key={item.id}
                  className="rounded-2xl p-4 sm:p-5 bg-[#0D1015] border border-white/[0.08] hover:border-white/[0.18] transition-all flex flex-col justify-between group shadow-lg"
                >
                  <div className="flex gap-4">
                    {/* Left: Poster / Episode Thumbnail */}
                    <Link
                      href={
                        isEpisode
                          ? `/anime/${item.anilist_id}/episode/${item.episode_number}`
                          : `/anime/${item.anilist_id}`
                      }
                      className="flex-shrink-0"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumb}
                        alt={animeTitle}
                        onError={(e) => {
                          const target = e.currentTarget;
                          const fallbackUrl = "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&auto=format&fit=crop&q=80";
                          if (item.anime?.cover_url && target.src !== item.anime.cover_url) {
                            target.src = item.anime.cover_url;
                          } else if (target.src !== fallbackUrl) {
                            target.src = fallbackUrl;
                          }
                        }}
                        className="w-16 h-24 object-cover rounded-none shadow border border-white/[0.08] group-hover:scale-105 transition-transform bg-[#1E252B]"
                      />
                    </Link>

                    {/* Right: Review Details */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <Link href={`/u/${item.user?.username || "user"}`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={userAvatar}
                              alt={item.user?.username || "user"}
                              className="w-[23px] h-[23px] rounded-full object-cover border border-[#00F59B]"
                            />
                          </Link>
                          <Link
                            href={`/u/${item.user?.username || "user"}`}
                            className="text-[15px] font-mono font-bold text-white hover:text-[#00F59B] truncate"
                          >
                            @{item.user?.username || "user"}
                          </Link>
                        </div>

                        <span className="text-[10px] font-mono text-neutral-400">
                          {item.watched_date}
                        </span>
                      </div>

                      {/* Headline: Watched Episode X of Anime / Logged Anime */}
                      <div>
                        {isEpisode ? (
                          <div className="space-y-0.5">
                            <Link
                              href={`/anime/${item.anilist_id}/episode/${item.episode_number}`}
                              className="text-xs sm:text-sm font-bold text-white hover:text-[#00F59B] line-clamp-1 block transition-colors tracking-tight font-mono"
                            >
                              Watched Episode {item.episode_number}: {item.episode_title || `Ep ${item.episode_number}`}
                            </Link>
                            <Link
                              href={`/anime/${item.anilist_id}`}
                              className="text-[11px] font-mono text-[#00F59B] hover:underline truncate block"
                            >
                              {animeTitle}
                            </Link>
                          </div>
                        ) : (
                          <Link
                            href={`/anime/${item.anilist_id}`}
                            className="text-sm font-bold text-white hover:text-[#00F59B] line-clamp-1 block transition-colors tracking-tight font-sans"
                          >
                            {animeTitle}
                          </Link>
                        )}
                      </div>

                      {/* Badges & Rating */}
                      <div className="flex items-center gap-2.5">
                        {isEpisode ? (
                          <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30">
                            EP {item.episode_number}
                          </span>
                        ) : (
                          <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-white/[0.04] text-neutral-400 border border-white/[0.08]">
                            SERIES
                          </span>
                        )}

                        {item.rating && (
                          <HalfStarRating rating={item.rating} readOnly size="sm" showValue />
                        )}

                        {item.liked && (
                          <span className="flex items-center text-[#FF3B30] text-[10px] font-mono font-bold gap-0.5">
                            <Heart className="w-3 h-3 fill-[#FF3B30]" />
                          </span>
                        )}

                        {item.rewatch && (
                          <span className="text-[9px] font-mono font-bold text-[#00F59B] bg-[#00F59B]/10 px-1.5 py-0.2 rounded border border-[#00F59B]/20">
                            REWATCH
                          </span>
                        )}
                      </div>

                      {/* Reddit-style Blurred Spoiler Review Text */}
                      {item.review_text && (
                        <div className="pt-1">
                          <SpoilerReviewText
                            text={item.review_text}
                            hasSpoilers={item.has_spoilers}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Threaded Comments (X Style) */}
                  <div className="mt-2">
                    <ReviewThread reviewId={item.id} />
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </section>

        {/* Bottom Long Rectangle: Ledger Telemetry */}
        <section className="rounded-none p-5 bg-[#0D1015] border border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-neutral-400 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-[#38BDF8]" />
              LEDGER TELEMETRY
            </span>
            <span className="text-[9px] font-mono text-[#00F59B]">[ LIVE ]</span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-3 rounded-none bg-white/[0.02] border border-white/[0.05]">
              <span className="text-xl font-mono font-black text-white">
                {telemetry ? telemetry.totalLogs.toLocaleString() : "—"}
              </span>
              <span className="block text-[9px] font-mono text-neutral-400 uppercase tracking-wider">
                Diary Logs
              </span>
            </div>
            <div className="p-3 rounded-none bg-white/[0.02] border border-white/[0.05]">
              <span className="text-xl font-mono font-black text-[#00F59B]">
                {telemetry && telemetry.positiveSentimentPercent !== null
                  ? `${telemetry.positiveSentimentPercent.toFixed(1)}%`
                  : "—"}
              </span>
              <span className="block text-[9px] font-mono text-neutral-400 uppercase tracking-wider">
                Positive Sentiment
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Quick Log Modal */}
      {selectedAnimeForLog && (
        <LogModal
          anime={selectedAnimeForLog}
          isOpen={!!selectedAnimeForLog}
          onClose={() => setSelectedAnimeForLog(null)}
          onLogSaved={() => {
            getUnifiedActivityFeed(25).then((feed) =>
              setActivityFeed(
                feed.filter(
                  (item) => item.rating !== null || Boolean(item.review_text?.trim())
                )
              )
            );
          }}
        />
      )}
    </div>
  );
}
