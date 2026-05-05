# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Frontend only
npm run dev

# Frontend + backend together (recommended)
npm run dev:full

# Production build (type-checks first)
npm run build

# Backend only
npm --prefix server run dev
```

No test suite is configured.

## Architecture

**Stack:** React 18 + TypeScript + Vite (frontend), Express 5 + TypeScript + tsx (backend), Chakra UI v3, Axios, next-themes.

The project has two separate Node packages: root (`game-hub`) for the frontend and `server/` for the API backend.

**Data flow:**
```
GamesGrid (component)
  └─> useGames (hook)           src/hooks/useGames.ts
      └─> useData<Game>         src/hooks/useData.ts
          └─> apiClient (Axios) src/services/api-client.ts  →  /api/* (proxied)
              └─> Express server    server/index.ts
                  └─> igdbRequest   server/igdb.ts  →  IGDB API (Twitch OAuth)

GenreList (component)
  └─> useGenres (hook)          src/hooks/useGenres.ts
      └─> useData<Genre>        src/hooks/useData.ts
          └─> apiClient (Axios) src/services/api-client.ts  →  /api/genres (proxied)
              └─> Express server    server/index.ts
                  └─> igdbRequest   server/igdb.ts  →  IGDB API (Twitch OAuth)
```

Vite proxies `/api/*` to `http://localhost:3003` in dev (configured in `vite.config.ts`).

**API layer (`server/`):**
- `server/index.ts` — Express app, mounts routes at `/api/games`, `/api/genres`, and `/api/health`
- `server/igdb.ts` — Twitch OAuth token cache + `igdbRequest(endpoint, query)` helper; `endpoint` is typed as `"games" | "genres" | "platforms"`. Also exports `normalizeIgdbImageUrl()` which adds the `https:` scheme to protocol-relative IGDB URLs.
- `server/routes/games.ts` — fetches top-rated games from IGDB (filtered to `rating_count >= 100`, sorted by rating desc). Accepts optional `?limit=N` query param (1–50, default 20). Normalizes each game to `{ id, name, background_image, platform, metacritic }`. Cover URLs have `t_thumb` replaced with `t_cover_big`. `platform` is a comma-separated string of platform abbreviations (e.g. `"PC, PS5, Xbox One"`). `metacritic` is derived from `aggregated_rating ?? rating`, rounded, or `null`. Falls back to a `placehold.co` image when cover is missing.
- `server/routes/genres.ts` — fetches all genres from IGDB, then for each genre finds the highest-rated game cover to use as `image_background`. Uses a `mapWithConcurrency` helper (concurrency 6) and a 24-hour in-memory `genreImageCache` (keyed by genre ID). Falls back to a `placehold.co` image when no cover is found. Returns `{ id: number, name: string, image_background: string }[]`.

**Frontend structure:**
- `src/entities/Game.ts` — `Game` interface: `{ id: number, name: string, background_image: string, platform: string, metacritic: number | null }`
- `src/entities/Genre.ts` — `Genre` interface: `{ id: number, name: string, image_background: string }`
- `src/components/` — UI components; `ui/` sub-folder contains Chakra/theme wiring (provider, color-mode, toaster, tooltip)
- `src/hooks/` — custom data-fetching hooks
  - `useData<T>(endpoint)` — **generic base hook**; takes an API endpoint string, fetches `T[]` via Axios with `AbortController` cleanup, returns `{ data, error, isLoading }`
  - `useGames` — one-liner: `useData<Game>("/games")`; returns `{ data, error, isLoading }`
  - `useGenres` — one-liner: `useData<Genre>("/genres")`; returns `{ data, error, isLoading }`
- `src/services/api-client.ts` — Axios instance with `baseURL: "/api"`

**Hook return shape:** All hooks return `{ data, error, isLoading }` — NOT named fields like `games` or `genres`. Components destructure `data` directly.

**Component hierarchy:**
```
App (CSS Grid: nav / aside / main)
├── NavBar         (logo + dark/light toggle)
├── GenreList      (aside; VStack with "Genres" heading, Spinner while loading, then a list of HStack rows each with a 32px thumbnail + genre name and hover bg; uses { data } from useGenres)
└── GamesGrid      (SimpleGrid; ternary renders skeletons while loading, then GameCards; uses { data } from useGames)
    └── GameCardContainer  (fixed 300px width, border-radius 10, overflow hidden; wraps both below)
        ├── GameCardSkeleton  (loading placeholder; matches GameCard dimensions)
        └── GameCard   (Image maxH=200px objectFit=contain bg=blackAlpha.300, title, CriticScore, PlatformIconList)
            ├── CriticScore      (Chakra Badge; green >=75, yellow >=60, red otherwise; hidden if null/undefined)
            └── PlatformIconList (splits platform string on "," → maps each abbreviation → react-icon)
```

The `aside` grid area is hidden on mobile (`display={{ base: "none", lg: "block" }}`). `GenreList` is rendered there and is intended as a future filtering sidebar (clicking a genre is not yet wired up).

**`CriticScore` color logic:** `score >= 75` → green, `score >= 60` → yellow, otherwise red.

**`PlatformIconList` icon map:** `PC` → FaWindows, `PS4`/`PS5` → FaPlaystation, `Xbox One`/`Series X` → FaXbox, `Switch` → FaGamepad, `Mac` → FaApple, `Linux` → FaLinux, `Android` → FaAndroid, `iOS` → MdPhoneIphone, `Web` → BsGlobe. Unknown abbreviations are silently skipped.

**Chakra UI v3:** Always use the compound component API (`Card.Root`, `Card.Body`, etc.). The v2 named exports (`CardBody`, etc.) do not exist in v3.

**Theme:** `ColorModeButton` in NavBar toggles dark/light via next-themes; the provider wraps the whole app in `src/components/ui/provider.tsx`.

**Path alias:** `@` resolves to `./src/` (configured in both `vite.config.ts` and `tsconfig.json`).

## Environment

**Frontend** — no `.env` file needed (Axios hits the local proxy).

**Backend** — create `server/.env` with:
```
TWITCH_CLIENT_ID=<your_twitch_app_client_id>
TWITCH_CLIENT_SECRET=<your_twitch_app_client_secret>
```

A `server/.env.example` template is checked in as a reference. Obtain credentials from the [Twitch Developer Console](https://dev.twitch.tv/console). The server fetches a client-credentials OAuth token automatically and caches it in memory until near expiry.

The `DOTENV_CONFIG_PATH` env var overrides where `dotenv` looks for the `.env` file (useful for Docker / CI).
