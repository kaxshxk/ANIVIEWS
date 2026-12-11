"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { X, Loader2, Film, Lock, User } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getRandomDefaultAvatar } from "@/lib/koma-store";

interface AuthModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onSuccess?: () => void;
  initialMode?: "signin" | "signup";
  standalone?: boolean;
}

const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

export function AuthModal({
  isOpen,
  onClose,
  onSuccess,
  initialMode = "signin",
  standalone = false,
}: AuthModalProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
    }
    setPassword("");
    setConfirmPassword("");
    setError(null);
  }, [isOpen, initialMode]);

  useEffect(() => {
    setPassword("");
    setConfirmPassword("");
    setError(null);
  }, [mode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUsername = username.trim().toLowerCase();
    if (!USERNAME_REGEX.test(cleanUsername)) {
      setError(
        "Username must be 3-20 characters (lowercase letters, numbers, underscores)."
      );
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      if (!isSupabaseConfigured()) {
        const accountsRaw = localStorage.getItem("aniviews_local_accounts");
        const accounts: Record<string, { id: string; username: string; password: string }> =
          accountsRaw ? JSON.parse(accountsRaw) : {};

        if (mode === "signup") {
          if (accounts[cleanUsername]) {
            setError("Username already taken");
            setLoading(false);
            return;
          }
          const newUser = {
            id: `local_${cleanUsername}_${Date.now()}`,
            username: cleanUsername,
            password,
          };
          accounts[cleanUsername] = newUser;
          localStorage.setItem("aniviews_local_accounts", JSON.stringify(accounts));
          localStorage.setItem(
            "koma_current_user",
            JSON.stringify({ id: newUser.id, username: newUser.username })
          );
        } else {
          const existing = accounts[cleanUsername];
          if (!existing || existing.password !== password) {
            setError("Invalid username or password.");
            setLoading(false);
            return;
          }
          localStorage.setItem(
            "koma_current_user",
            JSON.stringify({ id: existing.id, username: existing.username })
          );
        }

        window.dispatchEvent(new CustomEvent("koma:auth-changed"));
        onSuccess?.();
        onClose?.();
        router.refresh();
        return;
      }

      const supabase = createClient();
      if (!supabase) {
        setError("Supabase is not configured");
        setLoading(false);
        return;
      }
      const syntheticEmail = `${cleanUsername}@aniviews.app`;

      if (mode === "signup") {
        const { data: existing, error: lookupError } = await supabase
          .from("profiles")
          .select("id")
          .eq("username", cleanUsername)
          .maybeSingle();

        if (lookupError) {
          throw lookupError;
        }
        if (existing) {
          setError("Username already taken");
          setLoading(false);
          return;
        }

        const randomAvatar = getRandomDefaultAvatar();
        const { data: signUpData, error: signUpError } =
          await supabase.auth.signUp({
            email: syntheticEmail,
            password,
            options: {
              data: { username: cleanUsername, avatar_url: randomAvatar },
            },
          });

        if (signUpError) throw signUpError;

        if (signUpData.user) {
          await supabase.from("profiles").upsert({
            id: signUpData.user.id,
            username: cleanUsername,
            avatar_url: randomAvatar,
          });
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: syntheticEmail,
          password,
        });

        if (signInError) throw signInError;
      }

      onSuccess?.();
      onClose?.();
      router.refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
          ? String((err as { message: unknown }).message)
          : "Authentication failed.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const card = (
    <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#14181C] text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-800 shadow-2xl p-6 space-y-5 relative">
      {!standalone && onClose && (
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-[#00F59B]/10 border border-[#00F59B]/30 flex items-center justify-center">
          <Film className="w-4 h-4 text-[#00F59B]" />
        </div>
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            {mode === "signin" ? "Sign In to AniViews" : "Sign Up to AniViews"}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {mode === "signin"
              ? "Welcome back. Enter your username and password."
              : "Pick a username to start logging anime."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-[#0B0E12] border border-zinc-200 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError(null);
          }}
          className={`py-2 text-xs font-bold rounded-lg transition-colors ${
            mode === "signin"
              ? "bg-[#00F59B] text-black"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
          }}
          className={`py-2 text-xs font-bold rounded-lg transition-colors ${
            mode === "signup"
              ? "bg-[#00F59B] text-black"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
          }`}
        >
          Sign Up
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Username (ID)
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              placeholder="akira_cinema"
              autoComplete="username"
              required
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#1E252B] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-[#00F59B]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              autoComplete={
                mode === "signin" ? "current-password" : "new-password"
              }
              required
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#1E252B] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-[#00F59B]"
            />
          </div>
        </div>

        {mode === "signup" && (
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••"
                autoComplete="new-password"
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#1E252B] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-[#00F59B]"
              />
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-500 dark:text-red-400">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-[#00F59B] text-black text-sm font-bold hover:bg-[#00F59B]/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {mode === "signin" ? "Sign In" : "Sign Up"}
        </button>
      </form>
    </div>
  );

  if (standalone) {
    return card;
  }

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      {card}
    </div>,
    document.body
  );
}
