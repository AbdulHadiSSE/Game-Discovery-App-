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
App (gameQuery: GameQuery state)
├── GenreList     → useGenres    → useData<Genre>    → /api/genres          → igdbRequest → IGDB
├── GamesGrid     → useGames     → useData<Game>     → /api/games?genreId=N&platforms=N → igdbRequest → IGDB
└── PlatformSelector → usePlatforms → useData<Platform> → /api/platforms (hardcoded list, no IGDB)
```

Vite proxies `/api/*` → `http://localhost:3003` in dev (`vite.config.ts`).

**`GameQuery` — the central state object:**
```ts
// Exported from src/App.tsx — imported by useGames and GamesGrid
export interface GameQuery {
  genre: Genre | null;
  platform: Platform | null;
}
```
`App` holds a single `useState<GameQuery>({} as GameQuery)`. Selections spread-update it: `setGameQuery({ ...gameQuery, genre })`. Both `useGames` and `GamesGrid` receive the whole `GameQuery` object.

**Backend (`server/`):**
- `index.ts` — Express app; mounts `/api/games`, `/api/genres`, `/api/platforms`, `/api/health`
- `igdb.ts` — Twitch OAuth token cache + typed `igdbRequest(endpoint, query)` helper; exports `normalizeIgdbImageUrl()` (adds `https:` to protocol-relative URLs)
- `routes/games.ts` — top-rated games (`rating_count >= 100`, sorted by rating desc); optional `?limit=N` (1–50, default 20), `?genreId=N`, and `?platforms=N`; normalizes to `{ id, name, background_image, platform, metacritic }`; `platform` is a comma-separated abbreviation string; `metacritic` = `aggregated_rating ?? rating` rounded, or `null`
- `routes/genres.ts` — all genres; uses `mapWithConcurrency` (concurrency 6) to find each genre's best-rated game cover; 24-hour in-memory `genreImageCache`; returns `{ id, name, image_background }[]`
- `routes/platforms.ts` — returns a hardcoded list of 9 major platforms `{ id, name, slug }`; no IGDB call (IGDB platform data is too fragmented to query reliably)

**Frontend (`src/`):**
- `entities/` — `Game`, `Genre`, `Platform` TypeScript interfaces
- `services/api-client.ts` — Axios instance with `baseURL: "/api"`
- `hooks/useData<T>(endpoint, requestConfig?, deps?)` — generic base hook; fetches `T[]` with `AbortController` cleanup; clears data on re-fetch; re-runs when `deps` changes (`deps ? [...deps] : []`); spreads `requestConfig` into the Axios call; returns `{ data, error, isLoading }`
- `hooks/useGames(gameQuery: GameQuery)` — passes `{ params: { genreId: gameQuery.genre?.id, platforms: gameQuery.platform?.id } }` to `useData`; deps should be `[gameQuery.genre?.id, gameQuery.platform?.id]` (primitive values, not the object itself)
- `hooks/useGenres` / `hooks/usePlatforms` — thin wrappers over `useData` with no deps (fetch once)

**Component tree:**
```
App (gameQuery: GameQuery state)
├── NavBar            (logo + dark/light toggle via next-themes)
├── GenreList         (aside; genre thumbnail list; bold on selection; calls onSelectGenre)
├── PlatformSelector  (Menu.Root dropdown in main area; calls onSelectPlatform)
└── GamesGrid         (receives full gameQuery; SimpleGrid 1/2/3 cols; skeletons while loading)
    └── GameCardContainer → GameCard (cover image, title, CriticScore, PlatformIconList)
```

The aside GridItem uses `hideBelow="lg"` (Chakra v3) to hide on mobile; aside width is `250px`.

**Key details:**
- **Chakra UI v3:** always use compound API (`Card.Root`, `Card.Body`, `Menu.Root`, `Menu.Trigger`, `Menu.Content`, `Menu.Item`, `List.Root`, `List.Item`) — v2 flat named exports (`MenuButton`, `MenuList`, etc.) do not exist in v3
- **`Menu` is a namespace in v3**, not a component — `<Menu>` causes a TS error; use `<Menu.Root>`
- **Responsive hiding:** use `hideBelow="lg"` / `hideAbove="lg"` directly on any layout component — `<Show above="lg">` is v2 API and does not exist in v3
- **`GameQuery` is exported from `App.tsx`** — `useGames` and `GamesGrid` import it from `@/App`
- **`useData` deps with state objects** — passing a `useState` object (e.g. `[gameQuery]`) as a dep is safe because React keeps the same reference between renders and only changes it on `setGameQuery(...)`. The infinite re-fetch risk only applies to objects created inline during render.
- **CriticScore:** green ≥ 75, yellow ≥ 60, red otherwise; hidden when `null`/`undefined`
- **Path alias:** `@` → `./src/` (both `vite.config.ts` and `tsconfig.json`)
- **Backend restart required** when adding new routes — `tsx watch` does not hot-reload route registrations in `index.ts`; it does hot-reload existing route handler files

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
- **Genre filter not working:** verify the query param name is `genreId` (not `genras` or `genres`) — backend reads `req.query.genreId`
- **Platform filter not working:** verify the query param name is `platforms` — backend reads `req.query.platforms`
