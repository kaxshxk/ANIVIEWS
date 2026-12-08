# AniViews

An anime tracking and review web app built with Next.js, Tailwind CSS, AniList GraphQL, and Supabase.

## Features

- Discover trending and seasonal anime via AniList GraphQL
- Search and filter by format, genre, year, and popularity
- Rate and review anime with half-star ratings (0.5 to 5.0), spoiler tags, and threaded comments
- Season/arc breakdown and separate rating pages for individual episodes and complete seasons
- Watch diary, watchlist, custom ranked/unranked lists, and user profiles
- Light and dark mode toggle
- Import watch history from AniList usernames or MyAnimeList XML exports

## Tech Stack

- Next.js (App Router, TypeScript)
- Tailwind CSS
- Supabase (PostgreSQL + Auth)
- AniList GraphQL API & Jikan API

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Create a `.env.local` file with your Supabase credentials if you want cloud persistence (otherwise it runs in local demo mode):

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_ANILIST_API_URL=https://graphql.anilist.co
```

3. If using Supabase, run the SQL schema in `supabase/schema.sql` from the Supabase SQL Editor.

4. Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## License

MIT

## Environment Variables & Auth Setup

Add the following to `.env.local` (and your Vercel project settings):

- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon/public key
- `SUPABASE_SERVICE_ROLE_KEY`: Server-side service role key (used by `/api/anime/[anilistId]/episodes` to write to `episode_cache` / `anime_cache`)
- `NEXT_PUBLIC_SITE_URL`: Base URL of your deployed site (e.g. `https://your-app.vercel.app`)

### Supabase Auth Note
In Supabase Dashboard → **Authentication → Providers → Email**, **disable "Confirm email"** so username-based signups (`@aniviews.app` synthetic emails) are immediately active without email verification.
