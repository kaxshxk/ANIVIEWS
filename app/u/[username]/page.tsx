"use client";

import React, { Suspense, useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  User,
  Heart,
  Calendar,
  Tv,
  ListPlus,
  Star,
  Settings,
  Plus,
  Check,
  Search,
  X,
  Repeat,
  BookmarkCheck,
  BookOpen,
  Layers,
  AlertCircle,
  Loader2,
  Camera,
  Upload,
  Trash2,
} from "lucide-react";
import {
  getCurrentUser,
  getProfileByUsername,
  getWatchLogs,
  getUserStats,
  getLists,
  updateProfile,
  DEFAULT_AVATARS,
  isUsernameAvailable,
  getUserUnifiedDiary,
  UnifiedActivityItem,
  upsertWatchLog,
} from "@/lib/koma-store";
import { getAnimeByIds, searchAnime } from "@/lib/anilist";
import { HalfStarRating } from "@/components/HalfStarRating";
import { PosterCard } from "@/components/PosterCard";
import { SpoilerReviewText } from "@/components/SpoilerReviewText";
import { ReviewThread } from "@/components/ReviewThread";
import { Profile, WatchLog, CustomList, AniListAnime } from "@/types/koma";

const AVATAR_PRESETS = [
  { label: "Cinephile", url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80" },
  { label: "Celestial", url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80" },
  { label: "Scholar", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80" },
  { label: "Director", url: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop&q=80" },
  { label: "Cyberpunk", url: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&auto=format&fit=crop&q=80" },
];

function UserProfileContent({
  username,
}: {
  username: string;
}) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const initialTab: "diary" | "watchlist" | "completed" | "watching" | "lists" =
    tabParam === "watchlist" ||
    tabParam === "completed" ||
    tabParam === "watching" ||
    tabParam === "lists"
      ? tabParam
      : "diary";

  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [activeTab, setActiveTab] = useState<
    "diary" | "watchlist" | "completed" | "watching" | "lists"
  >(initialTab);

  useEffect(() => {
    if (
      tabParam === "diary" ||
      tabParam === "watchlist" ||
      tabParam === "completed" ||
      tabParam === "watching" ||
      tabParam === "lists"
    ) {
      const id = requestAnimationFrame(() => setActiveTab(tabParam));
      return () => cancelAnimationFrame(id);
    }
  }, [tabParam]);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [favoriteAnime, setFavoriteAnime] = useState<AniListAnime[]>([]);
  const [logs, setLogs] = useState<WatchLog[]>([]);
  const [unifiedDiary, setUnifiedDiary] = useState<UnifiedActivityItem[]>([]);
  const [userLists, setUserLists] = useState<CustomList[]>([]);
  const [stats, setStats] = useState<{
    totalAnime: number;
    episodesWatched: number;
    listsCount: number;
    ratingDistribution: Array<{ rating: number; count: number }>;
  }>({
    totalAnime: 0,
    episodesWatched: 0,
    listsCount: 0,
    ratingDistribution: [],
  });

  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false);
  const [showAllFavorites, setShowAllFavorites] = useState(false);
  const [activeFavoriteSlot, setActiveFavoriteSlot] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<AniListAnime[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [statusModalTarget, setStatusModalTarget] = useState<"completed" | "watching" | null>(null);
  const [statusSearchQuery, setStatusSearchQuery] = useState("");
  const [statusSearchResults, setStatusSearchResults] = useState<AniListAnime[]>([]);
  const [isStatusSearching, setIsStatusSearching] = useState(false);
  const [isAddingStatusAnime, setIsAddingStatusAnime] = useState(false);

  const router = useRouter();

  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [editUsername, setEditUsername] = useState("");
  const [editAvatarUrl, setEditAvatarUrl] = useState("");
  const [editBioText, setEditBioText] = useState("");
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const handleOpenSettings = () => {
    if (!profile) return;
    setEditUsername(profile.username);
    setEditAvatarUrl(profile.avatar_url || "");
    setEditBioText(profile.bio || "");
    setUsernameError(null);
    setIsSettingsModalOpen(true);
  };

  useEffect(() => {
    if (!isSettingsModalOpen) return;
    const trimmed = editUsername.trim().toLowerCase();
    if (!trimmed) {
      const id = requestAnimationFrame(() => setUsernameError("Username is required."));
      return () => cancelAnimationFrame(id);
    }
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(trimmed)) {
      const id = requestAnimationFrame(() =>
        setUsernameError("Username must be 3-20 characters using letters, numbers, and underscores.")
      );
      return () => cancelAnimationFrame(id);
    }
    if (trimmed === currentUser?.username?.toLowerCase()) {
      const id = requestAnimationFrame(() => setUsernameError(null));
      return () => cancelAnimationFrame(id);
    }

    const rafId = requestAnimationFrame(() => setIsCheckingUsername(true));
    const timer = setTimeout(async () => {
      try {
        const available = await isUsernameAvailable(trimmed, currentUser?.id || "");
        if (!available) {
          setUsernameError(`Username @${trimmed} is already taken by another archivist.`);
        } else {
          setUsernameError(null);
        }
      } catch {
        // ignore
      } finally {
        setIsCheckingUsername(false);
      }
    }, 300);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
    };
  }, [editUsername, isSettingsModalOpen, currentUser]);

  const handleSaveSettings = async () => {
    if (!profile) return;
    const cleanUser = editUsername.trim().toLowerCase();
    if (!cleanUser) {
      setUsernameError("Username cannot be empty.");
      return;
    }
    if (usernameError) return;

    setIsSavingSettings(true);
    try {
      const available = await isUsernameAvailable(cleanUser, currentUser?.id || "");
      if (!available && cleanUser !== currentUser?.username?.toLowerCase()) {
        setUsernameError(`Username @${cleanUser} is already taken by another archivist.`);
        setIsSavingSettings(false);
        return;
      }

      const updated = await updateProfile({
        username: cleanUser,
        avatar_url: editAvatarUrl.trim() || undefined,
        bio: editBioText.trim(),
      });

      setProfile(updated);
      setCurrentUser(updated);
      setIsSettingsModalOpen(false);

      if (cleanUser !== username) {
        router.push(`/u/${encodeURIComponent(cleanUser)}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update profile settings.";
      setUsernameError(msg);
    } finally {
      setIsSavingSettings(false);
    }
  };

  const loadData = async () => {
    const cur = await getCurrentUser();
    setCurrentUser(cur);

    const p =
      cur && cur.username.toLowerCase() === username.toLowerCase()
        ? cur
        : await getProfileByUsername(username);

    if (!p) {
      setProfile(null);
      setNotFound(true);
      return;
    }

    setNotFound(false);
    setProfile(p);

    const favIds = p.four_favorites || [];
    if (favIds.length > 0) {
      getAnimeByIds(favIds).then((items) => {
        const sorted = favIds
          .map((id) => items.find((item) => item.id === id))
          .filter(Boolean) as AniListAnime[];
        setFavoriteAnime(sorted);
      });
    } else {
      setFavoriteAnime([]);
    }

    getWatchLogs({ userId: p.id })
      .then(async (fetchedLogs) => {
        const missingIds = Array.from(
          new Set(fetchedLogs.filter((l) => !l.anime).map((l) => l.anilist_id))
        );
        if (missingIds.length === 0) {
          setLogs(fetchedLogs);
          return;
        }
        const mediaList = await getAnimeByIds(missingIds);
        const mediaMap = new Map(mediaList.map((m) => [m.id, m]));
        setLogs(
          fetchedLogs.map((l) => {
            if (l.anime) return l;
            const m = mediaMap.get(l.anilist_id);
            if (!m) return l;
            return {
              ...l,
              anime: {
                anilist_id: m.id,
                title_en: m.title.english || null,
                title_romaji: m.title.romaji || "Anime",
                cover_url: m.coverImage?.large || null,
                banner_url: m.bannerImage || null,
                format: m.format || "TV",
                episodes: m.episodes ?? null,
                season_year: m.seasonYear ?? null,
                genres: m.genres || [],
                cached_avg_rating: m.averageScore ? m.averageScore / 20 : null,
              },
            };
          })
        );
      })
      .catch(console.error);
    getUserUnifiedDiary(p.id).then(setUnifiedDiary).catch(console.error);
    getUserStats(p.id).then(setStats).catch(console.error);
    getLists(p.id).then(setUserLists).catch(console.error);
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      loadData();
    });
    const handleAuthChanged = () => {
      loadData();
    };
    window.addEventListener("koma:auth-changed", handleAuthChanged);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("koma:auth-changed", handleAuthChanged);
    };
  }, [username]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      const id = requestAnimationFrame(() => setSearchResults([]));
      return () => cancelAnimationFrame(id);
    }
    const handler = setTimeout(() => {
      setIsSearching(true);
      searchAnime({ query: searchQuery, page: 1, perPage: 8 })
        .then((res) => {
          setSearchResults(res.media || []);
          setIsSearching(false);
        })
        .catch(() => setIsSearching(false));
    }, 300);

  return () => clearTimeout(handler);
  }, [searchQuery]);

  const handleSelectFavorite = async (anime: AniListAnime) => {
    if (!profile) return;
    const currentFavs = [...(profile.four_favorites || [])];

    if (activeFavoriteSlot !== null) {
      currentFavs[activeFavoriteSlot] = anime.id;
    } else if (!currentFavs.includes(anime.id)) {
      currentFavs.push(anime.id);
    }

    const updated = await updateProfile({ four_favorites: currentFavs });
    setProfile(updated);
    setIsFavoritesModalOpen(false);
    setActiveFavoriteSlot(null);
    setSearchQuery("");

    getAnimeByIds(updated.four_favorites || []).then((items) => {
      const sorted = (updated.four_favorites || [])
        .map((id) => items.find((item) => item.id === id))
        .filter(Boolean) as AniListAnime[];
      setFavoriteAnime(sorted);
    });
  };

  const isOwner = Boolean(currentUser && profile && currentUser.id === profile.id);
  const watchlistLogs = logs.filter((l) => l.status === "plan_to_watch");
  const completedLogs = logs.filter((l) => l.status === "completed");
  const watchingLogs = logs.filter((l) => l.status === "watching");

  const handleStatusSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusSearchQuery.trim()) return;
    setIsStatusSearching(true);
    try {
      const results = await searchAnime({ query: statusSearchQuery });
      setStatusSearchResults(results.media || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsStatusSearching(false);
    }
  };

  const handleAddAnimeToStatus = async (anime: AniListAnime) => {
    if (!statusModalTarget || !isOwner) return;
    setIsAddingStatusAnime(true);
    try {
      const existing = logs.find((l) => l.anilist_id === anime.id);
      const updated = await upsertWatchLog(
        {
          id: existing?.id,
          anilist_id: anime.id,
          status: statusModalTarget,
          episodes_watched:
            existing?.episodes_watched ??
            (statusModalTarget === "completed" ? anime.episodes || 0 : 0),
          rating: existing?.rating ?? null,
          liked: existing?.liked ?? false,
          rewatch: existing?.rewatch ?? false,
          review_text: existing?.review_text ?? null,
          has_spoilers: existing?.has_spoilers ?? false,
          watched_date: existing?.watched_date,
        },
        anime
      );
      setLogs((prev) => {
        const filtered = prev.filter((l) => l.anilist_id !== anime.id);
        return [updated, ...filtered];
      });
      setStatusModalTarget(null);
      setStatusSearchQuery("");
      setStatusSearchResults([]);
    } catch (err) {
      console.error("Failed to add anime to status:", err);
    } finally {
      setIsAddingStatusAnime(false);
    }
  };

  // Group unified diary items (only entries with a rating or review text) by Month Year
  const diaryEntries = unifiedDiary.filter(
    (item) => item.rating !== null || Boolean(item.review_text?.trim())
  );
  const groupedDiary = diaryEntries.reduce((acc, item) => {
      const [y, m, d] = (item.watched_date || "").split("-").map(Number);
      const date = y && m && d ? new Date(y, m - 1, d) : new Date(item.watched_date);
      const key = !isNaN(date.getTime())
        ? date.toLocaleString("en-US", { month: "long", year: "numeric" })
        : "Undated";
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    }, {} as Record<string, UnifiedActivityItem[]>);

  const maxStatCount = Math.max(...stats.ratingDistribution.map((d) => d.count), 1);

  if (notFound) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4 font-mono">
        <h1 className="text-xl font-bold text-white">404 // ARCHIVIST NOT FOUND</h1>
        <p className="text-xs text-[#9AB0C2]">
          No profile exists for <span className="text-white">@{username}</span>.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00E054] text-[#14181C] font-bold text-xs hover:bg-[#00F59B] transition-colors"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-mono">
      {/* Archival Profile Header */}
      <div className="p-6 rounded-2xl bg-[#1E252B] border border-[#2C3640] shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          {/* Avatar & Username */}
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                profile?.avatar_url ||
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
              }
              alt={profile?.username || "user"}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-[#00F59B] shadow-[0_0_16px_rgba(0,245,155,0.3)]"
            />
            <div className="space-y-1">
              <div className="flex items-center gap-2">

                <h1 className="text-xl sm:text-2xl font-black text-white font-mono">
                  @{profile?.username}
                </h1>
                {isOwner && (
                  <button
                    onClick={handleOpenSettings}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-[#00F59B] hover:bg-white/[0.04] transition-all flex items-center gap-1 border border-transparent hover:border-white/[0.08]"
                    title="Profile Settings (Avatar, Username, Bio)"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-mono hidden sm:inline">Settings</span>
                  </button>
                )}
              </div>
              <p className="text-xs text-neutral-300 max-w-md leading-relaxed font-sans">
                {profile?.bio || "No biography recorded."}
              </p>
            </div>
          </div>

          {/* Stats Ledger */}
          <div className="grid grid-cols-2 gap-4 sm:gap-6 border-t sm:border-t-0 sm:border-l border-[#2C3640] pt-4 sm:pt-0 sm:pl-6 text-center">
            <div>
              <span className="block text-xl sm:text-2xl font-black text-[#00F59B]">
                {stats.episodesWatched}
              </span>
              <span className="text-[9px] uppercase font-bold text-neutral-400 tracking-wider">
                Episodes
              </span>
            </div>
            <div>
              <span className="block text-xl sm:text-2xl font-black text-white">
                {stats.listsCount}
              </span>
              <span className="text-[9px] uppercase font-bold text-neutral-400 tracking-wider">
                Ledger Lists
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Your Favorites Showcase */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
          <div className="flex items-center gap-2">
            <Star className="w-3.5 h-3.5 fill-[#00F59B] text-[#00F59B]" />
            <h2 className="text-xs font-bold uppercase tracking-widest text-white">
              Your Favorites
            </h2>
          </div>
          {(profile?.four_favorites?.length || 0) > 4 && (
            <button
              onClick={() => setShowAllFavorites((prev) => !prev)}
              className="text-xs text-neutral-400 hover:text-[#00F59B] transition-colors"
            >
              {showAllFavorites
                ? "Show less"
                : `View all (${profile?.four_favorites?.length})`}
            </button>
          )}
        </div>

        {favoriteAnime.length === 0 ? (
          <div className="p-6 text-center text-xs text-neutral-400 bg-[#1E252B] rounded-2xl border border-[#2C3640]">
            No favorites added yet. Use &ldquo;Add to Favorites&rdquo; when logging an anime.
          </div>
        ) : (
          <div
            className={
              showAllFavorites
                ? "grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4"
                : "grid grid-cols-2 sm:grid-cols-4 gap-4"
            }
          >
            {(showAllFavorites ? favoriteAnime : favoriteAnime.slice(0, 4)).map(
              (anime, slotIndex) => (
                <div key={anime.id} className="relative group">
                  <PosterCard anime={anime} size="lg" rank={slotIndex + 1} />
                </div>
              )
            )}
          </div>
        )}
      </section>

      {/* Tabs */}
      <div className="border-b border-white/[0.08] flex items-center gap-2 overflow-x-auto text-xs">
        <button
          onClick={() => setActiveTab("diary")}
          className={`px-4 py-2.5 font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 ${
            activeTab === "diary"
              ? "text-[#00F59B] border-[#00F59B]"
              : "text-neutral-400 border-transparent hover:text-white"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Diary ({diaryEntries.length})
        </button>

        <button
          onClick={() => setActiveTab("watchlist")}
          className={`px-4 py-2.5 font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 ${
            activeTab === "watchlist"
              ? "text-[#00F59B] border-[#00F59B]"
              : "text-neutral-400 border-transparent hover:text-white"
          }`}
        >
          <BookmarkCheck className="w-3.5 h-3.5" />
          Watchlist ({watchlistLogs.length})
        </button>

        <button
          onClick={() => setActiveTab("watching")}
          className={`px-4 py-2.5 font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "watching"
              ? "text-[#00F59B] border-[#00F59B]"
              : "text-neutral-400 border-transparent hover:text-white"
          }`}
        >
          <Tv className="w-3.5 h-3.5" />
          Currently Watching ({watchingLogs.length})
        </button>

        <button
          onClick={() => setActiveTab("completed")}
          className={`px-4 py-2.5 font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "completed"
              ? "text-[#00F59B] border-[#00F59B]"
              : "text-neutral-400 border-transparent hover:text-white"
          }`}
        >
          <Check className="w-3.5 h-3.5" />
          Completed ({completedLogs.length})
        </button>

        <button
          onClick={() => setActiveTab("lists")}
          className={`px-4 py-2.5 font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 ${
            activeTab === "lists"
              ? "text-[#00F59B] border-[#00F59B]"
              : "text-neutral-400 border-transparent hover:text-white"
          }`}
        >
          <ListPlus className="w-3.5 h-3.5" />
          Lists ({userLists.length})
        </button>
      </div>

      {/* Tab 2: Chronological Monthly Diary (Series + Episode Logs) */}
      {activeTab === "diary" && (
        <div className="space-y-8">
          {Object.keys(groupedDiary).length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500 bg-[#1E252B] rounded-2xl border border-[#2C3640]">
              No entries logged in your diary yet.
            </div>
          ) : (
            Object.entries(groupedDiary).map(([monthYear, monthItems]) => (
              <div key={monthYear} className="space-y-3">
                <h3 className="text-xs font-bold text-[#00F59B] uppercase tracking-widest border-b border-white/[0.08] pb-1.5">
                  {monthYear}
                </h3>

                <div className="bg-[#1E252B] rounded-2xl border border-[#2C3640] divide-y divide-white/[0.06] overflow-hidden shadow-xl">
                  {monthItems.map((item) => {
                    const [, , d] = (item.watched_date || "").split("-").map(Number);
                    const parsedDate = new Date(item.watched_date);
                    const day = d || (!isNaN(parsedDate.getTime()) ? parsedDate.getDate() : null);
                    const isEpisode = item.type === "episode";
                    const animeTitle = item.anime?.title_en || item.anime?.title_romaji || "Anime";
                    const thumb = item.thumbnail || item.anime?.cover_url;

  return (
                      <div
                        key={item.id}
                        className="p-4 flex flex-col gap-3 hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <span className="font-mono text-sm font-black text-[#00F59B] w-6 text-center">
                              {day === null ? "—" : day < 10 ? `0${day}` : day}
                            </span>

                            <Link
                              href={
                                isEpisode
                                  ? `/anime/${item.anilist_id}/episode/${item.episode_number}`
                                  : `/anime/${item.anilist_id}`
                              }
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={
                                  item.anime?.cover_url ||
                                  thumb ||
                                  "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&auto=format&fit=crop&q=80"
                                }
                                alt={animeTitle}
                                onError={(e) => {
                                  const fallback =
                                    "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&auto=format&fit=crop&q=80";
                                  if (item.anime?.cover_url && e.currentTarget.src !== item.anime.cover_url) {
                                    e.currentTarget.src = item.anime.cover_url;
                                  } else if (e.currentTarget.src !== fallback) {
                                    e.currentTarget.src = fallback;
                                  }
                                }}
                                className="w-12 h-16 object-cover rounded-lg shadow border border-white/[0.08] shrink-0"
                              />
                            </Link>

                            <div className="space-y-0.5">
                              {isEpisode ? (
                                <div>
                                  <Link
                                    href={`/anime/${item.anilist_id}/episode/${item.episode_number}`}
                                    className="text-sm font-bold text-white hover:text-[#00F59B] transition-colors"
                                  >
                                    Watched Episode {item.episode_number}: {item.episode_title || `Ep ${item.episode_number}`}
                                  </Link>
                                  <div className="flex items-center gap-2 text-[10px] text-neutral-400">
                                    <Link
                                      href={`/anime/${item.anilist_id}`}
                                      className="text-[#00F59B] hover:underline"
                                    >
                                      {animeTitle}
                                    </Link>
                                    <span>•</span>
                                    <span className="text-[9px] uppercase px-1 rounded bg-[#38BDF8]/10 text-[#38BDF8] border border-[#38BDF8]/30">
                                      EPISODE LOG
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <div>
                                  <Link
                                    href={`/anime/${item.anilist_id}`}
                                    className="text-sm font-bold text-white hover:text-[#00F59B] transition-colors font-sans"
                                  >
                                    {animeTitle}
                                  </Link>
                                  <div className="flex items-center gap-2 text-[10px] text-neutral-400">
                                    <span>{item.anime?.season_year}</span>
                                    <span>•</span>
                                    <span className="capitalize">{item.status?.replace(/_/g, " ")}</span>
                                    {item.episodes_watched !== undefined && item.episodes_watched > 0 && (
                                      <>
                                        <span>•</span>
                                        <span>EP {item.episodes_watched}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              )}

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

                          <div className="flex items-center gap-4 ml-10 sm:ml-0">
                            {item.rating && (
                              <HalfStarRating rating={item.rating} readOnly size="sm" showValue />
                            )}
                            {item.liked && <Heart className="w-3.5 h-3.5 fill-[#FF3B30] text-[#FF3B30]" />}
                            {item.rewatch && (
                              <span title="Rewatch">
                                <Repeat className="w-3.5 h-3.5 text-[#00F59B]" />
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Threaded Comments (X Style) */}
                        <div className="pt-1">
                          <ReviewThread reviewId={item.id} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Watchlist */}
      {activeTab === "watchlist" && (
        <div className="space-y-4">
          {watchlistLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500 bg-[#0D1015] rounded-2xl border border-white/[0.08]">
              No anime in your planned watchlist.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {watchlistLogs.map((log) => (
                <PosterCard
                  key={log.id}
                  anime={{
                    anilist_id: log.anilist_id,
                    title_romaji: log.anime?.title_romaji || "Anime",
                    title_en: log.anime?.title_en,
                    cover_url: log.anime?.cover_url,
                    format: log.anime?.format,
                    season_year: log.anime?.season_year,
                  }}
                  size="md"
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3b: Currently Watching */}
      {activeTab === "watching" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs uppercase tracking-widest text-neutral-400">
              CURRENTLY WATCHING ANIMES ({watchingLogs.length})
            </h3>
            {isOwner && (
              <button
                onClick={() => {
                  setStatusModalTarget("watching");
                  setStatusSearchQuery("");
                  setStatusSearchResults([]);
                }}
                className="px-3 py-1.5 bg-[#00F59B] hover:bg-[#34fab1] text-black font-mono font-bold text-xs uppercase tracking-wider rounded-xl flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Anime
              </button>
            )}
          </div>
          {watchingLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500 bg-[#0D1015] rounded-2xl border border-white/[0.08]">
              No anime currently watching.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {watchingLogs.map((log) => (
                <PosterCard
                  key={log.id}
                  anime={{
                    anilist_id: log.anilist_id,
                    title_romaji: log.anime?.title_romaji || "Anime",
                    title_en: log.anime?.title_en,
                    cover_url: log.anime?.cover_url,
                    format: log.anime?.format,
                    season_year: log.anime?.season_year,
                  }}
                  size="md"
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3c: Completed */}
      {activeTab === "completed" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs uppercase tracking-widest text-neutral-400">
              COMPLETED ANIMES ({completedLogs.length})
            </h3>
            {isOwner && (
              <button
                onClick={() => {
                  setStatusModalTarget("completed");
                  setStatusSearchQuery("");
                  setStatusSearchResults([]);
                }}
                className="px-3 py-1.5 bg-[#00F59B] hover:bg-[#34fab1] text-black font-mono font-bold text-xs uppercase tracking-wider rounded-xl flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Anime
              </button>
            )}
          </div>
          {completedLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500 bg-[#0D1015] rounded-2xl border border-white/[0.08]">
              No completed anime yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {completedLogs.map((log) => (
                <PosterCard
                  key={log.id}
                  anime={{
                    anilist_id: log.anilist_id,
                    title_romaji: log.anime?.title_romaji || "Anime",
                    title_en: log.anime?.title_en,
                    cover_url: log.anime?.cover_url,
                    format: log.anime?.format,
                    season_year: log.anime?.season_year,
                  }}
                  size="md"
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Lists */}
      {activeTab === "lists" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs uppercase tracking-widest text-neutral-400">
              CURATED LISTS ({userLists.length})
            </h3>
            {isOwner && (
              <Link
                href="/lists"
                className="px-3 py-1.5 bg-[#00F59B] text-black text-xs font-bold rounded-xl flex items-center gap-1 shadow-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New List</span>
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {userLists.map((list) => (
              <Link
                key={list.id}
                href={`/lists/${list.id}`}
                className="p-5 rounded-2xl bg-[#1E252B] border border-[#2C3640] hover:border-[#00F59B] transition-all space-y-3 block group"
              >
                <div className="flex items-start justify-between">
                  <h4 className="text-base font-bold text-white group-hover:text-[#00F59B] transition-colors">
                    {list.title}
                  </h4>
                  {list.is_ranked && (
                    <span className="text-[9px] font-bold text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-800">
                      RANKED
                    </span>
                  )}
                </div>

                <p className="text-xs text-neutral-400 line-clamp-2">{list.description}</p>

                {list.preview_covers && list.preview_covers.length > 0 && (
                  <div className="flex items-center -space-x-4 pt-2 overflow-hidden">
                    {list.preview_covers.slice(0, 5).map((cover, idx) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={idx}
                        src={cover}
                        alt="preview"
                        className="w-12 h-16 object-cover rounded-lg shadow-md border-2 border-[#0D1015]"
                      />
                    ))}
                    <span className="pl-6 text-[10px] text-neutral-400 font-bold">
                      {list.items_count || list.items?.length || 0} CUTS
                    </span>
                  </div>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Profile Settings Modal */}
      {isSettingsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#1E252B] border border-[#2C3640] rounded-2xl p-6 max-w-lg w-full space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#00F59B]" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                  ARCHIVIST SETTINGS
                </h3>
              </div>
              <button
                onClick={() => setIsSettingsModalOpen(false)}
                className="text-neutral-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* 1. Avatar Customization */}
              <div className="space-y-2">
                <label className="block text-[11px] font-mono font-bold text-neutral-300 uppercase tracking-wider">
                  AVATAR
                </label>
                <div className="flex items-center gap-4">
                  <label className="relative group flex-shrink-0 cursor-pointer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={editAvatarUrl || "/avatars/avatar-1.jpg"}
                      alt="Avatar Preview"
                      onError={(e) => {
                        if (!e.currentTarget.src.endsWith("/avatars/avatar-1.jpg")) {
                          e.currentTarget.src = "/avatars/avatar-1.jpg";
                        }
                      }}
                      className="w-16 h-16 rounded-full object-cover border-2 border-[#00F59B] shadow-[0_0_12px_rgba(0,245,155,0.25)] bg-[#1E252B]"
                    />
                    <div className="absolute inset-0 bg-black/45 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Camera className="w-4 h-4 text-white" />
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === "string") {
                            setEditAvatarUrl(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                        e.target.value = "";
                      }}
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-xs font-mono font-bold text-white transition-all">
                      <Upload className="w-3.5 h-3.5 text-[#00F59B]" />
                      <span>Upload from Device</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === "string") {
                              setEditAvatarUrl(reader.result);
                            }
                          };
                          reader.readAsDataURL(file);
                          e.target.value = "";
                        }}
                      />
                    </label>

                    {editAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setEditAvatarUrl("")}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FF453A]/10 hover:bg-[#FF453A]/20 border border-[#FF453A]/30 text-xs font-mono font-bold text-[#FF453A] transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Preset Default Avatars */}
                <div className="pt-2 space-y-2">
                  <span className="block text-[10px] font-mono text-neutral-400 uppercase tracking-wider">
                    Choose a Default Avatar
                  </span>
                  <div className="grid grid-cols-5 sm:grid-cols-9 gap-2">
                    {DEFAULT_AVATARS.map((avatarPath) => {
                      const isSelected = editAvatarUrl === avatarPath;

  return (
                        <button
                          key={avatarPath}
                          type="button"
                          onClick={() => setEditAvatarUrl(avatarPath)}
                          className={`relative rounded-full overflow-hidden aspect-square border-2 transition-all ${
                            isSelected
                              ? "border-[#00F59B] scale-105 shadow-[0_0_10px_rgba(0,245,155,0.4)]"
                              : "border-white/10 hover:border-white/40"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={avatarPath}
                            alt="Default avatar"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 2. Username (with unique validation) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-mono font-bold text-neutral-300 uppercase tracking-wider">
                    ARCHIVIST USERNAME
                  </label>
                  {isCheckingUsername ? (
                    <span className="text-[10px] font-mono text-neutral-400 flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin text-[#00F59B]" />
                      Checking availability...
                    </span>
                  ) : usernameError ? (
                    <span className="text-[10px] font-mono text-[#FF453A] flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {usernameError}
                    </span>
                  ) : editUsername.trim().toLowerCase() !== currentUser?.username?.toLowerCase() &&
                    editUsername.trim().length >= 3 ? (
                    <span className="text-[10px] font-mono text-[#00F59B] flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      Username is available
                    </span>
                  ) : null}
                </div>

                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-neutral-400 font-mono text-xs select-none">
                    @
                  </span>
                  <input
                    type="text"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    maxLength={20}
                    placeholder="unique_username"
                    className={`w-full bg-[#14181C] border rounded-xl pl-8 pr-3 py-2 text-xs text-white focus:outline-none font-mono ${
                      usernameError
                        ? "border-[#FF453A] focus:border-[#FF453A]"
                        : "border-white/[0.10] focus:border-[#00F59B]"
                    }`}
                  />
                </div>
                <p className="text-[10px] font-mono text-neutral-400">
                  Unique handle for your public ledger and reviews. Letters, numbers, and underscores only.
                </p>
              </div>

              {/* 3. Bio */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-mono font-bold text-neutral-300 uppercase tracking-wider">
                    CRITIQUE MANIFESTO
                  </label>
                  <span className="text-[10px] font-mono text-neutral-400">
                    {editBioText.length}/250
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={250}
                  value={editBioText}
                  onChange={(e) => setEditBioText(e.target.value)}
                  className="w-full bg-[#14181C] border border-white/[0.10] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#00F59B] leading-relaxed resize-none font-sans"
                  placeholder="Share your cinema philosophy, favorite directors, and review style..."
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setIsSettingsModalOpen(false)}
                className="px-4 py-2 text-xs font-mono text-neutral-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={!!usernameError || isCheckingUsername || isSavingSettings}
                className="px-5 py-2 text-xs font-mono font-black text-black bg-[#00F59B] rounded-xl hover:bg-[#34fab1] disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_12px_rgba(0,245,155,0.3)] transition-all flex items-center gap-1.5"
              >
                {isSavingSettings ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Changes</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add to Completed / Currently Watching Modal */}
      {statusModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-[#14181C] border border-[#2C3640] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-4 border-b border-white/[0.08] flex items-center justify-between">
              <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-white">
                Add to {statusModalTarget === "completed" ? "Completed Animes" : "Currently Watching"}
              </h3>
              <button
                type="button"
                onClick={() => setStatusModalTarget(null)}
                className="text-neutral-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleStatusSearch} className="p-4 border-b border-white/[0.08] flex gap-2">
              <input
                type="text"
                value={statusSearchQuery}
                onChange={(e) => setStatusSearchQuery(e.target.value)}
                placeholder="Search anime title..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#0D1015] border border-[#2C3640] text-xs font-mono text-white placeholder-neutral-500 focus:outline-none focus:border-[#00F59B]"
              />
              <button
                type="submit"
                disabled={isStatusSearching}
                className="px-4 py-2 rounded-xl bg-[#00F59B] hover:bg-[#34fab1] text-black font-mono font-bold text-xs uppercase tracking-wider disabled:opacity-50 flex items-center gap-1.5"
              >
                {isStatusSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                Search
              </button>
            </form>

            <div className="p-4 overflow-y-auto space-y-2">
              {statusSearchResults.length === 0 ? (
                <p className="text-center text-xs font-mono text-neutral-500 py-6">
                  {isStatusSearching ? "Searching AniList..." : "Search for an anime to add."}
                </p>
              ) : (
                statusSearchResults.map((anime) => (
                  <div
                    key={anime.id}
                    className="flex items-center justify-between gap-3 p-2 rounded-xl bg-[#0D1015] border border-white/[0.06] hover:border-[#00F59B]/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={anime.coverImage.medium || anime.coverImage.large}
                        alt={anime.title.english || anime.title.romaji}
                        className="w-10 h-14 object-cover rounded"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {anime.title.english || anime.title.romaji}
                        </p>
                        <p className="text-[10px] font-mono text-neutral-400">
                          {anime.format} {anime.seasonYear ? `• ${anime.seasonYear}` : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isAddingStatusAnime}
                      onClick={() => handleAddAnimeToStatus(anime)}
                      className="px-3 py-1.5 rounded-lg bg-[#00F59B]/15 hover:bg-[#00F59B] text-[#00F59B] hover:text-black border border-[#00F59B]/30 text-[10px] font-mono font-bold uppercase tracking-wider transition-colors shrink-0"
                    >
                      Add
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const resolvedParams = use(params);
  const username = decodeURIComponent(resolvedParams.username);

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[#00F59B] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <UserProfileContent username={username} />
    </Suspense>
  );
}
