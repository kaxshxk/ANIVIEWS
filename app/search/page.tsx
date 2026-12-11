"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search as SearchIcon, Filter, X, Loader2, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import { searchAnime, ANIME_GENRES, ANIME_FORMATS } from "@/lib/anilist";
import { PosterCard } from "@/components/PosterCard";
import { LogModal } from "@/components/LogModal";
import { AniListAnime } from "@/types/koma";

const YEARS = [
  "ALL",
  "2026",
  "2025",
  "2024",
  "2023",
  "2022",
  "2021",
  "2020",
  "2018",
  "2015",
  "2010",
  "2000",
  "1995",
  "1988",
];

const SORTS = [
  { label: "Most Popular", value: "POPULARITY_DESC" },
  { label: "Trending Now", value: "TRENDING_DESC" },
  { label: "Highest Rated", value: "SCORE_DESC" },
  { label: "Release Date", value: "START_DATE_DESC" },
  { label: "Alphabetical", value: "TITLE_ROMAJI" },
];

const VALID_FORMATS = new Set(["ALL", ...ANIME_FORMATS]);
const VALID_GENRES = new Set(["ALL", ...ANIME_GENRES]);
const VALID_SORTS = new Set(SORTS.map((s) => s.value));

function parseValidFormat(raw: string | null): string {
  return raw && VALID_FORMATS.has(raw) ? raw : "ALL";
}

function parseValidGenre(raw: string | null): string {
  return raw && VALID_GENRES.has(raw) ? raw : "ALL";
}

function parseValidYear(raw: string | null): string {
  if (!raw || raw === "ALL") return "ALL";
  return /^\d{4}$/.test(raw) ? raw : "ALL";
}

