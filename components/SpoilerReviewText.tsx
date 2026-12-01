"use client";

import React, { useState } from "react";
import { AlertTriangle, Eye, EyeOff } from "lucide-react";

interface SpoilerReviewTextProps {
  text: string;
  hasSpoilers: boolean;
  className?: string;
}

export const SpoilerReviewText: React.FC<SpoilerReviewTextProps> = ({
  text,
  hasSpoilers,
  className = "",
}) => {
  const [isRevealed, setIsRevealed] = useState(false);

  if (!hasSpoilers) {
    return (
      <p className={`text-xs sm:text-sm text-[#9AB0C2] leading-relaxed font-sans ${className}`}>
        {text}
      </p>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <div
        onClick={() => setIsRevealed(!isRevealed)}
        className="relative cursor-pointer group rounded-lg overflow-hidden select-none transition-all"
        title={isRevealed ? "Click to re-blur spoiler" : "Click to view spoiler"}
      >
        {/* Review text blurred or unblurred */}
        <p
          className={`text-xs sm:text-sm text-[#9AB0C2] leading-relaxed font-sans p-2 rounded-lg bg-[#14181C]/60 border border-[#2C3640] transition-all duration-300 ${
            !isRevealed ? "filter blur-sm md:blur-[5px] opacity-40 select-none" : "filter-none opacity-100"
          }`}
        >
          {text}
        </p>

        {/* Reddit-style Centered Spoiler Pill Overlay */}
        {!isRevealed && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px] rounded-lg transition-opacity group-hover:bg-black/30">
            <span className="px-3 py-1.5 rounded-full bg-[#1E252B] border border-amber-500/40 text-amber-400 text-xs font-semibold flex items-center gap-1.5 shadow-xl group-hover:scale-105 transition-transform">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>Spoiler • Click to see</span>
            </span>
          </div>
        )}

        {/* Small badge to re-blur if revealed */}
        {isRevealed && (
          <div className="mt-1 flex justify-end">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsRevealed(false);
              }}
              className="text-[10px] text-gray-500 hover:text-amber-400 flex items-center gap-1 transition-colors"
            >
              <EyeOff className="w-3 h-3" />
              <span>Hide spoiler</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
