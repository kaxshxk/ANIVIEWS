import { createBrowserClient } from "@supabase/ssr";

export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function createClient() {
  const rawUrl = (
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co"
  )
    .trim()
    .replace(/^["']|["']$/g, "");

  let url = rawUrl;
  try {
    url = new URL(rawUrl).origin;
  } catch {
    url = rawUrl.replace(/\/+$/, "");
  }

  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key"
  )
    .trim()
    .replace(/^["']|["']$/g, "");

  return createBrowserClient(url, key);
}
