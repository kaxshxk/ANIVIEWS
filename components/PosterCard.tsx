"use client";

import React from "react";
import Link from "next/link";
import { Star, Plus, Eye } from "lucide-react";
import { AniListAnime, AnimeCache } from "@/types/koma";

interface PosterCardProps {
  anime: AniListAnime | AnimeCache | {
    id?: number;
    anilist_id?: number;
    title?: { romaji?: string; english?: string | null };
    title_romaji?: string;
    title_en?: string | null;
    coverImage?: { large?: string; extraLarge?: string };
    cover_url?: string | null;
    format?: string | null;
    seasonYear?: number | null;
    season_year?: number | null;
    averageScore?: number | null;
    cached_avg_rating?: number | null;
  };
  size?: "sm" | "md" | "lg";
  showRating?: boolean;
  onQuickLog?: (animeId: number) => void;
  className?: string;
  rank?: number;
}

export const PosterCard: React.FC<PosterCardProps> = ({
  anime,
  size = "md",
  showRating = true,
  onQuickLog,
  className = "",
  rank,
}) => {
  const id = ("id" in anime && anime.id) || ("anilist_id" in anime && anime.anilist_id) || 0;

  const title =
    ("title" in anime && anime.title?.english) ||
    ("title_en" in anime && anime.title_en) ||
    ("title" in anime && anime.title?.romaji) ||
    ("title_romaji" in anime && anime.title_romaji) ||
    "Untitled Anime";

  const coverUrl =
    ("coverImage" in anime && (anime.coverImage?.extraLarge || anime.coverImage?.large)) ||
    ("cover_url" in anime && anime.cover_url) ||
    "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&auto=format&fit=crop&q=80";

  const format = anime.format || "TV";
  const year =
    ("seasonYear" in anime && anime.seasonYear) ||
    ("season_year" in anime && anime.season_year) ||
    null;

  const score =
    ("averageScore" in anime && anime.averageScore ? (anime.averageScore / 20).toFixed(1) : null) ||
    ("cached_avg_rating" in anime && anime.cached_avg_rating ? anime.cached_avg_rating.toFixed(1) : null);

  const sizeClasses = {
    sm: "w-28 text-xs",
    md: "w-full text-xs sm:text-sm",
    lg: "w-full text-sm",
  };

  return (
    <div className={`group relative flex flex-col ${sizeClasses[size]} ${className}`}>
      {/* Outer Manga Panel Box */}
      <div className="relative aspect-[3/4.2] w-full overflow-hidden rounded-none bg-[#1E252B] border border-[#2C3640] transition-all duration-300 ease-out group-hover:border-[#00E054]/50 group-hover:shadow-[0_12px_32px_-8px_rgba(0,224,84,0.22)] group-hover:-translate-y-1">
        <Link href={`/anime/${id}`} className="block w-full h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverUrl}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 group-hover:brightness-105"
          />

          {/* Cinematic Scrim Gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#14181C] via-[#14181C]/25 to-transparent opacity-75 group-hover:opacity-85 transition-opacity" />

          {/* Top-Left: Archival Format & Rank */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
            {format && (
              <span className="px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider bg-black/80 backdrop-blur-md text-white/90 rounded border border-white/10">
                {format.replace("_", " ")}
              </span>
            )}
            {rank && (
              <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold text-[#00E054] bg-[#00E054]/10 backdrop-blur-md rounded border border-[#00E054]/30">
                #{rank < 10 ? `0${rank}` : rank}
              </span>
            )}
          </div>

          {/* Top-Right: Minimalist Score Seal */}
          {showRating && score && (
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded bg-black/80 backdrop-blur-md border border-[#00E054]/30 text-[#00E054] shadow-sm z-10">
              <Star className="w-2.5 h-2.5 fill-[#00E054]" />
              <span className="text-[11px] font-mono font-bold">{score}</span>
            </div>
          )}
        </Link>

        {/* Quick Action Drawer on Hover */}
        <div className="absolute bottom-2.5 inset-x-2.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-2 group-hover:translate-y-0 z-20 pointer-events-auto">
          {onQuickLog ? (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onQuickLog(id);
              }}
              className="flex-1 py-1.5 px-2 rounded-lg bg-[#00E054] hover:bg-[#00F55C] text-black text-[11px] font-mono font-bold tracking-wider transition-all flex items-center justify-center gap-1 shadow-lg"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Log</span>
            </button>
          ) : (
            <Link
              href={`/anime/${id}`}
              className="flex-1 py-1.5 px-2 rounded-lg bg-[#00E054] hover:bg-[#00F55C] text-black text-[11px] font-mono font-bold tracking-wider transition-all flex items-center justify-center gap-1 shadow-lg"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View</span>
            </Link>
          )}

          <Link
            href={`/anime/${id}`}
            className="p-1.5 rounded-lg bg-black/80 backdrop-blur-md text-white/80 hover:text-white border border-white/20 transition-colors"
            title="Inspect anime cut"
          >
            <Eye className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Typography Metadata Below Poster */}
      <div className="mt-2.5 space-y-0.5 px-0.5">
        <Link
          href={`/anime/${id}`}
          className="text-xs sm:text-sm font-bold text-white hover:text-[#00E054] line-clamp-1 transition-colors tracking-tight"
          title={title}
        >
          {title}
        </Link>
        <div className="flex items-center justify-between text-[11px] font-mono text-[#9AB0C2]">
          <span>{year || "2024"}</span>
          <span className="uppercase text-[9px] tracking-wider text-[#677B8C]">
            {format}
          </span>
        </div>
      </div>
    </div>
  );
};
