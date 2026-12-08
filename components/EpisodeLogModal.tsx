"use client";

import React, { useState, useEffect } from "react";
import { X, Heart, AlertTriangle, Trash2, Check, Film, Calendar } from "lucide-react";
import { HalfStarRating } from "./HalfStarRating";
import { AniListAnime, EpisodeLog } from "@/types/koma";
import { upsertEpisodeLog, deleteEpisodeLog, getUserEpisodeLog, getAuthenticatedUser } from "@/lib/koma-store";

interface EpisodeLogModalProps {
  anime: AniListAnime;
  episodeNumber: number;
  episodeTitle?: string;
  thumbnail?: string;
  isOpen: boolean;
  onClose: () => void;
  onLogSaved?: (log: EpisodeLog) => void;
  onLogDeleted?: (logId: string) => void;
}

export const EpisodeLogModal: React.FC<EpisodeLogModalProps> = ({
  anime,
  episodeNumber,
  episodeTitle,
  thumbnail,
  isOpen,
  onClose,
  onLogSaved,
  onLogDeleted,
}) => {
  const [existingLogId, setExistingLogId] = useState<string | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [liked, setLiked] = useState<boolean>(false);
  const [watchedDate, setWatchedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [reviewText, setReviewText] = useState<string>("");
  const [hasSpoilers, setHasSpoilers] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    getUserEpisodeLog(anime.id, episodeNumber).then((log) => {
      if (!isMounted) return;
      if (log) {
        setExistingLogId(log.id);
        setRating(log.rating);
        setLiked(log.liked);
        setWatchedDate(log.watched_date);
        setReviewText(log.review_text || "");
        setHasSpoilers(log.has_spoilers);
      } else {
        setExistingLogId(null);
        setRating(null);
        setLiked(false);
        setWatchedDate(new Date().toISOString().split("T")[0]);
        setReviewText("");
        setHasSpoilers(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [anime.id, episodeNumber, isOpen]);

  if (!isOpen) return null;

  const animeTitle = anime.title?.english || anime.title?.romaji || "Anime";
  const displayEpTitle = episodeTitle || `Episode ${episodeNumber}`;

  const handleSave = async () => {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      window.dispatchEvent(new CustomEvent("koma:open-auth-modal"));
      return;
    }
    try {
      setIsSaving(true);
      const saved = await upsertEpisodeLog(
        {
          id: existingLogId || undefined,
          anilist_id: anime.id,
          episode_number: episodeNumber,
          rating,
          liked,
          review_text: reviewText,
          has_spoilers: hasSpoilers,
          watched_date: watchedDate,
        },
        anime,
        displayEpTitle,
        thumbnail
      );

      if (onLogSaved) onLogSaved(saved);
      onClose();
    } catch (err) {
      console.error("Failed to save episode log:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!existingLogId) return;
    if (!confirm(`Delete your log for Episode ${episodeNumber}?`)) return;

    try {
      setIsSaving(true);
      await deleteEpisodeLog(existingLogId);
      if (onLogDeleted) onLogDeleted(existingLogId);
      onClose();
    } catch (err) {
      console.error("Failed to delete episode log:", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg flex flex-col rounded-2xl bg-[#0D1015] border border-white/[0.12] shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden text-[#F4F6F8] font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative p-5 border-b border-white/[0.08] bg-[#08090B]/90 flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            {thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thumbnail}
                alt={displayEpTitle}
                className="w-16 h-10 object-cover rounded-md border border-white/[0.12]"
              />
            ) : (
              <div className="w-12 h-10 rounded-md bg-[#141820] border border-white/[0.10] flex items-center justify-center font-bold text-xs text-[#00F59B]">
                EP {episodeNumber}
              </div>
            )}
            <div className="overflow-hidden space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-bold tracking-widest uppercase text-[#00F59B] px-1.5 py-0.5 rounded bg-[#00F59B]/10 border border-[#00F59B]/30">
                  [ EPISODE {episodeNumber} ]
                </span>
              </div>
              <h3 className="text-sm font-bold text-white truncate" title={displayEpTitle}>
                {displayEpTitle}
              </h3>
              <p className="text-[11px] text-neutral-400 truncate">{animeTitle}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 text-xs">
          {/* Watched Date */}
          <div>
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5">
              Date Watched
            </label>
            <input
              type="date"
              value={watchedDate}
              onChange={(e) => setWatchedDate(e.target.value)}
              className="w-full bg-[#08090B] border border-white/[0.10] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00F59B]"
            />
          </div>

          {/* Half Star Rating & Like */}
          <div className="p-4 rounded-xl bg-[#08090B] border border-white/[0.08] flex items-center justify-between gap-4">
            <div>
              <span className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-2">
                Episode Rating
              </span>
              <HalfStarRating
                rating={rating}
                onChange={(val) => setRating(val)}
                size="lg"
                showValue={true}
              />
            </div>

            <button
              type="button"
              onClick={() => setLiked(!liked)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                liked
                  ? "bg-[#FF3B30]/20 text-[#FF3B30] border-[#FF3B30]/50 shadow-[0_0_12px_rgba(255,59,48,0.3)]"
                  : "bg-white/[0.03] text-neutral-400 border-white/[0.08] hover:text-white"
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${liked ? "fill-[#FF3B30] text-[#FF3B30]" : ""}`} />
              <span>{liked ? "Liked" : "Like"}</span>
            </button>
          </div>

          {/* Micro Review / Thoughts */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
                Episode Micro-Review
              </label>
              <span className="text-[10px] text-neutral-500">Max 500 chars</span>
            </div>
            <textarea
              rows={3}
              maxLength={500}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="What stood out in this episode? The animation climax, cliffhanger, voice acting..."
              className="w-full bg-[#08090B] border border-white/[0.10] rounded-xl p-3 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-[#00F59B] resize-none leading-relaxed font-sans"
            />
          </div>

          {/* Spoiler Checkbox */}
          <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-neutral-400 hover:text-white">
            <input
              type="checkbox"
              checked={hasSpoilers}
              onChange={(e) => setHasSpoilers(e.target.checked)}
              className="rounded bg-[#08090B] border-white/20 text-[#00F59B] focus:ring-0"
            />
            <span className="flex items-center gap-1 text-[11px] text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5" />
              Contains Episode Spoilers
            </span>
          </label>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#08090B] border-t border-white/[0.08] flex items-center justify-between text-xs">
          <div>
            {existingLogId && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSaving}
                className="flex items-center gap-1 text-rose-400 hover:text-rose-300 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Log</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-neutral-400 hover:text-white rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-1.5 px-5 py-2 font-black text-black bg-[#00F59B] hover:bg-[#34fab1] rounded-xl shadow-[0_0_16px_rgba(0,245,155,0.3)] transition-all disabled:opacity-50"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{isSaving ? "SAVING..." : existingLogId ? "UPDATE LOG" : "STAMP EPISODE"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
