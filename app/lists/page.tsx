"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, ListPlus, Search, X, ArrowUp, ArrowDown, Trash2, Check, Sparkles } from "lucide-react";
import { getLists, saveList, getCurrentUser, getAuthenticatedUser } from "@/lib/koma-store";
import { searchAnime } from "@/lib/anilist";
import { CustomList, AniListAnime, Profile } from "@/types/koma";

export default function ListsPage() {
  const [lists, setLists] = useState<CustomList[]>([]);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isRanked, setIsRanked] = useState(false);
  const [selectedItems, setSelectedItems] = useState<
    Array<{ anime: AniListAnime; notes: string }>
  >([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<AniListAnime[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadData = () => {
    getCurrentUser().then(setCurrentUser);
    getLists().then(setLists);
  };

  useEffect(() => {
    loadData();
  }, []);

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

  const handleAddItem = (anime: AniListAnime) => {
    if (selectedItems.some((i) => i.anime.id === anime.id)) return;
    setSelectedItems((prev) => [...prev, { anime, notes: "" }]);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleRemoveItem = (index: number) => {
    setSelectedItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveItem = (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === selectedItems.length - 1) return;

    const newItems = [...selectedItems];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;
    setSelectedItems(newItems);
  };

  const handleUpdateNotes = (index: number, notes: string) => {
    setSelectedItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, notes } : item))
    );
  };

  const handleOpenCreateModal = async () => {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      window.dispatchEvent(new CustomEvent("koma:open-auth-modal"));
      return;
    }
    setIsCreateModalOpen(true);
  };

  const handleSaveList = async () => {
    if (!title.trim() || selectedItems.length === 0) return;
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      window.dispatchEvent(new CustomEvent("koma:open-auth-modal"));
      return;
    }

    try {
      setIsSaving(true);
      await saveList({
        title,
        description,
        is_ranked: isRanked,
        items: selectedItems.map((item, index) => ({
          anilist_id: item.anime.id,
          position: index + 1,
          notes: item.notes,
          anime: {
            anilist_id: item.anime.id,
            title_en: item.anime.title?.english || null,
            title_romaji: item.anime.title?.romaji || "Anime",
            cover_url: item.anime.coverImage?.large || null,
            banner_url: item.anime.bannerImage || null,
            format: item.anime.format || "TV",
            episodes: item.anime.episodes || null,
            season_year: item.anime.seasonYear || null,
            genres: item.anime.genres || [],
            cached_avg_rating: item.anime.averageScore ? item.anime.averageScore / 20 : null,
          },
        })),
      });

      setIsCreateModalOpen(false);
      setTitle("");
      setDescription("");
      setIsRanked(false);
      setSelectedItems([]);
      loadData();
    } catch (err) {
      console.error("Failed to save list:", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#2C3640] pb-6">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#00E054] px-2.5 py-1 rounded bg-[#00E054]/10 border border-[#00E054]/30 shadow-[0_0_10px_rgba(0,224,84,0.15)]">
            [ CURATED ARCHIVES ]
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight mt-2">
            Curated Anime Ledgers
          </h1>
          <p className="text-xs font-mono text-[#9AB0C2] mt-1">
            Discover ranked collections, thematic filmographies, and community essentials.
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="px-5 py-2.5 bg-[#00E054] hover:bg-[#00F55C] text-black font-mono font-bold text-xs uppercase tracking-wider rounded-xl shadow-[0_0_16px_rgba(0,224,84,0.25)] transition-all flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Curate a List</span>
        </button>
      </div>

      {/* Grid */}
      {lists.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-[#1E252B] border border-[#2C3640] space-y-4">
          <p className="text-xs font-mono text-neutral-400">
            No curated lists yet. Start by creating your first collection.
          </p>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#00E054] hover:bg-[#00F55C] text-black font-mono font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Curate a List</span>
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {lists.map((list) => {
          const userAvatar =
            list.user?.avatar_url ||
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80";

          return (
            <Link
              key={list.id}
              href={`/lists/${list.id}`}
              className="group p-5 rounded-2xl bg-[#1E252B] border border-[#2C3640] hover:border-[#00E054]/50 transition-all flex flex-col justify-between space-y-4 shadow-xl hover:-translate-y-1"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-white group-hover:text-[#00E054] transition-colors line-clamp-1">
                    {list.title}
                  </h3>
                  {list.is_ranked && (
                    <span className="text-[9px] font-mono font-bold text-[#FF8000] bg-[#FF8000]/10 px-2 py-0.5 rounded border border-[#FF8000]/30">
                      RANKED
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#9AB0C2] line-clamp-2 leading-relaxed">
                  {list.description || "No description provided."}
                </p>
              </div>

              {/* Overlapping Poster Previews */}
              <div className="pt-2">
                {list.preview_covers && list.preview_covers.length > 0 ? (
                  <div className="flex items-center -space-x-5 overflow-hidden py-1">
                    {list.preview_covers.slice(0, 5).map((cover, idx) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={idx}
                        src={cover}
                        alt="cover"
                        className="w-14 h-20 object-cover rounded-none shadow-md border-2 border-[#1E252B] group-hover:scale-105 transition-transform"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="w-full h-20 rounded-xl bg-[#14181C] border border-[#2C3640] flex items-center justify-center text-xs font-mono text-[#677B8C]">
                    EMPTY PREVIEW
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-[#2C3640] text-xs font-mono">
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={userAvatar}
                    alt={list.user?.username || "author"}
                    className="w-5 h-5 rounded-full object-cover border border-[#00E054]"
                  />
                  <span className="text-[#9AB0C2] font-bold">@{list.user?.username || "user"}</span>
                </div>
                <span className="text-[#677B8C] font-bold">
                  {list.items_count || list.items?.length || 0} CUTS
                </span>
              </div>
            </Link>
          );
        })}
      </div>
      )}

      {/* Create List Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#1E252B] border border-[#2C3640] rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-[#2C3640] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ListPlus className="w-5 h-5 text-[#00E054]" />
                <h3 className="text-base font-mono font-bold text-white uppercase tracking-wider">
                  CURATE NEW LEDGER
                </h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-[#9AB0C2] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-mono font-bold text-[#9AB0C2] uppercase tracking-widest mb-1">
                    Ledger Title *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. 90s Cyberpunk Aesthetics & Cel Animation"
                    className="w-full bg-[#14181C] border border-[#2C3640] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#00E054]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-bold text-[#9AB0C2] uppercase tracking-widest mb-1">
                    Curatorial Manifesto / Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the aesthetic or narrative theme..."
                    className="w-full bg-[#14181C] border border-[#2C3640] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#00E054]"
                  />
                </div>

                <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-[#9AB0C2] hover:text-white font-mono">
                  <input
                    type="checkbox"
                    checked={isRanked}
                    onChange={(e) => setIsRanked(e.target.checked)}
                    className="rounded bg-[#14181C] border-[#2C3640] text-[#00E054] focus:ring-0"
                  />
                  <span>Rank entries with numbered positions (#1, #2, #3...)</span>
                </label>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#2C3640]">
                <label className="block text-[10px] font-mono font-bold text-[#9AB0C2] uppercase tracking-widest">
                  Search & Add Animation Cuts
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search AniList archive..."
                    className="w-full bg-[#14181C] border border-[#2C3640] rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#00E054]"
                  />
                  <Search className="w-4 h-4 text-[#677B8C] absolute left-3 top-2.5 pointer-events-none" />
                </div>

                {searchResults.length > 0 && (
                  <div className="max-h-48 overflow-y-auto bg-[#14181C] border border-[#2C3640] rounded-xl divide-y divide-[#2C3640]">
                    {searchResults.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleAddItem(item)}
                        className="p-2 flex items-center justify-between hover:bg-white/[0.04] cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.coverImage?.large}
                            alt="anime"
                            className="w-8 h-10 object-cover rounded-none"
                          />
                          <div>
                            <span className="text-xs font-bold text-white block">
                              {item.title?.english || item.title?.romaji}
                            </span>
                            <span className="text-[10px] font-mono text-[#9AB0C2]">
                              {item.seasonYear || ""} {item.format || "TV"}
                            </span>
                          </div>
                        </div>
                        <Plus className="w-4 h-4 text-[#00E054]" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Items */}
              <div className="space-y-3 pt-2 border-t border-[#2C3640]">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#9AB0C2] uppercase tracking-wider">
                  <span>Selected Cuts ({selectedItems.length})</span>
                  <span>Use arrows to reorder</span>
                </div>

                <div className="space-y-2">
                  {selectedItems.map((item, idx) => (
                    <div
                      key={item.anime.id}
                      className="p-3 bg-[#14181C] border border-[#2C3640] rounded-xl space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono font-black text-[#00E054] w-5">
                            #{idx + 1}
                          </span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.anime.coverImage?.large}
                            alt="poster"
                            className="w-8 h-12 object-cover rounded-none shadow"
                          />
                          <span className="text-xs font-bold text-white">
                            {item.anime.title?.english || item.anime.title?.romaji}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveItem(idx, "up")}
                            disabled={idx === 0}
                            className="p-1 text-[#9AB0C2] hover:text-white disabled:opacity-20"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveItem(idx, "down")}
                            disabled={idx === selectedItems.length - 1}
                            className="p-1 text-[#9AB0C2] hover:text-white disabled:opacity-20"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1 text-[#9AB0C2] hover:text-rose-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={item.notes}
                        onChange={(e) => handleUpdateNotes(idx, e.target.value)}
                        placeholder="Curator commentary note on this entry..."
                        className="w-full bg-white/[0.03] border border-[#2C3640] rounded-lg px-2.5 py-1 text-xs text-[#9AB0C2] placeholder-[#677B8C] focus:outline-none focus:border-[#00E054]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#14181C] border-t border-[#2C3640] flex justify-end gap-2 font-mono">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 text-xs text-[#9AB0C2] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveList}
                disabled={!title.trim() || selectedItems.length === 0 || isSaving}
                className="px-5 py-2 text-xs font-bold text-black bg-[#00E054] hover:bg-[#00F55C] rounded-xl shadow-lg disabled:opacity-50 transition-all flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{isSaving ? "SAVING..." : "CONFIRM LIST"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
