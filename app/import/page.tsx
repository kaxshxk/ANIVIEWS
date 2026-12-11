"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DownloadCloud,
  FileCode,
  User,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Loader2,
  Upload,
  Check,
} from "lucide-react";
import { fetchAniListUserList, getAnimeByMalIds } from "@/lib/anilist";
import { upsertWatchLog, getCurrentUser, todayLocal } from "@/lib/koma-store";
import { WatchStatus, AniListAnime } from "@/types/koma";

interface ImportItem {
  mediaId: number;
  title: string;
  status: WatchStatus;
  rewatch: boolean;
  favourite?: boolean;
  rating: number | null;
  episodesWatched: number;
  episodesTotal?: number;
  watchedDate?: string;
  notes?: string;
  coverUrl?: string;
  format?: string;
  year?: number;
  media?: AniListAnime;
}

export default function ImportPage() {
  const router = useRouter();
  const [importMode, setImportMode] = useState<"anilist" | "mal">("anilist");

  const [anilistUsername, setAnilistUsername] = useState("");
  const [isFetchingAniList, setIsFetchingAniList] = useState(false);

  const [xmlFileName, setXmlFileName] = useState<string | null>(null);

  const [parsedEntries, setParsedEntries] = useState<ImportItem[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importSuccess, setImportSuccess] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const [importNotes, setImportNotes] = useState(false);
  const [skippedUnmapped, setSkippedUnmapped] = useState<string[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const normalizeStatus = (status: string): { status: WatchStatus; rewatch: boolean } => {
    const s = (status || "").trim().toLowerCase();
    if (s.includes("plan")) return { status: "plan_to_watch", rewatch: false };
    if (s === "current" || s === "watching") return { status: "watching", rewatch: false };
    if (s === "paused" || s === "on-hold" || s === "on hold") return { status: "on_hold", rewatch: false };
    if (s === "dropped") return { status: "dropped", rewatch: false };
    if (s === "repeating" || s === "rewatching") return { status: "completed", rewatch: true };
    if (s === "completed") return { status: "completed", rewatch: false };
    return { status: "completed", rewatch: false };
  };

  const formatLocalDateFromUnix = (unixSec?: number): string | undefined => {
    if (!unixSec || unixSec <= 0) return undefined;
    const d = new Date(unixSec * 1000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const normalizeScore = (score: number | null | undefined): number | null => {
    if (!score || isNaN(score) || score <= 0) return null;
    const starVal = Math.round((score / 2) * 2) / 2;
    return Math.max(0.5, Math.min(5.0, starVal));
  };

  const handleFetchAniList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!anilistUsername.trim()) return;

    setErrorMessage(null);
    setIsFetchingAniList(true);
    setParsedEntries([]);
    setSkippedUnmapped([]);
    setImportErrors([]);
    setImportSuccess(false);

    try {
      const entries = await fetchAniListUserList(anilistUsername.trim());
      if (!entries || entries.length === 0) {
        setErrorMessage(`No public anime entries found for user "${anilistUsername}".`);
        return;
      }

      const mapped: ImportItem[] = entries.map((entry) => {
        const { status, rewatch } = normalizeStatus(entry.status);
        return {
          mediaId: entry.mediaId,
          title: entry.media.title.english || entry.media.title.romaji,
          status,
          rewatch: rewatch || (entry.repeat || 0) > 0,
          favourite: Boolean((entry.media as { isFavourite?: boolean })?.isFavourite),
          rating: normalizeScore(entry.score),
          episodesWatched: entry.progress || 0,
          episodesTotal: entry.media.episodes || undefined,
          watchedDate: formatLocalDateFromUnix(entry.updatedAt),
          notes: entry.notes,
          coverUrl: entry.media.coverImage?.large,
          format: entry.media.format,
          year: entry.media.seasonYear || undefined,
          media: {
            id: entry.media.id,
            title: {
              romaji: entry.media.title.romaji,
              english: entry.media.title.english,
            },
            coverImage: {
              large: entry.media.coverImage?.large || "",
              extraLarge: entry.media.coverImage?.large || "",
            },
            bannerImage: null,
            format: entry.media.format || "TV",
            episodes: entry.media.episodes ?? null,
            seasonYear: entry.media.seasonYear ?? null,
            genres: [],
            averageScore: null,
            description: null,
          },
        };
      });

      setParsedEntries(mapped);
    } catch (err: unknown) {
      console.error("AniList import error:", err);
      const msg = err instanceof Error ? err.message : "Failed to fetch from AniList.";
      setErrorMessage(msg);
    } finally {
      setIsFetchingAniList(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setXmlFileName(file.name);
    setParsedEntries([]);
    setSkippedUnmapped([]);
    setImportErrors([]);
    setImportSuccess(false);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(text, "application/xml");

        if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
          setErrorMessage("Invalid XML file: parser error detected. Please upload a valid MyAnimeList export.");
          return;
        }

        const animeNodes = xmlDoc.getElementsByTagName("anime");
        if (animeNodes.length === 0) {
          setErrorMessage("No <anime> elements found in this XML file.");
          return;
        }

        const rawItems: Array<{
          malId: number;
          title: string;
          status: WatchStatus;
          rewatch: boolean;
          rating: number | null;
          episodesWatched: number;
          watchedDate?: string;
          notes?: string;
        }> = [];

        for (let i = 0; i < animeNodes.length; i++) {
          const node = animeNodes[i];
          const malId = parseInt(node.getElementsByTagName("series_animedb_id")[0]?.textContent || "0", 10);
          const title = node.getElementsByTagName("series_title")[0]?.textContent || "Untitled";
          const statusRaw = node.getElementsByTagName("my_status")[0]?.textContent || "Completed";
          const scoreRaw = parseFloat(node.getElementsByTagName("my_score")[0]?.textContent || "0");
          const epsWatched = parseInt(node.getElementsByTagName("my_watched_episodes")[0]?.textContent || "0", 10);
          const comments = node.getElementsByTagName("my_comments")[0]?.textContent || "";
          const finishDateRaw = node.getElementsByTagName("my_finish_date")[0]?.textContent?.trim() || "";
          const watchedDate =
            /^\d{4}-\d{2}-\d{2}$/.test(finishDateRaw) && finishDateRaw !== "0000-00-00"
              ? finishDateRaw
              : undefined;

          if (malId > 0) {
            const { status, rewatch } = normalizeStatus(statusRaw);
            rawItems.push({
              malId,
              title,
              status,
              rewatch,
              rating: normalizeScore(scoreRaw),
              episodesWatched: epsWatched,
              watchedDate,
              notes: comments || undefined,
            });
          }
        }

        const malMap = await getAnimeByMalIds(rawItems.map((r) => r.malId));
        const items: ImportItem[] = [];
        const unmapped: string[] = [];

        for (const r of rawItems) {
          const media = malMap[r.malId];
          if (!media) {
            unmapped.push(`${r.title} (MAL #${r.malId})`);
            continue;
          }
          items.push({
            mediaId: media.id,
            title: media.title.english || media.title.romaji || r.title,
            status: r.status,
            rewatch: r.rewatch,
            rating: r.rating,
            episodesWatched: r.episodesWatched,
            episodesTotal: media.episodes || undefined,
            watchedDate: r.watchedDate,
            notes: r.notes,
            coverUrl: media.coverImage?.large,
            format: media.format,
            year: media.seasonYear || undefined,
            media,
          });
        }

        setSkippedUnmapped(unmapped);
        setParsedEntries(items);
      } catch (err) {
        console.error("Error parsing XML:", err);
        setErrorMessage("Invalid XML file format. Please upload an official MyAnimeList export.");
      }
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = async () => {
    if (parsedEntries.length === 0) return;

    const currentUser = await getCurrentUser();
    if (!currentUser) {
      router.push("/login");
      return;
    }

    setIsImporting(true);
    setImportProgress(0);
    setImportErrors([]);
    let successCount = 0;
    let completedCount = 0;
    const errors: string[] = [];

    const CONCURRENCY = 5;
    for (let i = 0; i < parsedEntries.length; i += CONCURRENCY) {
      const batch = parsedEntries.slice(i, i + CONCURRENCY);
      await Promise.all(
        batch.map(async (item) => {
          try {
            await upsertWatchLog(
              {
                anilist_id: item.mediaId,
                status: item.status,
                episodes_watched: item.episodesWatched,
                rating: item.rating,
                liked: Boolean(item.favourite) || (item.rating !== null && item.rating >= 4.0),
                rewatch: item.rewatch,
                review_text: importNotes ? item.notes || null : null,
                watched_date: item.watchedDate || todayLocal(),
              },
              item.media
            );
            successCount++;
          } catch (e) {
            const msg = e instanceof Error ? e.message : "Unknown error";
            errors.push(`${item.title}: ${msg}`);
          } finally {
            completedCount++;
            setImportProgress(Math.round((completedCount / parsedEntries.length) * 100));
          }
        })
      );
    }

    setImportErrors(errors);
    setIsImporting(false);
    setImportSuccess(true);
    setImportedCount(successCount);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 font-mono">
      {/* Header */}
      <div className="border-b border-[#2C3640] pb-6 space-y-2">
        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#00E054] px-2.5 py-1 rounded bg-[#00E054]/10 border border-[#00E054]/30 shadow-[0_0_10px_rgba(0,224,84,0.15)]">
          [ ARCHIVAL LEDGER SYNC ]
        </span>
        <h1 className="text-2xl sm:text-4xl font-black text-white font-sans tracking-tight mt-2">
          Import Watch History
        </h1>
        <p className="text-xs text-[#9AB0C2]">
          Migrate your full history, scores, and viewing dates into your AniViews ledger.
        </p>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => {
            setImportMode("anilist");
            setParsedEntries([]);
            setSkippedUnmapped([]);
            setImportErrors([]);
            setErrorMessage(null);
          }}
          className={`p-5 rounded-2xl border text-left transition-all ${
            importMode === "anilist"
              ? "bg-[#1E252B] border-[#00E054] shadow-[0_0_20px_rgba(0,224,84,0.15)]"
              : "bg-[#14181C] border-[#2C3640] hover:border-[#384552] opacity-75"
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-bold text-white mb-1">
            <User className="w-4 h-4 text-[#00E054]" />
            <span>AniList Live Sync</span>
          </div>
          <p className="text-xs text-[#9AB0C2]">
            Instant query via AniList GraphQL public interface.
          </p>
        </button>

        <button
          onClick={() => {
            setImportMode("mal");
            setParsedEntries([]);
            setSkippedUnmapped([]);
            setImportErrors([]);
            setErrorMessage(null);
          }}
          className={`p-5 rounded-2xl border text-left transition-all ${
            importMode === "mal"
              ? "bg-[#1E252B] border-[#00E054] shadow-[0_0_20px_rgba(0,224,84,0.15)]"
              : "bg-[#14181C] border-[#2C3640] hover:border-[#384552] opacity-75"
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-bold text-white mb-1">
            <FileCode className="w-4 h-4 text-[#40BCF4]" />
            <span>MyAnimeList XML</span>
          </div>
          <p className="text-xs text-[#9AB0C2]">
            Upload exported `.xml` anime list backup from MAL.
          </p>
        </button>
      </div>

      {/* Mode Form */}
      {importMode === "anilist" ? (
        <form
          onSubmit={handleFetchAniList}
          className="p-6 rounded-2xl bg-[#1E252B] border border-[#2C3640] space-y-4 shadow-xl"
        >
          <div>
            <label className="block text-[10px] uppercase font-bold text-[#9AB0C2] tracking-widest mb-2">
              Public AniList Username
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="e.g. MakotoShinkai"
                value={anilistUsername}
                onChange={(e) => setAnilistUsername(e.target.value)}
                className="flex-1 bg-[#14181C] border border-[#2C3640] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-[#677B8C] focus:outline-none focus:border-[#00E054]"
              />
              <button
                type="submit"
                disabled={!anilistUsername.trim() || isFetchingAniList}
                className="px-6 py-2.5 bg-[#00E054] hover:bg-[#00F55C] text-black font-bold text-xs uppercase tracking-wider rounded-xl transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg"
              >
                {isFetchingAniList ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>SYNCING...</span>
                  </>
                ) : (
                  <span>FETCH ARCHIVE</span>
                )}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="p-6 rounded-2xl bg-[#1E252B] border border-[#2C3640] space-y-4 shadow-xl">
          <label className="block text-[10px] uppercase font-bold text-[#9AB0C2] tracking-widest">
            Upload MAL Exported XML
          </label>
          <div className="border-2 border-dashed border-[#2C3640] hover:border-[#00E054] rounded-2xl p-8 text-center transition-colors bg-[#14181C]/50">
            <Upload className="w-8 h-8 text-[#677B8C] mx-auto mb-2" />
            <p className="text-xs text-[#9AB0C2] mb-2">
              {xmlFileName ? `Selected: ${xmlFileName}` : "Click or drag your MyAnimeList .xml export"}
            </p>
            <input
              type="file"
              accept=".xml"
              onChange={handleFileUpload}
              className="text-xs text-[#9AB0C2] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#00E054] file:text-black hover:file:bg-[#00F55C] cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* Error */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Success */}
      {importSuccess && (
        <div className="p-6 rounded-2xl bg-emerald-950/40 border border-[#00E054]/50 text-[#00E054] space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <h3 className="text-sm font-bold text-white font-mono uppercase">Sync Complete</h3>
          </div>
          <p className="text-xs text-[#9AB0C2]">
            Successfully imported {importedCount} cuts into your AniViews ledger.
          </p>
          <div className="pt-1">
            <Link
              href="/diary"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00E054] text-black font-bold text-xs uppercase rounded-xl hover:bg-[#00F55C] transition-colors"
            >
              <span>View Your Diary</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Preview Table */}
      {parsedEntries.length > 0 && !importSuccess && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#1E252B] border border-[#2C3640] shadow-xl">
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Found {parsedEntries.length} Cuts in Archive
              </h3>
              <p className="text-[11px] text-[#9AB0C2]">
                Ready to sync with your personal diary ledger.
              </p>
              <label className="mt-2 inline-flex items-center gap-2 text-[11px] text-[#9AB0C2] cursor-pointer">
                <input
                  type="checkbox"
                  checked={importNotes}
                  onChange={(e) => setImportNotes(e.target.checked)}
                  className="rounded border-[#2C3640] bg-[#14181C]"
                />
                <span>Also import private notes as public reviews</span>
              </label>
              {skippedUnmapped.length > 0 && (
                <p className="mt-1 text-[11px] text-amber-400">
                  Skipped {skippedUnmapped.length} unmapped MAL entries: {skippedUnmapped.slice(0, 5).join(", ")}
                  {skippedUnmapped.length > 5 ? ` (+${skippedUnmapped.length - 5} more)` : ""}
                </p>
              )}
              {importErrors.length > 0 && (
                <p className="mt-1 text-[11px] text-red-400">
                  {importErrors.length} failed: {importErrors.slice(0, 3).join("; ")}
                </p>
              )}
            </div>

            <button
              onClick={handleExecuteImport}
              disabled={isImporting}
              className="px-6 py-2.5 bg-[#00E054] hover:bg-[#00F55C] text-black font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg disabled:opacity-50 transition-all flex items-center gap-2"
            >
              {isImporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>STAMPING ({importProgress}%)...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>IMPORT ALL CUTS</span>
                </>
              )}
            </button>
          </div>

          <div className="bg-[#1E252B] border border-[#2C3640] rounded-2xl overflow-hidden divide-y divide-[#2C3640] max-h-96 overflow-y-auto shadow-xl">
            {parsedEntries.slice(0, 50).map((item, index) => (
              <div
                key={index}
                className="p-3 flex items-center justify-between text-xs hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <span className="text-[#677B8C] font-mono w-6">#{index + 1}</span>
                  {item.favourite && (
                    <span className="text-[#FF8000] text-[11px]" title="Favourite">♥</span>
                  )}
                  {item.coverUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.coverUrl}
                      alt="poster"
                      className="w-7 h-10 object-cover rounded-none shadow border border-[#2C3640]"
                    />
                  )}
                  <div className="overflow-hidden">
                    <span className="font-bold text-white block truncate">{item.title}</span>
                    <span className="text-[10px] text-[#9AB0C2] capitalize">
                      {item.status.replace(/_/g, " ")} • {item.episodesWatched} eps
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  {item.rating && (
                    <span className="text-[#00E054] font-bold font-mono">★ {item.rating.toFixed(1)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
