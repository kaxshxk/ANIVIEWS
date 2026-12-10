"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { MessageCircle, Send, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { ReviewComment, Profile } from "@/types/koma";
import { getReviewComments, addReviewComment, deleteReviewComment, getCurrentUser, getAuthenticatedUser } from "@/lib/koma-store";

interface ReviewThreadProps {
  reviewId: string;
  defaultExpanded?: boolean;
}

export const ReviewThread: React.FC<ReviewThreadProps> = ({
  reviewId,
  defaultExpanded = false,
}) => {
  const [comments, setComments] = useState<ReviewComment[]>([]);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [replyText, setReplyText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [nowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    let mounted = true;
    getCurrentUser().then((user) => {
      if (mounted) setCurrentUser(user);
    });
    getReviewComments(reviewId).then((res) => {
      if (mounted) setComments(res);
    });
    return () => {
      mounted = false;
    };
  }, [reviewId]);

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || isSubmitting) return;

    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      window.dispatchEvent(new CustomEvent("koma:open-auth-modal"));
      return;
    }

    setIsSubmitting(true);
    try {
      const newComment = await addReviewComment(reviewId, replyText);
      setComments((prev) => [...prev, newComment]);
      setReplyText("");
      if (!isExpanded) setIsExpanded(true);
    } catch (err) {
      console.error("Failed to post comment:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deleteReviewComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      console.error("Failed to delete comment:", err);
    }
  };

  const formatRelativeTime = (dateStr: string) => {
    try {
      const diffSecs = Math.max(0, Math.floor((nowMs - new Date(dateStr).getTime()) / 1000));
      if (diffSecs < 60) return "just now";
      const diffMins = Math.floor(diffSecs / 60);
      if (diffMins < 60) return `${diffMins}m`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h`;
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays < 7) return `${diffDays}d`;
      return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  return (
    <div className="mt-3 pt-2 border-t border-[#222B35]/70">
      {/* Thread Toggle Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-1.5 text-xs text-[#6F8294] hover:text-[#00E054] transition-colors group select-none"
        >
          <MessageCircle className="w-3.5 h-3.5 group-hover:scale-110 transition-transform text-[#6F8294] group-hover:text-[#00E054]" />
          <span className="font-medium">
            {comments.length === 0
              ? "Reply"
              : comments.length === 1
              ? "1 reply"
              : `${comments.length} replies`}
          </span>
          {comments.length > 0 && (
            isExpanded ? <ChevronUp className="w-3 h-3 text-[#6F8294]" /> : <ChevronDown className="w-3 h-3 text-[#6F8294]" />
          )}
        </button>
      </div>

      {/* Expanded Thread View (X / Twitter style vertical connected replies) */}
      {isExpanded && (
        <div className="mt-3 space-y-3 pl-1">
          {/* Comments List */}
          {comments.length > 0 && (
            <div className="space-y-3 relative">
              {comments.map((comment, idx) => {
                const isLast = idx === comments.length - 1;
                return (
                  <div key={comment.id} className="relative flex gap-3 group/comment">
                    {/* Vertical connecting line like X */}
                    {!isLast && (
                      <div className="absolute left-4 top-8 bottom-0 w-0.5 bg-[#252E38]" />
                    )}

                    {/* Author Avatar */}
                    <div className="relative z-10 flex-shrink-0">
                      <Link href={`/u/${comment.user?.username || "user"}`}>
                        <div className="w-8 h-8 rounded-full overflow-hidden bg-[#1E252B] border border-[#2C3640] hover:border-[#00E054] transition-colors">
                          <Image
                            src={
                              comment.user?.avatar_url ||
                              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
                            }
                            alt={comment.user?.username || "user"}
                            width={32}
                            height={32}
                            className="w-full h-full object-cover"
                            unoptimized
                          />
                        </div>
                      </Link>
                    </div>

                    {/* Comment Content */}
                    <div className="flex-1 min-w-0 bg-[#161B21]/60 rounded-xl p-2.5 border border-[#222B35] group-hover/comment:border-[#2C3640] transition-colors">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Link
                            href={`/u/${comment.user?.username || "user"}`}
                            className="font-medium text-xs text-[#E1E7ED] hover:text-[#00E054] transition-colors truncate"
                          >
                            {comment.user?.username || "user"}
                          </Link>
                          <span className="text-[11px] text-[#6F8294] truncate">
                            @{comment.user?.username || "user"}
                          </span>
                          <span className="text-[10px] text-[#4F6070]">•</span>
                          <span className="text-[11px] text-[#6F8294]">
                            {formatRelativeTime(comment.created_at)}
                          </span>
                        </div>

                        {currentUser && currentUser.id === comment.user_id && (
                          <button
                            type="button"
                            onClick={() => handleDelete(comment.id)}
                            className="opacity-0 group-hover/comment:opacity-100 text-[#6F8294] hover:text-red-400 transition-all p-1"
                            title="Delete reply"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      <p className="mt-1 text-xs text-[#9AB0C2] leading-relaxed break-words font-sans">
                        {comment.comment_text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Inline Reply Input (X Style) */}
          <form onSubmit={handleSubmitReply} className="flex gap-2.5 items-center pt-1">
            <div className="w-8 h-8 rounded-full overflow-hidden bg-[#1E252B] border border-[#2C3640] flex-shrink-0">
              <Image
                src={
                  currentUser?.avatar_url ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
                }
                alt="Your avatar"
                width={32}
                height={32}
                className="w-full h-full object-cover"
                unoptimized
              />
            </div>
            <div className="flex-1 relative flex items-center">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Post your reply..."
                className="w-full bg-[#14181C] text-xs text-[#E1E7ED] placeholder-[#556677] px-3.5 py-2 pr-16 rounded-full border border-[#2C3640] focus:border-[#00E054] focus:outline-none focus:ring-1 focus:ring-[#00E054]/20 transition-all"
              />
              <button
                type="submit"
                disabled={!replyText.trim() || isSubmitting}
                className="absolute right-1.5 px-3 py-1 bg-[#00E054] hover:bg-[#00c94b] disabled:bg-[#222B35] text-black disabled:text-[#556677] font-semibold text-[11px] rounded-full transition-all flex items-center gap-1 disabled:cursor-not-allowed shadow-sm"
              >
                <span>Reply</span>
                <Send className="w-2.5 h-2.5" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
