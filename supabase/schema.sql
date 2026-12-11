-- ==============================================================================
-- AniViews: Modern Social Anime Tracking & Diary Platform
-- Supabase PostgreSQL Schema Migration
-- ==============================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. PROFILES TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    avatar_url TEXT,
    bio TEXT DEFAULT '',
    four_favorites INTEGER[] DEFAULT '{}'::INTEGER[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Validation constraint on four_favorites (max 4 anime IDs)
ALTER TABLE public.profiles 
    DROP CONSTRAINT IF EXISTS four_favorites_max_length,
    ADD CONSTRAINT four_favorites_max_length CHECK (array_length(four_favorites, 1) IS NULL OR array_length(four_favorites, 1) <= 4);

-- ------------------------------------------------------------------------------
-- 2. ANIME CACHE TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.anime_cache (
    anilist_id INTEGER PRIMARY KEY,
    title_en TEXT,
    title_romaji TEXT NOT NULL,
    cover_url TEXT,
    banner_url TEXT,
    format TEXT DEFAULT 'TV',
    episodes INTEGER,
    season_year INTEGER,
    genres TEXT[] DEFAULT '{}'::TEXT[],
    cached_avg_rating NUMERIC(4,2),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_anime_cache_format ON public.anime_cache(format);
CREATE INDEX IF NOT EXISTS idx_anime_cache_season_year ON public.anime_cache(season_year);

-- ------------------------------------------------------------------------------
-- 3. WATCH LOGS (DIARY & REVIEWS)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.watch_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    anilist_id INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('watching', 'completed', 'plan_to_watch', 'on_hold', 'dropped')),
    episodes_watched INTEGER NOT NULL DEFAULT 0,
    rating NUMERIC(2,1) CHECK (rating IS NULL OR (rating >= 0.5 AND rating <= 5.0 AND (rating * 2) = floor(rating * 2))),
    liked BOOLEAN NOT NULL DEFAULT false,
    rewatch BOOLEAN NOT NULL DEFAULT false,
    review_text TEXT,
    has_spoilers BOOLEAN NOT NULL DEFAULT false,
    watched_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE (user_id, anilist_id)
);

CREATE INDEX IF NOT EXISTS idx_watch_logs_user_id ON public.watch_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_watch_logs_anilist_id ON public.watch_logs(anilist_id);
CREATE INDEX IF NOT EXISTS idx_watch_logs_watched_date ON public.watch_logs(watched_date DESC);
CREATE INDEX IF NOT EXISTS idx_watch_logs_status ON public.watch_logs(status);

-- ------------------------------------------------------------------------------
-- 4. EPISODE LOGS (EPISODE-BY-EPISODE RATING & MICRO-REVIEWS)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.episode_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    anilist_id INTEGER NOT NULL,
    episode_number INTEGER NOT NULL,
    rating NUMERIC(2,1) CHECK (rating IS NULL OR (rating >= 0.5 AND rating <= 5.0 AND (rating * 2) = floor(rating * 2))),
    liked BOOLEAN NOT NULL DEFAULT false,
    review_text TEXT,
    has_spoilers BOOLEAN NOT NULL DEFAULT false,
    watched_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_user_anime_episode UNIQUE (user_id, anilist_id, episode_number)
);

CREATE INDEX IF NOT EXISTS idx_episode_logs_user_anime ON public.episode_logs(user_id, anilist_id);
CREATE INDEX IF NOT EXISTS idx_episode_logs_anime_ep ON public.episode_logs(anilist_id, episode_number);
CREATE INDEX IF NOT EXISTS idx_episode_logs_watched_date ON public.episode_logs(watched_date DESC);

-- ------------------------------------------------------------------------------
-- 5. REVIEW COMMENTS (THREADED COMMENTS LIKE X / TWITTER)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.review_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id TEXT NOT NULL,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    comment_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_review_comments_review_id ON public.review_comments(review_id);
CREATE INDEX IF NOT EXISTS idx_review_comments_created_at ON public.review_comments(created_at ASC);

-- ------------------------------------------------------------------------------
-- 6. CUSTOM LISTS & LIST ITEMS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.lists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    is_ranked BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_lists_user_id ON public.lists(user_id);

CREATE TABLE IF NOT EXISTS public.list_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    list_id UUID NOT NULL REFERENCES public.lists(id) ON DELETE CASCADE,
    anilist_id INTEGER NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE (list_id, anilist_id)
);

CREATE TABLE IF NOT EXISTS public.episode_cache (
    anilist_id INTEGER NOT NULL,
    episode_number INTEGER NOT NULL,
    title TEXT,
    title_japanese TEXT,
    aired DATE,
    filler BOOLEAN NOT NULL DEFAULT false,
    recap BOOLEAN NOT NULL DEFAULT false,
    PRIMARY KEY (anilist_id, episode_number)
);
ALTER TABLE public.episode_cache ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read access for episode_cache" ON public.episode_cache;
CREATE POLICY "Public read access for episode_cache"
    ON public.episode_cache FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated insert access for episode_cache" ON public.episode_cache;
CREATE POLICY "Authenticated insert access for episode_cache"
    ON public.episode_cache FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Authenticated update access for episode_cache" ON public.episode_cache;
