"use client";

import React, { useState, useEffect } from "react";
import { X, Heart, Repeat, AlertTriangle, Trash2, Check, Film, Calendar, Hash } from "lucide-react";
import { HalfStarRating } from "./HalfStarRating";
import { AniListAnime, WatchStatus, WatchLog } from "@/types/koma";
import { upsertWatchLog, deleteWatchLog, getAnimeUserLog, getCurrentUser, getAuthenticatedUser, updateProfile, todayLocal } from "@/lib/koma-store";

interface LogModalProps {
  anime: AniListAnime;
  isOpen: boolean;
  onClose: () => void;
  onLogSaved?: (log: WatchLog) => void;
  onLogDeleted?: (logId: string) => void;
  defaultCompleted?: boolean;
}

export const LogModal: React.FC<LogModalProps> = ({
  anime,
  isOpen,
  onClose,
  onLogSaved,
  onLogDeleted,
  defaultCompleted = false,
}) => {
  const [existingLogId, setExistingLogId] = useState<string | null>(null);
  const [status, setStatus] = useState<WatchStatus>("completed");
  const [rating, setRating] = useState<number | null>(null);
  const [liked, setLiked] = useState<boolean>(false);
  const [rewatch, setRewatch] = useState<boolean>(false);
  const [episodesWatched, setEpisodesWatched] = useState<number>(anime.episodes || 1);
  const [watchedDate, setWatchedDate] = useState<string>(todayLocal());
  const [reviewText, setReviewText] = useState<string>("");
  const [hasSpoilers, setHasSpoilers] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isFavorite, setIsFavorite] = useState<boolean>(false);
  const [favoriteLoading, setFavoriteLoading] = useState<boolean>(false);
  const [favoriteError, setFavoriteError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    getCurrentUser().then((user) => {
      if (isMounted) {
        setIsFavorite(Boolean(user?.four_favorites?.includes(anime.id)));
      }
    });

    getAnimeUserLog(anime.id).then((log) => {
      if (!isMounted) return;
      if (log) {
        setExistingLogId(log.id);
        const shouldComplete = defaultCompleted && log.status !== "completed";
        setStatus(shouldComplete ? "completed" : log.status);
        setRating(log.rating);
        setLiked(log.liked);
        setRewatch(log.rewatch);
        setEpisodesWatched(
          shouldComplete
            ? Math.max(log.episodes_watched || 0, anime.episodes || 1)
            : log.episodes_watched
        );
        setWatchedDate(log.watched_date);
        setReviewText(log.review_text || "");
        setHasSpoilers(log.has_spoilers);
      } else {
        setExistingLogId(null);
        const shouldDefaultCompleted =
          defaultCompleted || !(anime.episodes && anime.episodes > 1);
        setStatus(shouldDefaultCompleted ? "completed" : "watching");
        setRating(null);
        setLiked(false);
        setRewatch(false);
        setEpisodesWatched(shouldDefaultCompleted ? anime.episodes || 1 : 1);
        setWatchedDate(todayLocal());
        setReviewText("");
        setHasSpoilers(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [anime.id, anime.episodes, isOpen, defaultCompleted]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const totalEpisodes = anime.episodes || 0;

  const handleSave = async () => {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      window.dispatchEvent(new CustomEvent("koma:open-auth-modal"));
      return;
    }
    try {
      setIsSaving(true);
      const saved = await upsertWatchLog(
        {
          id: existingLogId || undefined,
          anilist_id: anime.id,
          status,
          episodes_watched: episodesWatched,
          rating,
          liked,
          rewatch,
          review_text: reviewText,
          has_spoilers: hasSpoilers,
          watched_date: watchedDate,
        },
        anime
      );

      if (onLogSaved) onLogSaved(saved);
      onClose();
    } catch (err) {
      console.error("Failed to save log:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!existingLogId) return;
    if (!confirm("Remove this entry from your anime ledger?")) return;

    try {
      setIsSaving(true);
      await deleteWatchLog(existingLogId);
      if (onLogDeleted) onLogDeleted(existingLogId);
      onClose();
    } catch (err) {
      console.error("Failed to delete log:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const title = anime.title?.english || anime.title?.romaji || "Anime";
  const coverUrl = anime.coverImage?.large || anime.coverImage?.extraLarge;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        className="relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-[#1E252B] border border-white/[0.12] shadow-[0_24px_64px_rgba(0,0,0,0.8)] overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Storyboard Cue Sheet Header */}
        <div className="relative p-5 bg-[#14181C]/90 flex items-center justify-between">
          <div className="flex items-center gap-3.5 overflow-hidden">
            {coverUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverUrl}
                alt={title}
                className="w-11 h-15 object-cover shadow border border-[#2C3640]"
              />
            )}
            <div className="overflow-hidden space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-mono font-bold tracking-widest uppercase text-[#00E054] px-1.5 py-0.5 rounded bg-[#00E054]/10 border border-[#00E054]/30">
                  {existingLogId ? "[ LOG ENTRY ]" : "[ CUT SHEET ]"}
                </span>
                <span className="text-[10px] font-mono text-[#9AB0C2]">
                  ID: #{anime.id}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-white truncate" title={title}>
                {title}
              </h2>
              <span className="text-[11px] font-mono text-[#9AB0C2]">
                {anime.seasonYear || "YEAR"} • {anime.format || "TV"} • {totalEpisodes > 0 ? `${totalEpisodes} EPS` : "RUNNING"}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9AB0C2] hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Log Date */}
          <div>
            <label className="block text-[10px] font-mono font-bold text-[#9AB0C2] uppercase tracking-widest mb-1.5">
              Log Date
            </label>
            <input
              type="date"
              value={watchedDate}
              onChange={(e) => setWatchedDate(e.target.value)}
              className="w-full bg-[#14181C] border border-[#2C3640] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#00E054]"
            />
          </div>

          {/* Episode Progress Counter */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-[10px] font-mono font-bold text-[#9AB0C2] uppercase tracking-widest">
                Episode Number
              </span>
              <span className="text-xs font-mono text-[#9AB0C2]">
                {episodesWatched} / {totalEpisodes > 0 ? totalEpisodes : "—"} eps
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#14181C] border border-white/[0.1]">

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setEpisodesWatched((p) => Math.max(0, p - 1))}
                className="w-8 h-8 shrink-0 rounded-lg bg-white/[0.04] border border-[#2C3640] text-[#9AB0C2] hover:text-white hover:border-[#00E054] flex items-center justify-center font-bold text-base transition-colors"
              >
                -
              </button>
              <input
                type="number"
                min={0}
                max={totalEpisodes > 0 ? totalEpisodes : 9999}
                value={episodesWatched}
                onChange={(e) => {
                  const nextVal = Math.max(0, parseInt(e.target.value) || 0);
                  setEpisodesWatched(nextVal);
                  if (totalEpisodes > 0 && nextVal >= totalEpisodes) {
                    setStatus("completed");
                  }
                }}
                className="flex-1 min-w-0 text-center bg-transparent border border-[#2C3640] rounded-lg py-1 text-sm font-mono font-black text-white focus:outline-none focus:border-[#00E054] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                type="button"
                onClick={() => {
                  const nextVal =
                    totalEpisodes > 0
                      ? Math.min(totalEpisodes, episodesWatched + 1)
                      : episodesWatched + 1;
                  setEpisodesWatched(nextVal);
                  if (totalEpisodes > 0 && nextVal >= totalEpisodes) {
                    setStatus("completed");
                  }
                }}
                className="w-8 h-8 shrink-0 rounded-lg bg-white/[0.04] border border-[#2C3640] text-[#9AB0C2] hover:text-white hover:border-[#00E054] flex items-center justify-center font-bold text-base transition-colors"
              >
                +
              </button>

              {totalEpisodes > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setEpisodesWatched(totalEpisodes);
                    setStatus("completed");
                  }}
                  className="text-[11px] font-mono text-[#00E054] hover:underline ml-auto font-bold"
                >
                  All ({totalEpisodes})
                </button>
              )}
            </div>
          </div>
          </div>

          {/* Rating & Favorites / Rewatch */}
          <div>
            <label className="block text-[10px] font-mono font-bold text-[#9AB0C2] uppercase tracking-widest mb-1.5">
              Episode Rating
            </label>
            <div className="p-4 rounded-xl bg-[#14181C] border border-white/[0.1] flex flex-wrap items-center justify-between gap-4">
            <div>
              <HalfStarRating
                rating={rating}
                onChange={(val) => setRating(val)}
                size="lg"
                showValue={true}
              />
            </div>

            <div className="flex items-center gap-2.5">
              {/* Add / Added to Favorites */}
              <button
                type="button"
                disabled={favoriteLoading}
                onClick={async () => {
                  setFavoriteLoading(true);
                  setFavoriteError(null);
                  try {
                    const user = await getAuthenticatedUser();
                    if (!user) {
                      window.dispatchEvent(new CustomEvent("koma:open-auth-modal"));
                      return;
                    }
                    const currentFavs = user?.four_favorites || [];
                    if (!isFavorite && currentFavs.length >= 4) {
                      setFavoriteError("You can only have up to 4 favorites.");
                      return;
                    }
                    const nextFavs = isFavorite
                      ? currentFavs.filter((id) => id !== anime.id)
                      : [...currentFavs.filter((id) => id !== anime.id), anime.id];
                    await updateProfile({ four_favorites: nextFavs });
                    setIsFavorite(!isFavorite);
                  } catch (err) {
                    const msg = err instanceof Error ? err.message : "Failed to update favorites.";
                    setFavoriteError(msg);
                  } finally {
                    setFavoriteLoading(false);
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all border ${
                  isFavorite
                    ? "bg-[#FF4757]/20 text-[#FF4757] border-[#FF4757]/50 shadow-[0_0_12px_rgba(255,71,87,0.3)]"
                    : "bg-white/[0.03] text-[#9AB0C2] border-[#2C3640] hover:text-white"
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isFavorite ? "fill-[#FF4757] text-[#FF4757]" : ""}`} />
                <span>{isFavorite ? "Added to Favorites" : "Add to Favorites"}</span>
              </button>
              {favoriteError && (
                <span className="text-[11px] font-mono text-red-400">{favoriteError}</span>
              )}

              {/* Rewatch */}
              <button
                type="button"
                onClick={() => setRewatch(!rewatch)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all border ${
                  rewatch
                    ? "bg-[#00E054]/20 text-[#00E054] border-[#00E054]/50 shadow-[0_0_12px_rgba(0,224,84,0.25)]"
                    : "bg-white/[0.03] text-[#9AB0C2] border-[#2C3640] hover:text-white"
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>Rewatch</span>
              </button>
            </div>
          </div>
          </div>

          {/* Review Textarea */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-mono font-bold text-[#9AB0C2] uppercase tracking-widest">
                Editorial Review
              </label>
              <span className="text-[10px] font-mono text-[#677B8C]">Supports Markdown</span>
            </div>
            <textarea
              rows={4}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="What made this animation cut memorable? Notes on directing, soundtrack, animation..."
              className="w-full bg-[#14181C] border border-[#2C3640] rounded-xl p-3 text-xs sm:text-sm text-white placeholder-[#677B8C] focus:outline-none focus:border-[#00E054] resize-none leading-relaxed"
            />
          </div>

          {/* Spoiler Caution Strip */}
          <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-[#9AB0C2] hover:text-white">
            <input
              type="checkbox"
              checked={hasSpoilers}
              onChange={(e) => setHasSpoilers(e.target.checked)}
              className="rounded bg-[#14181C] border-[#2C3640] text-[#00E054] focus:ring-0"
            />
            <span className="flex items-center gap-1 font-mono text-[11px] text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5" />
              [ Contains Spoilers ]
            </span>
          </label>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#14181C] flex items-center justify-between">
          <div>
            {existingLogId && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSaving}
                className="flex items-center gap-1 text-xs font-mono text-rose-400 hover:text-rose-300 px-3 py-1.5 rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Entry</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-xs font-mono text-[#9AB0C2] hover:text-white rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-mono font-bold text-black bg-[#00E054] hover:bg-[#00F55C] rounded-xl shadow-[0_0_16px_rgba(0,224,84,0.3)] transition-all disabled:opacity-50"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{isSaving ? "STAMPING..." : existingLogId ? "UPDATE LEDGER" : "STAMP LEDGER"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
