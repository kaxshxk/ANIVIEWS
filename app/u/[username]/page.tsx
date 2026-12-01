"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  getWatchLogs,
  getUserStats,
  getLists,
  updateProfile,
  isUsernameAvailable,
  getUserUnifiedDiary,
  UnifiedActivityItem,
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

export default function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const resolvedParams = use(params);
  const username = decodeURIComponent(resolvedParams.username);

  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [activeTab, setActiveTab] = useState<"profile" | "diary" | "watchlist" | "lists">("profile");

  const [profile, setProfile] = useState<Profile | null>(null);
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
  const [activeFavoriteSlot, setActiveFavoriteSlot] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<AniListAnime[]>([]);
  const [isSearching, setIsSearching] = useState(false);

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
      setUsernameError("Username is required.");
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(trimmed)) {
      setUsernameError("Username must be 3-20 characters using letters, numbers, and underscores.");
      return;
    }
    if (trimmed === currentUser?.username?.toLowerCase()) {
      setUsernameError(null);
      return;
    }

    setIsCheckingUsername(true);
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

    return () => clearTimeout(timer);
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

    const p: Profile =
      cur.username === username
        ? cur
        : {
            id: "user-public",
            username,
            avatar_url:
              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
            bio: "Anime essayist & cinema archivist. Obsessed with 90s cel animation and modern cinematography.",
            four_favorites: [16498, 9253, 2904, 1535],
          };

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

    getWatchLogs({ userId: p.id }).then(setLogs);
    getUserUnifiedDiary(p.id).then(setUnifiedDiary);
    getUserStats(p.id).then(setStats);
    getLists(p.id).then(setUserLists);
  };

  useEffect(() => {
    loadData();
  }, [username]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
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

    if (activeFavoriteSlot !== null && activeFavoriteSlot < 4) {
      currentFavs[activeFavoriteSlot] = anime.id;
    } else if (currentFavs.length < 4) {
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

  const isOwner = currentUser?.username === username;
  const watchlistLogs = logs.filter((l) => l.status === "plan_to_watch");

  // Group unified diary items by Month Year
  const groupedDiary = unifiedDiary.reduce((acc, item) => {
    const date = new Date(item.watched_date);
    const key = date.toLocaleString("en-US", { month: "long", year: "numeric" });
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {} as Record<string, UnifiedActivityItem[]>);

  const maxStatCount = Math.max(...stats.ratingDistribution.map((d) => d.count), 1);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-mono">
      {/* Archival Profile Header */}
      <div className="p-6 rounded-2xl bg-[#0D1015] border border-white/[0.08] shadow-2xl space-y-6">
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
                <span className="text-[10px] text-[#00F59B] font-bold">[ ARCHIVIST ]</span>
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
          <div className="grid grid-cols-3 gap-4 sm:gap-6 border-t sm:border-t-0 sm:border-l border-white/[0.08] pt-4 sm:pt-0 sm:pl-6 text-center">
            <div>
              <span className="block text-xl sm:text-2xl font-black text-white">
                {stats.totalAnime}
              </span>
              <span className="text-[9px] uppercase font-bold text-neutral-400 tracking-wider">
                Total Cuts
              </span>
            </div>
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

        {/* Mini Rating Histogram */}
        <div className="pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">
            HISTOGRAM RATING DISTRIBUTION // RATINGS
          </span>

          <div className="flex items-end gap-1.5 h-10 w-full sm:w-64">
            {stats.ratingDistribution.map((item) => {
              const heightPercent =
                maxStatCount > 0
                  ? Math.max((item.count / maxStatCount) * 100, item.count > 0 ? 15 : 4)
                  : 4;
              return (
                <div
                  key={item.rating}
                  title={`${item.rating}★: ${item.count}`}
                  className="flex-1 flex flex-col items-center justify-end h-full"
                >
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full rounded-t-sm transition-all ${
                      item.count > 0 ? "bg-[#00F59B] shadow-[0_0_6px_rgba(0,245,155,0.4)]" : "bg-white/[0.06]"
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Four Favorites Showcase */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
          <div className="flex items-center gap-2">
            <Star className="w-3.5 h-3.5 fill-[#00F59B] text-[#00F59B]" />
            <h2 className="text-xs font-bold uppercase tracking-widest text-white">
              FOUR FAVORITES // TOP 4
            </h2>
          </div>
          {isOwner && (
            <button
              onClick={() => {
                setActiveFavoriteSlot(null);
                setIsFavoritesModalOpen(true);
              }}
              className="text-xs text-[#00F59B] hover:underline"
            >
              Pin Favorites →
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((slotIndex) => {
            const anime = favoriteAnime[slotIndex];
            if (anime) {
              return (
                <div key={anime.id} className="relative group">
                  <PosterCard anime={anime} size="lg" rank={slotIndex + 1} />
                  {isOwner && (
                    <button
                      onClick={() => {
                        setActiveFavoriteSlot(slotIndex);
                        setIsFavoritesModalOpen(true);
                      }}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/80 text-white hover:text-[#00F59B] opacity-0 group-hover:opacity-100 transition-opacity z-20 border border-white/20"
                      title="Replace"
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            }

            return (
              <div
                key={slotIndex}
                onClick={() => {
                  if (isOwner) {
                    setActiveFavoriteSlot(slotIndex);
                    setIsFavoritesModalOpen(true);
                  }
                }}
                className={`aspect-[3/4.2] rounded-xl border-2 border-dashed border-white/[0.08] flex flex-col items-center justify-center gap-2 transition-all ${
                  isOwner
                    ? "cursor-pointer hover:border-[#00F59B] hover:bg-white/[0.02]"
                    : "opacity-40"
                }`}
              >
                <Plus className="w-5 h-5 text-neutral-500" />
                <span className="text-[10px] font-bold text-neutral-400">
                  {isOwner ? `SLOT 0${slotIndex + 1}` : "EMPTY"}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tabs */}
      <div className="border-b border-white/[0.08] flex items-center gap-2 overflow-x-auto text-xs">
        <button
          onClick={() => setActiveTab("profile")}
          className={`px-4 py-2.5 font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 ${
            activeTab === "profile"
              ? "text-[#00F59B] border-[#00F59B]"
              : "text-neutral-400 border-transparent hover:text-white"
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Overview // SUMMARY
        </button>

        <button
          onClick={() => setActiveTab("diary")}
          className={`px-4 py-2.5 font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 ${
            activeTab === "diary"
              ? "text-[#00F59B] border-[#00F59B]"
              : "text-neutral-400 border-transparent hover:text-white"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Diary // DIARY ({unifiedDiary.length})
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
          Watchlist // WATCHLIST ({watchlistLogs.length})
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
          Lists // LISTS ({userLists.length})
        </button>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === "profile" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-neutral-400">
              RECENT LEDGER ENTRIES // RECENT
            </h3>
            <button
              onClick={() => setActiveTab("diary")}
              className="text-xs text-[#00F59B] hover:underline"
            >
              Full Diary →
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {logs.slice(0, 6).map((log) => (
              <div key={log.id} className="relative group">
                <PosterCard
                  anime={{
                    anilist_id: log.anilist_id,
                    title_romaji: log.anime?.title_romaji || "Anime",
                    title_en: log.anime?.title_en,
                    cover_url: log.anime?.cover_url,
                    format: log.anime?.format,
                    season_year: log.anime?.season_year,
                  }}
                  size="sm"
                />
                <div className="mt-1 flex items-center justify-between text-[10px]">
                  {log.rating && (
                    <div className="flex items-center gap-1 text-[#00F59B] font-bold">
                      <Star className="w-3 h-3 fill-[#00F59B]" />
                      <span>{log.rating.toFixed(1)}</span>
                    </div>
                  )}
                  {log.liked && <Heart className="w-3 h-3 fill-[#FF3B30] text-[#FF3B30]" />}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Chronological Monthly Diary (Series + Episode Logs) */}
      {activeTab === "diary" && (
        <div className="space-y-8">
          {Object.keys(groupedDiary).length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500 bg-[#0D1015] rounded-2xl border border-white/[0.08]">
              No entries logged in your diary yet.
            </div>
          ) : (
            Object.entries(groupedDiary).map(([monthYear, monthItems]) => (
              <div key={monthYear} className="space-y-3">
                <h3 className="text-xs font-bold text-[#00F59B] uppercase tracking-widest border-b border-white/[0.08] pb-1.5">
                  {monthYear} // LOGS
                </h3>

                <div className="bg-[#0D1015] rounded-2xl border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden shadow-xl">
                  {monthItems.map((item) => {
                    const day = new Date(item.watched_date).getDate();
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
                              {day < 10 ? `0${day}` : day}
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
                                src={thumb || ""}
                                alt={animeTitle}
                                className="w-12 h-16 object-cover rounded-lg shadow border border-white/[0.08]"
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
                                    <span className="capitalize">{item.status?.replace("_", " ")}</span>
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
                className="p-5 rounded-2xl bg-[#0D1015] border border-white/[0.08] hover:border-[#00F59B] transition-all space-y-3 block group"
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
          <div className="bg-[#0D1015] border border-white/[0.12] rounded-2xl p-6 max-w-lg w-full space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#00F59B]" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                  ARCHIVIST SETTINGS // PROFILE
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
                      src={
                        editAvatarUrl ||
                        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
                      }
                      alt="Avatar Preview"
                      onError={(e) => {
                        e.currentTarget.src =
                          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80";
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
                    className={`w-full bg-[#08090B] border rounded-xl pl-8 pr-3 py-2 text-xs text-white focus:outline-none font-mono ${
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
                    CRITIQUE MANIFESTO // BIO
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
                  className="w-full bg-[#08090B] border border-white/[0.10] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#00F59B] leading-relaxed resize-none font-sans"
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

      {/* Favorites Selector Modal */}
      {isFavoritesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#0D1015] border border-white/[0.12] rounded-2xl p-5 max-w-lg w-full space-y-4 max-h-[85vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  {activeFavoriteSlot !== null
                    ? `PIN FAVORITE TO SLOT 0${activeFavoriteSlot + 1}`
                    : "PIN TO FOUR FAVORITES"}
                </h3>
                <span className="text-[10px] text-neutral-400">Search AniList public archive</span>
              </div>
              <button
                onClick={() => setIsFavoritesModalOpen(false)}
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="Search title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="w-full bg-[#08090B] border border-white/[0.10] rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-white placeholder-neutral-500 focus:outline-none focus:border-[#00F59B]"
              />
              <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5 pointer-events-none" />
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06] space-y-1">
              {isSearching ? (
                <div className="p-6 text-center text-xs text-neutral-500">Scanning AniList...</div>
              ) : searchResults.length === 0 ? (
                <div className="p-6 text-center text-xs text-neutral-500">
                  {searchQuery ? "No results found." : "Type a title to search."}
                </div>
              ) : (
                searchResults.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleSelectFavorite(item)}
                    className="p-2 flex items-center gap-3 hover:bg-white/[0.04] cursor-pointer rounded-xl transition-colors"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.coverImage?.large}
                      alt={item.title?.english || item.title?.romaji}
                      className="w-9 h-12 object-cover rounded-lg shadow"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-white truncate">
                        {item.title?.english || item.title?.romaji}
                      </h4>
                      <span className="text-[10px] text-neutral-400">
                        {item.seasonYear || ""} • {item.format || "TV"}
                      </span>
                    </div>
                    <Check className="w-4 h-4 text-[#00F59B]" />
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
