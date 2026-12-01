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
import { getUnifiedActivityFeed, UnifiedActivityItem } from "@/lib/koma-store";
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
          setActivityFeed(feedData || []);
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

  const heroFeatured = trending[0];

  return (
    <div className="min-h-screen space-y-12">
      {/* 1. Asymmetric Manga Panel Hero Spread */}
      {heroFeatured && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left Dominant Panel: Cinematic Key Visual */}
            <div className="lg:col-span-8 relative rounded-2xl overflow-hidden bg-[#0D1015] border border-white/[0.08] min-h-[420px] sm:min-h-[480px] flex flex-col justify-end p-6 sm:p-10 shadow-2xl group">
              <div
                className="absolute inset-0 bg-cover bg-center filter transition-transform duration-1000 group-hover:scale-105 opacity-40"
                style={{
                  backgroundImage: `url(${heroFeatured.bannerImage || heroFeatured.coverImage?.extraLarge})`,
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/60 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#08090B] via-[#08090B]/40 to-transparent" />

              <div className="absolute top-6 right-6 text-right select-none pointer-events-none opacity-20 hidden sm:block">
                <span className="text-4xl font-black font-mono text-white tracking-widest block uppercase">
                  SPOTLIGHT
                </span>
                <span className="text-[10px] font-mono text-neutral-400">CUT 001 // FEATURED</span>
              </div>

              <div className="relative z-10 max-w-xl space-y-3.5">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 text-[10px] font-mono font-bold tracking-widest uppercase bg-[#00F59B]/15 text-[#00F59B] rounded-lg border border-[#00F59B]/30 flex items-center gap-1.5 shadow-[0_0_12px_rgba(0,245,155,0.2)]">
                    <Flame className="w-3.5 h-3.5 text-[#00F59B]" />
                    <span>#01 TRENDING CUT</span>
                  </span>
                  <span className="text-[10px] font-mono text-neutral-400">
                    {heroFeatured.format || "TV"} • {heroFeatured.seasonYear || "2024"}
                  </span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-none drop-shadow-md">
                  {heroFeatured.title?.english || heroFeatured.title?.romaji}
                </h1>

                {heroFeatured.description && (
                  <p className="text-xs sm:text-sm text-neutral-300 line-clamp-2 leading-relaxed">
                    {heroFeatured.description.replace(/<[^>]*>/g, "")}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {heroFeatured.averageScore && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur-md border border-[#00F59B]/30 text-[#00F59B] text-xs font-mono font-bold">
                      <Star className="w-3.5 h-3.5 fill-[#00F59B]" />
                      <span>{(heroFeatured.averageScore / 20).toFixed(1)} / 5.0</span>
                    </div>
                  )}

                  <Link
                    href={`/anime/${heroFeatured.id}`}
                    className="px-5 py-2 bg-[#00F59B] hover:bg-[#34fab1] text-black font-mono font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_16px_rgba(0,245,155,0.3)] transition-all flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect Cut</span>
                  </Link>

                  <button
                    onClick={() => setSelectedAnimeForLog(heroFeatured)}
                    className="px-4 py-2 bg-white/[0.05] hover:bg-white/[0.1] text-white border border-white/[0.12] font-mono text-xs uppercase tracking-wider rounded-xl transition-all"
                  >
                    + Log Review
                  </button>
                </div>
              </div>
            </div>

            {/* Right Stacked Panels */}
            <div className="lg:col-span-4 flex flex-col gap-4">
              <div className="flex-1 rounded-2xl p-5 bg-[#0D1015] border border-white/[0.08] flex flex-col justify-between space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#00F59B] flex items-center gap-1">
                    <Quote className="w-3 h-3" />
                    CINEPHILE DISPATCH // EDITORIAL
                  </span>
                  <span className="text-[10px] font-mono text-neutral-400">MAY 2026</span>
                </div>

                <p className="text-xs text-neutral-300 italic leading-relaxed font-serif">
                  &ldquo;A masterclass in narrative tension and pacing. The visual direction in the Trost arc remains peak action anime storytelling.&rdquo;
                </p>

                <div className="flex items-center gap-2.5 pt-2 border-t border-white/[0.06]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
                    alt="critic"
                    className="w-6 h-6 rounded-full object-cover border border-[#00F59B]"
                  />
                  <div className="text-[11px] font-mono">
                    <span className="text-white font-bold">@akira_cinema</span>
                    <span className="text-neutral-400 block text-[9px]">CRITIC INDEX 5.0★</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl p-5 bg-[#0D1015] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-neutral-400 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-[#38BDF8]" />
                    LEDGER TELEMETRY // STATS
                  </span>
                  <span className="text-[9px] font-mono text-[#00F59B]">[ LIVE ]</span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                    <span className="text-xl font-mono font-black text-white">4,281</span>
                    <span className="block text-[9px] font-mono text-neutral-400 uppercase tracking-wider">
                      Diary Logs
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                    <span className="text-xl font-mono font-black text-[#00F59B]">94.2%</span>
                    <span className="block text-[9px] font-mono text-neutral-400 uppercase tracking-wider">
                      Positive Sentiment
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. Main Sections */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Section 01: Now Airing */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#00F59B]" />
              <h2 className="text-sm sm:text-base font-black tracking-wider uppercase text-white font-mono">
                Now Airing // CURRENT SEASON
              </h2>
            </div>
            <Link
              href="/search"
              className="text-[11px] font-mono text-neutral-400 hover:text-[#00F59B] flex items-center gap-1 transition-colors uppercase tracking-wider"
            >
              Browse Catalog <ArrowRight className="w-3 h-3" />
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
              {popularSeason.slice(0, 10).map((anime, index) => (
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

        {/* Section 02: Trending Cuts */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2.5">
              <Flame className="w-4 h-4 text-[#FF3B30]" />
              <h2 className="text-sm sm:text-base font-black tracking-wider uppercase text-white font-mono">
                Trending Cuts // TRENDING
              </h2>
            </div>
            <Link
              href="/search?sort=TRENDING_DESC"
              className="text-[11px] font-mono text-neutral-400 hover:text-[#00F59B] flex items-center gap-1 transition-colors uppercase tracking-wider"
            >
              All Trends <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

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
        </section>

        {/* Section 03: Unified Social Activity Feed (Series + Episode Logs) */}
        <section className="space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2.5">
              <Activity className="w-4 h-4 text-[#38BDF8]" />
              <h2 className="text-sm sm:text-base font-black tracking-wider uppercase text-white font-mono">
                Critical Dispatches // RECENT LOGS (Series & Episode Logs)
              </h2>
            </div>
            <span className="text-[10px] font-mono text-neutral-400">UNIFIED SOCIAL LEDGER</span>
          </div>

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
                        className="w-16 h-24 object-cover rounded-xl shadow border border-white/[0.08] group-hover:scale-105 transition-transform bg-[#1E252B]"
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
                              className="w-5 h-5 rounded-full object-cover border border-[#00F59B]"
                            />
                          </Link>
                          <Link
                            href={`/u/${item.user?.username || "user"}`}
                            className="text-xs font-mono font-bold text-white hover:text-[#00F59B] truncate"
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
        </section>
      </div>

      {/* Quick Log Modal */}
      {selectedAnimeForLog && (
        <LogModal
          anime={selectedAnimeForLog}
          isOpen={!!selectedAnimeForLog}
          onClose={() => setSelectedAnimeForLog(null)}
          onLogSaved={() => {
            getUnifiedActivityFeed(25).then(setActivityFeed);
          }}
        />
      )}
    </div>
  );
}
