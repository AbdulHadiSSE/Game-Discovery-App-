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
App (selectedGenre state)
├── GenreList → useGenres → useData<Genre> → /api/genres → igdbRequest → IGDB
└── GamesGrid → useGames(selectedGenre) → useData<Game> → /api/games?genreId=N → igdbRequest → IGDB

PlatformSelector → usePlatforms → useData<Platform> → /api/platforms (hardcoded list, no IGDB)
```

Vite proxies `/api/*` → `http://localhost:3003` in dev (`vite.config.ts`).

**Backend (`server/`):**
- `index.ts` — Express app; mounts `/api/games`, `/api/genres`, `/api/platforms`, `/api/health`
- `igdb.ts` — Twitch OAuth token cache + typed `igdbRequest(endpoint, query)` helper; exports `normalizeIgdbImageUrl()` (adds `https:` to protocol-relative URLs)
- `routes/games.ts` — top-rated games (`rating_count >= 100`, sorted by rating desc); optional `?limit=N` (1–50, default 20) and `?genreId=N`; normalizes to `{ id, name, background_image, platform, metacritic }`; `platform` is a comma-separated abbreviation string; `metacritic` = `aggregated_rating ?? rating` rounded, or `null`
- `routes/genres.ts` — all genres; uses `mapWithConcurrency` (concurrency 6) to find each genre's best-rated game cover; 24-hour in-memory `genreImageCache`; returns `{ id, name, image_background }[]`
- `routes/platforms.ts` — returns a hardcoded list of 9 major platforms `{ id, name, slug }`; no IGDB call (IGDB platform data is too fragmented to query reliably)

**Frontend (`src/`):**
- `entities/` — `Game`, `Genre`, `Platform` TypeScript interfaces
- `services/api-client.ts` — Axios instance with `baseURL: "/api"`
- `hooks/useData<T>(endpoint, requestConfig?, deps?)` — generic base hook; fetches `T[]` with `AbortController` cleanup; clears data on re-fetch; re-runs when `deps` changes (`deps ? [...deps] : []`); spreads `requestConfig` into the Axios call; returns `{ data, error, isLoading }`
- `hooks/useGames(selectedGenre: Genre | null)` — passes `{ params: { genreId: selectedGenre?.id } }` and `[selectedGenre?.id]` as deps to `useData`
- `hooks/useGenres` / `hooks/usePlatforms` — thin wrappers over `useData` with no deps (fetch once)

**Component tree:**
```
App (selectedGenre: Genre | null state)
├── NavBar            (logo + dark/light toggle via next-themes; PlatformSelector lives here)
│   └── PlatformSelector  (Menu.Root dropdown; fetches platforms from usePlatforms)
├── GenreList         (aside; genre thumbnail list; bold on selection; calls onSelectGenre)
└── GamesGrid         (receives selectedGenre; SimpleGrid 1/2/3 cols; skeletons while loading)
    └── GameCardContainer → GameCard (cover image, title, CriticScore, PlatformIconList)
```

`App` owns `selectedGenre` state, passes `onSelectGenre` + `selectedGenre` to `GenreList` and `selectedGenre` to `GamesGrid`. The aside is hidden on mobile (`display={{ base: "none", lg: "block" }}`), aside width is `250px`.

**Key details:**
- **Chakra UI v3:** always use compound API (`Card.Root`, `Card.Body`, `Menu.Root`, `Menu.Trigger`, `Menu.Content`, `Menu.Item`, `List.Root`, `List.Item`) — v2 flat named exports (`MenuButton`, `MenuList`, etc.) do not exist in v3
- **`Menu` is a namespace in v3**, not a component — `<Menu>` causes a TS error; use `<Menu.Root>`
- **CriticScore:** green ≥ 75, yellow ≥ 60, red otherwise; hidden when `null`/`undefined`
- **Path alias:** `@` → `./src/` (both `vite.config.ts` and `tsconfig.json`)
- **Backend restart required** when adding new routes — `tsx` does not hot-reload route registrations in `index.ts`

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
- **Empty dropdown / empty grid:** check browser Network tab — a 404 on `/api/*` means the backend wasn't restarted after a new route was added
