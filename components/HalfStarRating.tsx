"use client";

import React, { useState } from "react";
import { Star } from "lucide-react";

interface HalfStarRatingProps {
  rating: number | null; // 0.5 to 5.0
  onChange?: (rating: number | null) => void;
  readOnly?: boolean;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
}

export const HalfStarRating: React.FC<HalfStarRatingProps> = ({
  rating,
  onChange,
  readOnly = false,
  size = "md",
  showValue = false,
}) => {
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const activeRating = hoverRating !== null ? hoverRating : rating || 0;

  const pixelSizes = {
    sm: 14,
    md: 16,
    lg: 22,
  };

  const handleMouseMove = (starIndex: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (readOnly || !onChange) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const isLeftHalf = x < rect.width / 2;
    const value = isLeftHalf ? starIndex + 0.5 : starIndex + 1.0;
    setHoverRating(value);
  };

  const handleClick = (starIndex: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (readOnly || !onChange) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const isLeftHalf = x < rect.width / 2;
    const value = isLeftHalf ? starIndex + 0.5 : starIndex + 1.0;

    if (rating === value) {
      onChange(null);
    } else {
      onChange(value);
    }
  };

  const px = pixelSizes[size];

  return (
    <div
      className="inline-flex items-center gap-1.5 select-none"
      onMouseLeave={() => !readOnly && setHoverRating(null)}
    >
      <div className="flex items-center gap-0.5">
        {[0, 1, 2, 3, 4].map((index) => {
          const starNumber = index + 1;
          const isFull = activeRating >= starNumber;
          const isHalf = !isFull && activeRating >= index + 0.5;

          return (
            <div
              key={index}
              className={`relative ${readOnly ? "cursor-default" : "cursor-pointer"} shrink-0`}
              style={{ width: px, height: px }}
              onMouseMove={(e) => handleMouseMove(index, e)}
              onClick={(e) => handleClick(index, e)}
            >
              {/* Background empty star */}
              <Star
                size={px}
                strokeWidth={1.5}
                className="text-[var(--star-empty,rgba(255,255,255,0.18))] shrink-0 transition-colors"
                style={{ width: px, height: px }}
              />

              {/* Luminous Half or Full Overlay with strict clipping */}
              {(isFull || isHalf) && (
                <div
                  className="absolute top-0 left-0 bottom-0 overflow-hidden pointer-events-none"
                  style={{ width: isFull ? "100%" : "50%" }}
                >
                  <Star
                    size={px}
                    strokeWidth={1.5}
                    className="shrink-0 max-w-none fill-[#00E054] text-[#00E054] drop-shadow-[0_0_6px_rgba(0,224,84,0.45)]"
                    style={{
                      width: px,
                      height: px,
                      minWidth: px,
                      maxWidth: "none",
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showValue && (
        <span className="text-[11px] font-mono font-bold text-[#00E054] ml-1 tabular-nums">
          {activeRating > 0 ? activeRating.toFixed(1) : "—"}
        </span>
      )}
    </div>
  );
};
