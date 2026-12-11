"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Compass,
  ListPlus,
  DownloadCloud,
  User,
  Menu,
  X,
  Film,
  ChevronDown,
  BookOpen,
  BookmarkCheck,
  Star,
  Loader2,
  ArrowRight,
  LogOut,
  LogIn,
} from "lucide-react";
import { getAuthenticatedUser } from "@/lib/koma-store";
import { createClient } from "@/lib/supabase/client";
import { searchAnime } from "@/lib/anilist";
import { Profile, AniListAnime } from "@/types/koma";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AuthModal } from "@/components/AuthModal";

function NavbarContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [user, setUser] = useState<Profile | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<AniListAnime[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Sync search input value with URL when on /search
  useEffect(() => {
    if (pathname === "/search") {
      const q = searchParams.get("q") || "";
      const id = requestAnimationFrame(() => setSearchQuery(q));
      return () => cancelAnimationFrame(id);
    }
  }, [pathname, searchParams]);

  useEffect(() => {
    getAuthenticatedUser().then(setUser);
  }, [pathname]);

  useEffect(() => {
    const handleOpenAuth = () => setAuthModalOpen(true);
    const handleAuthChanged = () => {
      getAuthenticatedUser().then(setUser);
    };
    window.addEventListener("koma:open-auth-modal", handleOpenAuth);
    window.addEventListener("koma:auth-changed", handleAuthChanged);

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase?.auth.onAuthStateChange(() => {
      getAuthenticatedUser().then(setUser);
    }) ?? { data: { subscription: null } };

    return () => {
      window.removeEventListener("koma:open-auth-modal", handleOpenAuth);
      window.removeEventListener("koma:auth-changed", handleAuthChanged);
      subscription?.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem("koma_current_user");
      window.dispatchEvent(new CustomEvent("koma:auth-changed"));
    }
    setUser(null);
    setProfileDropdownOpen(false);
    router.refresh();
  };

  // Live anime search debouncing for navbar
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      const id = requestAnimationFrame(() => {
        setSearchResults([]);
        setIsSearching(false);
      });
      return () => cancelAnimationFrame(id);
    }

    let cancelled = false;
    const handler = setTimeout(() => {
      setIsSearching(true);
      searchAnime({ query: searchQuery.trim(), page: 1, perPage: 5 })
        .then((res) => {
          if (cancelled) return;
          setSearchResults(res.media || []);
          setIsSearching(false);
        })
        .catch(() => {
          if (cancelled) return;
          setSearchResults([]);
          setIsSearching(false);
        });
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(handler);
    };
  }, [searchQuery]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setSearchDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close dropdown on route change
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setProfileDropdownOpen(false);
      setSearchDropdownOpen(false);
      setMobileMenuOpen(false);
    });
    return () => cancelAnimationFrame(id);
  }, [pathname, searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setSearchDropdownOpen(false);
      setMobileMenuOpen(false);
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const navLinks = [
    { label: "Home", href: "/", icon: Film },
    { label: "Explore", href: "/search", icon: Compass },
    { label: "Lists", href: "/lists", icon: ListPlus },
    { label: "Import", href: "/import", icon: DownloadCloud },
  ];

  const avatarUrl =
    user?.avatar_url ||
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80";

  return (
    <>
      {/* Top Floating Header */}
      <header className="sticky top-0 z-40 w-full aniviews-header px-4 sm:px-6 transition-all duration-300">
        <div className="max-w-7xl mx-auto h-20 flex items-center justify-between gap-4">
          
          {/* Brand Mark & Desktop Navigation */}
          <div className="flex items-center gap-6 lg:gap-8">
            <Link href="/" className="flex items-center group shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/main-logo.png"
                alt="ANIVIEWS Logo"
                className="h-20 w-auto object-contain"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/text.png"
                alt="ANIVIEWS"
                className="h-16 w-auto object-contain -ml-2.5"
              />
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-mono font-medium tracking-wide transition-all flex items-center gap-1.5 border ${
                      isActive
                        ? "text-[#00E054] bg-[#1E252B] border-[#2C3640] font-bold shadow-sm"
                        : "text-[#9AB0C2] border-transparent hover:text-white hover:bg-[#1E252B] hover:border-[#2C3640]"
                    }`}
                  >
                    <span>{link.label}</span>
                    {isActive && (
                      <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#00E054] rounded-full shadow-[0_0_8px_#00E054]" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Header Area: Live Search, Log CTA, and Profile Menu */}
          <div className="flex items-center gap-3">
            
            {/* Live Search Form with Popover Dropdown */}
            <div className="relative hidden sm:block w-64 lg:w-80 xl:w-96" ref={searchContainerRef}>
              <form onSubmit={handleSearchSubmit} className="relative">
                <input
                  type="text"
                  placeholder="Search catalog..."
                  value={searchQuery}
                  onFocus={() => {
                    if (searchQuery.trim().length >= 2) setSearchDropdownOpen(true);
                  }}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchDropdownOpen(true);
                  }}
                  className="w-full bg-[#1E252B] border border-[#2C3640] rounded-xl pl-9 pr-8 py-1.5 text-xs text-white placeholder-[#677B8C] focus:outline-none focus:border-[#00E054] focus:ring-1 focus:ring-[#00E054]/30 transition-all font-mono"
                />
                <Search className="w-3.5 h-3.5 text-[#677B8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSearchResults([]);
                      setSearchDropdownOpen(false);
                      if (pathname === "/search") router.push("/search");
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#677B8C] hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>

              {/* Instant Live Search Results Popover */}
              {searchDropdownOpen && searchQuery.trim().length >= 2 && (
                <div className="absolute left-0 right-0 mt-2 rounded-2xl glass-dropdown p-2 z-50 animate-in fade-in zoom-in-95 duration-150 shadow-2xl border border-[#2C3640] w-72 lg:w-80">
                  {isSearching ? (
                    <div className="p-4 flex items-center justify-center gap-2 text-xs font-mono text-[#9AB0C2]">
                      <Loader2 className="w-4 h-4 text-[#00E054] animate-spin" />
                      <span>Searching AniList archive...</span>
                    </div>
                  ) : searchResults.length > 0 ? (
                    <div className="space-y-1">
                      <div className="px-2.5 py-1 text-[10px] font-mono font-bold text-[#677B8C] uppercase tracking-wider">
                        Quick Matches
                      </div>
                      {searchResults.map((anime) => {
                        const title = anime.title?.english || anime.title?.romaji || "Untitled";
                        const coverUrl = anime.coverImage?.large || anime.coverImage?.extraLarge;
                        const score = anime.averageScore ? (anime.averageScore / 20).toFixed(1) : null;

                        return (
                          <Link
                            key={anime.id}
                            href={`/anime/${anime.id}`}
                            onClick={() => setSearchDropdownOpen(false)}
                            className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/[0.06] transition-colors group"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={coverUrl}
                              alt={title}
                              className="w-8 h-11 object-cover rounded-none shadow shrink-0 border border-[#2C3640]"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-white group-hover:text-[#00E054] truncate transition-colors">
                                {title}
                              </p>
                              <div className="flex items-center gap-2 text-[10px] font-mono text-[#9AB0C2] mt-0.5">
                                <span>{anime.seasonYear || "—"}</span>
                                <span>•</span>
                                <span className="uppercase text-[9px]">{anime.format || "TV"}</span>
                              </div>
                            </div>
                            {score && (
                              <div className="flex items-center gap-1 text-[#00E054] text-xs font-mono font-bold shrink-0">
                                <Star className="w-2.5 h-2.5 fill-[#00E054]" />
                                <span>{score}</span>
                              </div>
                            )}
                          </Link>
                        );
                      })}

                      {/* View All Matches Footer Link */}
                      <button
                        onClick={handleSearchSubmit}
                        className="w-full mt-1 pt-2 border-t border-[#2C3640] p-2 rounded-lg text-xs font-mono text-[#00E054] hover:bg-[#00E054]/10 flex items-center justify-between transition-colors font-bold"
                      >
                        <span>View all results for &quot;{searchQuery}&quot;</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="p-4 text-center text-xs font-mono text-[#9AB0C2]">
                      No anime found matching &quot;{searchQuery}&quot;
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Dropdown Component or Log In / Join */}
            {!user ? (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#00F59B] text-black text-xs font-bold hover:bg-[#00F59B]/90 transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Log In / Join</span>
              </button>
            ) : (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 p-1 pl-1 pr-2 rounded-full hover:bg-[#1E252B] border border-transparent hover:border-[#2C3640] transition-all group"
                aria-label="User Profile Menu"
              >
                <div className="relative shrink-0 w-8 h-8 rounded-full overflow-hidden ring-1 ring-white/10 group-hover:ring-[#00E054]/60 transition-all">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={avatarUrl}
                    alt={user?.username || "user"}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="hidden lg:inline text-xs font-mono font-semibold text-[#9AB0C2] group-hover:text-white max-w-[90px] truncate">
                  {user?.username ? `@${user.username}` : "Profile"}
                </span>
                <ChevronDown className="hidden lg:block w-3 h-3 text-[#677B8C] group-hover:text-white transition-transform duration-200" />
              </button>

              {/* Profile Popover Menu */}
              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl glass-dropdown p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  {/* Profile Header Info */}
                  <div className="px-3 py-2 border-b border-[#2C3640] mb-1">
                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={avatarUrl}
                        alt="Profile"
                        className="w-9 h-9 rounded-full object-cover ring-1 ring-[#00E054]/40 shrink-0"
                      />
                      <div className="overflow-hidden">
                        <p className="text-xs font-bold text-white truncate">
                          @{user?.username}
                        </p>
                        <span className="inline-block text-[9px] font-mono font-bold text-[#00E054] uppercase tracking-wider">
                          [ ARCHIVIST ]
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Menu Links */}
                  <div className="space-y-0.5 text-xs font-mono">
                    <Link
                      href={user?.username ? `/u/${user.username}` : "/login"}
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#9AB0C2] hover:text-white hover:bg-white/[0.06] transition-colors"
                    >
                      <User className="w-3.5 h-3.5 text-[#00E054]" />
                      <span>View Profile</span>
                    </Link>
                    <Link
                      href={user?.username ? `/u/${user.username}?tab=diary` : "/login"}
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#9AB0C2] hover:text-white hover:bg-white/[0.06] transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#40BCF4]" />
                      <span>Watch Diary</span>
                    </Link>
                    <Link
                      href={user?.username ? `/u/${user.username}?tab=watchlist` : "/login"}
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#9AB0C2] hover:text-white hover:bg-white/[0.06] transition-colors"
                    >
                      <BookmarkCheck className="w-3.5 h-3.5 text-[#FF8000]" />
                      <span>Watchlist</span>
                    </Link>
                    <Link
                      href="/lists"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#9AB0C2] hover:text-white hover:bg-white/[0.06] transition-colors"
                    >
                      <ListPlus className="w-3.5 h-3.5 text-purple-400" />
                      <span>Custom Lists</span>
                    </Link>
                    <Link
                      href="/import"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#9AB0C2] hover:text-white hover:bg-white/[0.06] transition-colors border-t border-[#2C3640] mt-1 pt-2"
                    >
                      <DownloadCloud className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Import Anime History</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors border-t border-[#2C3640] mt-1 pt-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
            )}

            {/* Dark / Light Mode Toggle (top right, right of profile picture) */}
            <ThemeToggle />

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-[#9AB0C2] hover:text-white focus:outline-none"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-2 pb-4 space-y-2 border-t border-[#2C3640] pt-3 animate-in slide-in-from-top-2">
            {/* Search Input for Mobile */}
            <form onSubmit={handleSearchSubmit} className="relative mb-3">
              <input
                type="text"
                placeholder="Search anime catalog..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#1E252B] border border-[#2C3640] rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-[#677B8C] focus:outline-none focus:border-[#00E054] font-mono"
              />
              <Search className="w-4 h-4 text-[#677B8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </form>

            {/* Profile Bar in Mobile Menu */}
            {user && (
              <Link
                href={`/u/${user.username}`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-[#1E252B] border border-[#2C3640] text-xs font-mono"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarUrl}
                  alt={user.username}
                  className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-[#00E054]"
                />
                <div className="flex-1 overflow-hidden">
                  <div className="text-white font-bold truncate">@{user.username}</div>
                  <div className="text-[10px] text-[#00E054]">View Profile & Stats</div>
                </div>
              </Link>
            )}

            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-mono ${
                    isActive
                      ? "text-[#00E054] bg-[#1E252B] font-bold"
                      : "text-[#9AB0C2] hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{link.label}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => getAuthenticatedUser().then(setUser)}
      />
    </header>

      {/* Mobile Bottom HUD Navigation Bar */}
      <div className="md:hidden fixed bottom-3 left-4 right-4 z-40 rounded-2xl bg-[#1E252B]/95 backdrop-blur-md border border-[#2C3640] flex justify-around items-center h-14 px-2 shadow-2xl">
        {navLinks.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-mono transition-colors ${
                isActive ? "text-[#00E054] font-bold" : "text-[#9AB0C2] hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{link.label}</span>
            </Link>
          );
        })}

        <Link
          href={user?.username ? `/u/${user.username}` : "/login"}
          className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-mono transition-colors ${
            pathname.startsWith("/u/") ? "text-[#00E054] font-bold" : "text-[#9AB0C2] hover:text-white"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatarUrl}
            alt="Profile"
            className="w-4 h-4 rounded-full object-cover mb-0.5 ring-1 ring-white/20"
          />
          <span>Profile</span>
        </Link>
      </div>
    </>
  );
}

export const Navbar: React.FC = () => {
  return (
    <React.Suspense fallback={<header className="sticky top-0 z-40 w-full aniviews-header px-4 sm:px-6 h-16" />}>
      <NavbarContent />
    </React.Suspense>
  );
};