function parseValidSort(raw: string | null): string {
  return raw && VALID_SORTS.has(raw) ? raw : "POPULARITY_DESC";
}

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialQuery = searchParams.get("q") || "";
  const initialFormat = parseValidFormat(searchParams.get("format"));
  const initialGenre = parseValidGenre(searchParams.get("genre"));
  const initialYear = parseValidYear(searchParams.get("year"));
  const initialSort = parseValidSort(searchParams.get("sort"));

  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [selectedFormat, setSelectedFormat] = useState(initialFormat);
  const [selectedGenre, setSelectedGenre] = useState(initialGenre);
  const [selectedYear, setSelectedYear] = useState(initialYear);
  const [selectedSort, setSelectedSort] = useState(initialSort);

  const [results, setResults] = useState<AniListAnime[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedAnimeForLog, setSelectedAnimeForLog] = useState<AniListAnime | null>(null);
  const lastPushedQsRef = React.useRef<string | null>(null);
  const searchRequestIdRef = React.useRef(0);

  // Synchronize when URL searchParams change externally (e.g. from the top navbar search bar)
  const searchParamsKey = searchParams.toString();
  useEffect(() => {
    if (lastPushedQsRef.current === searchParamsKey) return;
    lastPushedQsRef.current = searchParamsKey;
    const nextQ = searchParams.get("q") || "";
    const nextFormat = parseValidFormat(searchParams.get("format"));
    const nextGenre = parseValidGenre(searchParams.get("genre"));
    const nextYear = parseValidYear(searchParams.get("year"));
    const nextSort = parseValidSort(searchParams.get("sort"));
    const id = requestAnimationFrame(() => {
      setQuery(nextQ);
      setDebouncedQuery(nextQ);
      setSelectedFormat(nextFormat);
      setSelectedGenre(nextGenre);
      setSelectedYear(nextYear);
      setSelectedSort(nextSort);
    });
    return () => cancelAnimationFrame(id);
  }, [searchParamsKey, searchParams]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, 350);
    return () => clearTimeout(handler);
  }, [query]);

  const updateUrl = useCallback(
    (q: string, format: string, genre: string, year: string, sort: string) => {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (format !== "ALL") params.set("format", format);
      if (genre !== "ALL") params.set("genre", genre);
      if (year !== "ALL") params.set("year", year);
      if (sort !== "POPULARITY_DESC") params.set("sort", sort);

      const qs = params.toString();
      lastPushedQsRef.current = qs;
      router.replace(`/search${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [router]
  );

  useEffect(() => {
    let isMounted = true;
    const requestId = ++searchRequestIdRef.current;
    const rafId = requestAnimationFrame(() => {
      if (isMounted && searchRequestIdRef.current === requestId) {
        setLoading(true);
        setSearchError(null);
      }
    });

    const yearNum = selectedYear !== "ALL" ? parseInt(selectedYear, 10) : undefined;

    searchAnime({
      query: debouncedQuery,
      format: selectedFormat !== "ALL" ? selectedFormat : undefined,
      genre: selectedGenre !== "ALL" ? selectedGenre : undefined,
      seasonYear: yearNum,
      sort: selectedSort,
      page: 1,
      perPage: 25,
    })
      .then((data) => {
        if (isMounted && searchRequestIdRef.current === requestId) {
          setResults(data.media || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Search error:", err);
        if (isMounted && searchRequestIdRef.current === requestId) {
          setResults([]);
          setSearchError("Failed to load search results. Please try again.");
          setLoading(false);
        }
      });

    updateUrl(debouncedQuery, selectedFormat, selectedGenre, selectedYear, selectedSort);

    return () => {
      isMounted = false;
      cancelAnimationFrame(rafId);
    };
  }, [debouncedQuery, selectedFormat, selectedGenre, selectedYear, selectedSort, updateUrl]);

  const handleResetFilters = () => {
    setQuery("");
    setDebouncedQuery("");
    setSelectedFormat("ALL");
    setSelectedGenre("ALL");
    setSelectedYear("ALL");
    setSelectedSort("POPULARITY_DESC");
  };

  const hasActiveFilters =
    query !== "" ||
    selectedFormat !== "ALL" ||
    selectedGenre !== "ALL" ||
    selectedYear !== "ALL" ||
    selectedSort !== "POPULARITY_DESC";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#00E054] px-2.5 py-1 rounded bg-[#00E054]/10 border border-[#00E054]/30 flex items-center gap-1.5 shadow-[0_0_10px_rgba(0,224,84,0.15)]">
                <Sparkles className="w-3 h-3 text-[#00E054]" />
                <span>CATALOG ARCHIVE</span>
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Search Anime Catalog
            </h1>
            <p className="text-sm font-sans text-[#9AB0C2] mt-1.5">
              Query over 18,000+ animation cuts via AniList GraphQL public interface.
            </p>
          </div>

          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono text-[#9AB0C2] hover:text-white bg-[#1E252B] hover:bg-[#262F38] border border-[#2C3640] transition-colors self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Large Prominent Search Input */}
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type English, Romaji or anime title..."
            className="w-full bg-[#1E252B] border border-[#2C3640] hover:border-[#384552] focus:border-[#00E054] rounded-2xl pl-12 pr-12 py-4 text-base text-white placeholder-[#677B8C] focus:outline-none focus:ring-2 focus:ring-[#00E054]/20 transition-all font-mono shadow-inner"
          />
          <SearchIcon className="w-5 h-5 text-[#9AB0C2] absolute left-4 top-4.5 pointer-events-none" />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-4 top-4.5 p-1 rounded-md text-[#677B8C] hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Control Deck Panel */}
      <div className="p-5 rounded-2xl bg-[#1E252B] border border-[#2C3640] shadow-xl space-y-4">
        <div className="flex items-center justify-between text-xs font-mono text-[#9AB0C2] border-b border-[#2C3640] pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#00E054]" />
            <span className="font-bold uppercase tracking-wider text-white">Filter Parameters</span>
          </div>
          <span className="text-[11px] text-[#677B8C]">AniList GraphQL Index</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Format Selector */}
          <div>
            <label className="block text-[10px] font-mono font-bold text-[#9AB0C2] uppercase tracking-wider mb-1.5">
              Format
            </label>
            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="w-full custom-select bg-[#14181C] border border-[#2C3640] hover:border-[#384552] focus:border-[#00E054] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none transition-colors cursor-pointer"
            >
              {ANIME_FORMATS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          {/* Genre Selector */}
          <div>
            <label className="block text-[10px] font-mono font-bold text-[#9AB0C2] uppercase tracking-wider mb-1.5">
              Genre
            </label>
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="w-full custom-select bg-[#14181C] border border-[#2C3640] hover:border-[#384552] focus:border-[#00E054] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none transition-colors cursor-pointer"
            >
              <option value="ALL">All Genres</option>
              {ANIME_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Year Selector */}
          <div>
            <label className="block text-[10px] font-mono font-bold text-[#9AB0C2] uppercase tracking-wider mb-1.5">
              Year
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full custom-select bg-[#14181C] border border-[#2C3640] hover:border-[#384552] focus:border-[#00E054] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none transition-colors cursor-pointer"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y === "ALL" ? "All Years" : y}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Order */}
          <div>
            <label className="block text-[10px] font-mono font-bold text-[#9AB0C2] uppercase tracking-wider mb-1.5">
              Sort Order
            </label>
            <select
              value={selectedSort}
              onChange={(e) => setSelectedSort(e.target.value)}
              className="w-full custom-select bg-[#14181C] border border-[#2C3640] hover:border-[#384552] focus:border-[#00E054] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none transition-colors cursor-pointer"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Filter Chips */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#2C3640]/50">
            <span className="text-[10px] font-mono uppercase text-[#677B8C]">Active:</span>
            {query && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#14181C] border border-[#2C3640] text-[11px] font-mono text-[#40BCF4]">
                <span>&quot;{query}&quot;</span>
                <button onClick={() => setQuery("")} className="hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {selectedFormat !== "ALL" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#14181C] border border-[#2C3640] text-[11px] font-mono text-[#00E054]">
                <span>{selectedFormat}</span>
                <button onClick={() => setSelectedFormat("ALL")} className="hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {selectedGenre !== "ALL" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#14181C] border border-[#2C3640] text-[11px] font-mono text-[#FF8000]">
                <span>{selectedGenre}</span>
                <button onClick={() => setSelectedGenre("ALL")} className="hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {selectedYear !== "ALL" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#14181C] border border-[#2C3640] text-[11px] font-mono text-purple-400">
                <span>{selectedYear}</span>
                <button onClick={() => setSelectedYear("ALL")} className="hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Results Header Status */}
      <div>
        <div className="flex items-center justify-between mb-6 border-b border-[#2C3640] pb-3 font-mono text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00E054]" />
            <span className="font-bold text-white tracking-wider">
              {loading ? "SEARCHING ARCHIVE..." : `${results.length} TITLES MATCHED`}
            </span>
          </div>
          {loading && <Loader2 className="w-4 h-4 text-[#00E054] animate-spin" />}
        </div>

        {/* Results Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5 gap-5 sm:gap-6">
            {Array.from({ length: 15 }).map((_, i) => (
              <div key={i} className="aspect-[3/4.2] bg-[#1E252B] animate-pulse rounded-xl border border-[#2C3640]" />
            ))}
          </div>
        ) : searchError ? (
          <div className="text-center py-16 bg-[#1E252B] rounded-2xl border border-red-500/30 p-8 space-y-3 font-mono shadow-xl">
            <h3 className="text-base font-bold text-red-400 uppercase tracking-wider">Search unavailable</h3>
            <p className="text-xs text-[#9AB0C2] max-w-md mx-auto leading-relaxed">
              {searchError}
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-20 bg-[#1E252B] rounded-2xl border border-[#2C3640] p-8 space-y-4 font-mono shadow-xl">
            <Filter className="w-10 h-10 text-[#677B8C] mx-auto" />
            <h3 className="text-base font-bold text-white uppercase tracking-wider">No matching anime cuts found</h3>
            <p className="text-xs text-[#9AB0C2] max-w-md mx-auto leading-relaxed">
              No entries matched your current query or filter criteria. Try searching for an alternate title or clearing filters.
            </p>
            <button
              onClick={handleResetFilters}
              className="px-5 py-2.5 bg-[#00E054] hover:bg-[#00F55C] text-black rounded-xl text-xs font-bold tracking-wider uppercase transition-all shadow-[0_0_16px_rgba(0,224,84,0.25)]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5 gap-5 sm:gap-6">
            {results.map((anime, index) => (
              <PosterCard
                key={anime.id}
                anime={anime}
                rank={index + 1}
                onQuickLog={() => setSelectedAnimeForLog(anime)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quick Log Modal */}
      {selectedAnimeForLog && (
        <LogModal
          anime={selectedAnimeForLog}
          isOpen={!!selectedAnimeForLog}
          onClose={() => setSelectedAnimeForLog(null)}
        />
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs font-mono text-[#9AB0C2]">SCANNING ARCHIVE...</div>}>
      <SearchContent />
    </Suspense>
  );
}
