"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, ArrowLeft } from "lucide-react";
import { getListById, deleteList, getCurrentUser } from "@/lib/koma-store";
import { CustomList, Profile } from "@/types/koma";

export default function SingleListPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const listId = resolvedParams.id;
  const router = useRouter();

  const [list, setList] = useState<CustomList | null>(null);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCurrentUser().then(setCurrentUser).catch(() => {});
    getListById(listId)
      .then((data) => {
        setList(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [listId]);

  const handleDelete = async () => {
    if (!list) return;
    if (!confirm("Are you sure you want to delete this list?")) return;

    await deleteList(list.id);
    router.push("/lists");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#00F59B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!list) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-xl font-mono font-bold text-white">404 // LIST NOT FOUND</h1>
        <p className="text-neutral-400 text-xs font-mono">This collection doesn&apos;t exist or has been removed.</p>
        <Link
          href="/lists"
          className="inline-block px-4 py-2 bg-[#00F59B] text-black font-mono font-bold text-xs uppercase rounded-xl"
        >
          Return to Lists
        </Link>
      </div>
    );
  }

  const isOwner = currentUser?.id === list.user_id;
  const items = list.items || [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div>
        <Link
          href="/lists"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#9AB0C2] hover:text-[#00E054] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ALL LEDGERS</span>
        </Link>
      </div>

      {/* Header Card */}
      <div className="p-6 sm:p-8 rounded-2xl bg-[#1E252B] border border-[#2C3640] shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg bg-[#00E054]/15 text-[#00E054] border border-[#00E054]/30">
                {list.is_ranked ? "RANKED SEQUENCE" : "CURATED COLLECTION"}
              </span>
              <span className="text-xs font-mono text-[#677B8C]">
                {items.length} TITLES
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">{list.title}</h1>
          </div>

          {isOwner && (
            <button
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-rose-400 hover:text-rose-300 px-3 py-1.5 rounded-xl border border-rose-500/20 hover:bg-rose-500/10 transition-colors self-start sm:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>DELETE LIST</span>
            </button>
          )}
        </div>

        {list.description && (
          <p className="text-xs sm:text-sm text-[#9AB0C2] leading-relaxed max-w-3xl">
            {list.description}
          </p>
        )}

        <div className="flex items-center gap-3 pt-3 border-t border-[#2C3640] text-xs font-mono text-[#9AB0C2]">
          <Link
            href={`/u/${list.user?.username || "user"}`}
            className="flex items-center gap-2 hover:text-white"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                list.user?.avatar_url ||
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
              }
              alt={list.user?.username || "user"}
              className="w-5 h-5 rounded-full object-cover border border-[#00E054]"
            />
            <span className="font-bold text-neutral-200">
              Curated by @{list.user?.username || "user"}
            </span>
          </Link>
          <span>•</span>
          <span>
            {new Date(list.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
      </div>

      {/* Items */}
      <div className="space-y-4">
        {items.map((item, index) => {
          const animeTitle =
            item.anime?.title_en || item.anime?.title_romaji || "Anime Title";
          const coverUrl =
            item.anime?.cover_url ||
            "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=200&auto=format&fit=crop&q=80";

          return (
            <div
              key={item.id}
              className="p-4 sm:p-5 rounded-2xl bg-[#1E252B] border border-[#2C3640] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6 hover:border-[#00E054]/50 transition-all group shadow-lg"
            >
              <div className="flex items-start sm:items-center gap-4">
                <span className="text-xl sm:text-2xl font-mono font-black text-[#677B8C] group-hover:text-[#00E054] w-8 text-center transition-colors">
                  {list.is_ranked ? `#${item.position || index + 1}` : "•"}
                </span>

                <Link href={`/anime/${item.anilist_id}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverUrl}
                    alt={animeTitle}
                    className="w-16 h-24 sm:w-20 sm:h-28 object-cover rounded-none shadow border border-[#2C3640] group-hover:scale-105 transition-transform"
                  />
                </Link>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/anime/${item.anilist_id}`}
                      className="text-base font-bold text-white group-hover:text-[#00E054] transition-colors"
                    >
                      {animeTitle}
                    </Link>
                    {item.anime?.season_year && (
                      <span className="text-xs font-mono text-[#9AB0C2]">
                        ({item.anime.season_year})
                      </span>
                    )}
                    {item.anime?.format && (
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-white/[0.04] text-[#9AB0C2] border border-[#2C3640]">
                        {item.anime.format}
                      </span>
                    )}
                  </div>

                  {item.notes ? (
                    <p className="text-xs text-[#9AB0C2] italic bg-[#14181C] p-2.5 rounded-xl border border-[#2C3640]">
                      &ldquo;{item.notes}&rdquo;
                    </p>
                  ) : (
                    <span className="text-xs font-mono text-[#677B8C]">No curatorial notes attached</span>
                  )}
                </div>
              </div>

              <div className="self-end sm:self-center">
                <Link
                  href={`/anime/${item.anilist_id}`}
                  className="px-3.5 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-xs font-mono text-[#9AB0C2] hover:text-[#00E054] border border-[#2C3640] transition-colors whitespace-nowrap"
                >
                  View Cut →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
