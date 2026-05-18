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

> **PowerShell:** `&&` is not a valid separator in all PS environments — use the npm scripts above, or `;` to chain commands.

## Architecture

**Stack:** React 18 + TypeScript + Vite (frontend), Express 5 + TypeScript + tsx (backend), Chakra UI v3, Axios, next-themes.

Two separate Node packages: root (`game-hub`) for the frontend, `server/` for the backend.

**Data flow:**
```
GamesGrid → useGames → useData<Game> → apiClient (/api/games, proxied)
                                           → Express → igdbRequest → IGDB API (Twitch OAuth)

GenreList → useGenres → useData<Genre> → apiClient (/api/genres, proxied)
                                           → Express → igdbRequest → IGDB API (Twitch OAuth)
```

Vite proxies `/api/*` → `http://localhost:3003` in dev (`vite.config.ts`).

**Backend (`server/`):**
- `index.ts` — Express app; mounts `/api/games`, `/api/genres`, `/api/health`
- `igdb.ts` — Twitch OAuth token cache + typed `igdbRequest(endpoint, query)` helper; exports `normalizeIgdbImageUrl()` (adds `https:` to protocol-relative URLs)
- `routes/games.ts` — top-rated games (`rating_count >= 100`, sorted by rating desc); optional `?limit=N` (1–50, default 20); normalizes to `{ id, name, background_image, platform, metacritic }`; `platform` is a comma-separated abbreviation string (e.g. `"PC, PS5, Xbox One"`); `metacritic` = `aggregated_rating ?? rating` rounded, or `null`
- `routes/genres.ts` — all genres; uses `mapWithConcurrency` (concurrency 6) to find each genre's best-rated game cover; 24-hour in-memory `genreImageCache`; returns `{ id, name, image_background }[]`

**Frontend (`src/`):**
- `entities/` — `Game` and `Genre` TypeScript interfaces
- `services/api-client.ts` — Axios instance with `baseURL: "/api"`
- `hooks/useData<T>(endpoint)` — generic base hook; fetches `T[]` with `AbortController` cleanup; returns `{ data, error, isLoading }`
- `hooks/useGames` / `hooks/useGenres` — thin wrappers over `useData`; all three return `{ data, error, isLoading }` — NOT named fields
- `components/ui/` — Chakra provider, color-mode, toaster, tooltip wiring

**Component tree:**
```
App (CSS Grid: nav / aside / main)
├── NavBar          (logo + dark/light toggle via next-themes)
├── GenreList       (aside; genre thumbnail list; filtering not yet wired up)
└── GamesGrid       (SimpleGrid; skeletons while loading, then GameCards)
    └── GameCardContainer
        ├── GameCardSkeleton
        └── GameCard  (cover image, title, CriticScore, PlatformIconList)
```

The `aside` is hidden on mobile (`display={{ base: "none", lg: "block" }}`).

**Key details:**
- **Chakra UI v3:** always use compound API (`Card.Root`, `Card.Body`, etc.) — v2 named exports don't exist
- **CriticScore:** green ≥ 75, yellow ≥ 60, red otherwise; hidden when `null`/`undefined`
- **Path alias:** `@` → `./src/` (both `vite.config.ts` and `tsconfig.json`)

## Environment

Frontend needs no `.env` (proxied through Vite).

Backend — create `server/.env` (see `server/.env.example`):
```
TWITCH_CLIENT_ID=<your_twitch_app_client_id>
TWITCH_CLIENT_SECRET=<your_twitch_app_client_secret>
```

Credentials from [Twitch Developer Console](https://dev.twitch.tv/console). `DOTENV_CONFIG_PATH` overrides the `.env` location (useful in Docker/CI).

## Debugging

- **Backend up:** `GET /api/health` → `{ ok: true }`
- **500 on `/api/genres`:** almost always missing/invalid Twitch credentials in `server/.env`
