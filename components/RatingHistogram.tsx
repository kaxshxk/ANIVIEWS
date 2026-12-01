"use client";

import React from "react";
import { Star } from "lucide-react";

interface HistogramBar {
  rating: number; // 0.5 to 5.0
  count: number;
  percentage?: number;
}

interface RatingHistogramProps {
  distribution: HistogramBar[];
  totalRatings: number;
  averageRating: number | null;
  className?: string;
}

export const RatingHistogram: React.FC<RatingHistogramProps> = ({
  distribution,
  totalRatings,
  averageRating,
  className = "",
}) => {
  const maxCount = Math.max(...distribution.map((d) => d.count), 1);

  return (
    <div className={`p-5 rounded-2xl bg-[#1E252B] border border-[#2C3640] shadow-xl ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#9AB0C2] font-bold block">
            RATING DISTRIBUTION // COMMUNITY
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-mono font-black text-white">
              {averageRating ? averageRating.toFixed(1) : "—"}
            </span>
            <div className="flex items-center text-[#00E054]">
              <Star className="w-4 h-4 fill-[#00E054]" />
            </div>
            <span className="text-xs font-mono text-[#9AB0C2]">
              ({totalRatings.toLocaleString()} {totalRatings === 1 ? "cut" : "cuts"} logged)
            </span>
          </div>
        </div>
      </div>

      {/* 10-Bar Segmented Phosphor Histogram */}
      <div className="flex items-end justify-between gap-1.5 h-24 pt-3 border-b border-[#2C3640]">
        {distribution.map((item) => {
          const heightPercent =
            maxCount > 0 ? Math.max((item.count / maxCount) * 100, item.count > 0 ? 10 : 4) : 4;
          const isHighest = item.count === maxCount && maxCount > 0;

          return (
            <div
              key={item.rating}
              className="group relative flex-1 flex flex-col items-center justify-end h-full cursor-pointer"
            >
              {/* Tooltip */}
              <div className="absolute -top-8 opacity-0 group-hover:opacity-100 transition-opacity bg-black text-white text-[10px] font-mono py-1 px-1.5 rounded pointer-events-none whitespace-nowrap z-20 shadow-lg border border-white/20">
                ★ {item.rating.toFixed(1)}: {item.count} {item.count === 1 ? "log" : "logs"}
              </div>

              {/* Bar */}
              <div
                style={{ height: `${heightPercent}%` }}
                className={`w-full rounded-t-sm transition-all duration-300 ${
                  item.count === 0
                    ? "bg-white/[0.04] hover:bg-white/[0.08]"
                    : isHighest
                    ? "bg-[#00E054] shadow-[0_0_10px_rgba(0,224,84,0.4)]"
                    : "bg-[#00E054]/75 hover:bg-[#00E054]"
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Axis labels: 0.5 to 5.0 */}
      <div className="flex justify-between items-center text-[10px] text-[#9AB0C2] font-mono mt-2 px-0.5">
        <span>0.5★</span>
        <span>2.5★</span>
        <span>5.0★</span>
      </div>
    </div>
  );
};