CREATE POLICY "Authenticated update access for episode_cache"
    ON public.episode_cache FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_episode_cache_anilist_ep ON public.episode_cache(anilist_id, episode_number);

CREATE INDEX IF NOT EXISTS idx_list_items_list_id_position ON public.list_items(list_id, position ASC);

-- ------------------------------------------------------------------------------
-- 7. SOCIAL FOLLOWS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.follows (
    follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    PRIMARY KEY (follower_id, following_id),
    CONSTRAINT cannot_follow_self CHECK (follower_id <> following_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_follower ON public.follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following ON public.follows(following_id);

-- ------------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anime_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watch_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.episode_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

-- Profiles: Public read, User edit own profile
CREATE POLICY "Public profiles are viewable by everyone" 
    ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile" 
    ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" 
    ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Anime Cache: Public read, Authenticated write/update
CREATE POLICY "Anime cache viewable by everyone" 
    ON public.anime_cache FOR SELECT USING (true);

CREATE POLICY "Authenticated users can insert anime cache" 
    ON public.anime_cache FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update anime cache" 
    ON public.anime_cache FOR UPDATE USING (auth.role() = 'authenticated');

-- Watch Logs: Public read, User manage own logs
CREATE POLICY "Watch logs viewable by everyone" 
    ON public.watch_logs FOR SELECT USING (true);

CREATE POLICY "Users can insert own watch logs" 
    ON public.watch_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own watch logs" 
    ON public.watch_logs FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own watch logs" 
    ON public.watch_logs FOR DELETE USING (auth.uid() = user_id);

-- Episode Logs: Public read, User manage own episode logs
CREATE POLICY "Episode logs viewable by everyone" 
    ON public.episode_logs FOR SELECT USING (true);

CREATE POLICY "Users can insert own episode logs" 
    ON public.episode_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own episode logs" 
    ON public.episode_logs FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own episode logs" 
    ON public.episode_logs FOR DELETE USING (auth.uid() = user_id);

-- Review Comments: Public read, User manage own comments
CREATE POLICY "Review comments viewable by everyone" 
    ON public.review_comments FOR SELECT USING (true);

CREATE POLICY "Users can insert own review comments" 
    ON public.review_comments FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own review comments" 
    ON public.review_comments FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own review comments" 
    ON public.review_comments FOR DELETE USING (auth.uid() = user_id);

-- Lists: Public read, User manage own lists
CREATE POLICY "Lists viewable by everyone" 
    ON public.lists FOR SELECT USING (true);

CREATE POLICY "Users can insert own lists" 
    ON public.lists FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own lists" 
    ON public.lists FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own lists" 
    ON public.lists FOR DELETE USING (auth.uid() = user_id);

-- List Items: Public read, List owner manage items
CREATE POLICY "List items viewable by everyone" 
    ON public.list_items FOR SELECT USING (true);

CREATE POLICY "Users can insert into own lists" 
    ON public.list_items FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.lists WHERE lists.id = list_items.list_id AND lists.user_id = auth.uid())
    );

CREATE POLICY "Users can update items in own lists" 
    ON public.list_items FOR UPDATE USING (
        EXISTS (SELECT 1 FROM public.lists WHERE lists.id = list_items.list_id AND lists.user_id = auth.uid())
    );

CREATE POLICY "Users can delete items from own lists" 
    ON public.list_items FOR DELETE USING (
        EXISTS (SELECT 1 FROM public.lists WHERE lists.id = list_items.list_id AND lists.user_id = auth.uid())
    );

-- Follows: Public read, User manage own follows
CREATE POLICY "Follows viewable by everyone" 
    ON public.follows FOR SELECT USING (true);

CREATE POLICY "Users can follow others" 
    ON public.follows FOR INSERT WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can unfollow others" 
    ON public.follows FOR DELETE USING (auth.uid() = follower_id);

-- ------------------------------------------------------------------------------
-- AUTOMATIC NEW USER PROFILE TRIGGER
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_username TEXT;
  candidate_username TEXT;
BEGIN
  base_username := lower(trim(COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1))));
  IF base_username IS NULL OR base_username = '' THEN
    base_username := 'user';
  END IF;
  candidate_username := base_username;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = candidate_username) THEN
    candidate_username := base_username || '_' || substr(new.id::text, 1, 6);
  END IF;

  INSERT INTO public.profiles (id, username, avatar_url, bio)
  VALUES (
    new.id,
    candidate_username,
    COALESCE(new.raw_user_meta_data->>'avatar_url', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
    'Anime fan on AniViews'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8. ROLE PERMISSIONS (Required for Supabase anon & authenticated API access)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;


-- ==========================================
-- CUSTOMER SUPPORT & BUG REPORTS
-- ==========================================
CREATE TABLE IF NOT EXISTS public.support_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL DEFAULT 'bug' CHECK (type IN ('bug', 'message')),
  contact TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  page_url TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can submit support messages" ON public.support_messages;
CREATE POLICY "Anyone can submit support messages"
  ON public.support_messages FOR INSERT
  WITH CHECK (true);

GRANT INSERT ON public.support_messages TO anon, authenticated;
