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

# Preview the production build locally
npm run preview

# Backend only
npm --prefix server run dev
```

No test suite is configured. (`playwright` is installed as a devDependency but no tests have been written yet.)

> **PowerShell:** `&&` is not a valid separator in all PS environments — use the npm scripts above, or `;` to chain commands.

## Architecture

**Stack:** React 18 + TypeScript + Vite (frontend), Express 5 + TypeScript + tsx (backend), Chakra UI v3, Axios, next-themes.

Two separate Node packages: root (`game-hub`) for the frontend, `server/` for the backend.

**Data flow:**
```
App (gameQuery: GameQuery state)
├── NavBar        → SearchInput   → onSearch → setGameQuery(searchText)
├── GenreList     → useGenres     → useData<Genre>    → /api/genres
├── GamesGrid     → useGames      → useData<Game>     → /api/games?genreId=N&platforms=N&ordering=X&search=Q
└── PlatformSelector → usePlatforms → useData<Platform> → /api/platforms (hardcoded, no IGDB)
```

Vite proxies `/api/*` → `http://localhost:3003` in dev (`vite.config.ts`).

**`GameQuery` — the central state object:**
```ts
// Exported from src/App.tsx — imported by useGames and GamesGrid
export interface GameQuery {
  genre: Genre | null;
  platform: Platform | null;
  sortOrder: string;
  searchText: string;
}
```
`App` holds a single `useState<GameQuery>({} as GameQuery)`. All selections spread-update it: `setGameQuery({ ...gameQuery, genre })`. Every consumer (`useGames`, `GamesGrid`) receives the whole object.

**Backend (`server/`):**
- `index.ts` — Express app; mounts `/api/games`, `/api/genres`, `/api/platforms`, `/api/health`
- `igdb.ts` — Twitch OAuth token cache + typed `igdbRequest(endpoint, query)` helper; exports `normalizeIgdbImageUrl()` (adds `https:` to protocol-relative URLs)
- `routes/games.ts` — accepts `?limit=N` (1–50, default 20), `?genreId=N`, `?platforms=N`, `?ordering=X`, `?search=Q`; when `search` is present it uses IGDB's `search "text";` directive and drops `sort` (IGDB forbids combining them) and relaxes `rating_count >= 100`; normalizes to `{ id, name, background_image, platform, metacritic, rating_top }` — `rating_top` is derived from IGDB score (0–100): ≥85→5, ≥70→4, ≥50→3, else 1 (maps to Emoji component's 🎯/👍/😐 thresholds)
- `routes/genres.ts` — all genres; uses `mapWithConcurrency` (concurrency 6) to find each genre's best-rated game cover; 24-hour in-memory `genreImageCache`; returns `{ id, name, image_background }[]`
- `routes/platforms.ts` — returns a hardcoded list of 9 major platforms `{ id, name, slug }`; no IGDB call (IGDB platform data is too fragmented to query reliably)

**Frontend (`src/`):**
- `theme.ts` — custom Chakra v3 system via `createSystem(defaultConfig, ...)` with an overridden gray color scale (50–900); consumed by `components/ui/provider.tsx` as `<ChakraProvider value={system}>` — **do not import `defaultSystem`** anywhere, always use this custom system
- `entities/` — `Game` (`id, name, background_image, platform, metacritic, rating_top`), `Genre`, `Platform` TypeScript interfaces
- `services/api-client.ts` — Axios instance with `baseURL: "/api"`
- `hooks/useData<T>(endpoint, requestConfig?, deps?)` — generic base hook; fetches `T[]` with `AbortController` cleanup; clears data on re-fetch; re-runs when `deps` changes; spreads `requestConfig` into the Axios call; returns `{ data, error, isLoading }`
- `hooks/useGames(gameQuery: GameQuery)` — passes `{ params: { genreId, platforms, ordering, search } }` to `useData`; uses `[gameQuery]` as deps (safe — `setGameQuery` always replaces the reference)
- `hooks/useGenres` / `hooks/usePlatforms` — thin wrappers over `useData` with no deps (fetch once)
- `index.css` — global styles; currently sets `form { width: 100%; }` so `SearchInput`'s form fills the navbar

**Component tree:**
```
App (gameQuery: GameQuery state)
├── NavBar            (logo + SearchInput + dark/light toggle; accepts onSearch prop)
│   └── SearchInput   (form wrapper + InputGroup; calls onSearch(ref.current.value) on submit)
├── GenreList         (aside; genre thumbnail list; bold on selection; calls onSelectGenre)
├── GameHeading       (renders "{platform} {genre} Games" heading; receives full gameQuery)
├── PlatformSelector  (Menu.Root dropdown; calls onSelectPlatform)
├── SortSelector      (Menu.Root dropdown; calls onSelectSortOrder)
└── GamesGrid         (receives full gameQuery; SimpleGrid 1/2/3 cols; skeletons while loading)
    └── GameCardContainer → GameCard (cover image, title, CriticScore, PlatformIconList, Emoji)
```

The aside `GridItem` uses `hideBelow="lg"` to hide on mobile; aside width is `250px`.

**Key details:**
- **Theming (v3 vs v2):** Chakra UI v3 replaced `extendTheme()` with `createSystem(defaultConfig, overrides)` — `src/theme.ts` holds the custom gray scale; `provider.tsx` passes `defaultTheme="dark"` to `ColorModeProvider` (next-themes), which is the v3 equivalent of v2's `initialColorMode: 'dark'`
- **Chakra UI v3:** always use compound API (`Card.Root`, `Card.Body`, `Menu.Root`, `Menu.Trigger`, `Menu.Content`, `Menu.Item`, `List.Root`, `List.Item`) — v2 flat named exports (`MenuButton`, `MenuList`, etc.) do not exist in v3
- **`Menu` is a namespace in v3**, not a component — `<Menu>` causes a TS error; use `<Menu.Root>`
- **`InputGroup` in v3** takes `startElement`/`endElement` as props — there is no `InputLeftElement` child component (v2 API)
- **Responsive hiding:** use `hideBelow="lg"` / `hideAbove="lg"` directly on any layout component — `<Show above="lg">` is v2 and does not exist in v3
- **`GameQuery` is exported from `App.tsx`** — `useGames` and `GamesGrid` import it from `@/App`
- **IGDB search vs sort:** `search "text";` and `sort` cannot coexist in one IGDB query — when `searchText` is set, the backend omits `sort` and relaxes `rating_count` filter
- **CriticScore:** green ≥ 75, yellow ≥ 60, red otherwise; hidden when `null`/`undefined`
- **Emoji** (`src/components/Emoji.tsx`): renders native text emoji based on `rating_top` — 3→😐, 4→👍, 5→🎯; returns `null` for values < 3 or falsy; uses `<Text>` not `<Image>` (no asset files)
- **`getCroppedImageUrl`** (`src/services/image-url.ts`) is intentionally a passthrough — IGDB image sizing is handled on the backend (`t_screenshot_big`, `t_cover_big`), so no URL transformation is needed on the frontend
- **Path alias:** `@` → `./src/` (both `vite.config.ts` and `tsconfig.json`)
- **Backend restart required** when adding new routes — `tsx watch` hot-reloads handler files but not new route registrations in `index.ts`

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
- **Search returns nothing:** confirm the backend is running and the request includes `?search=` — search uses IGDB's `search` directive which cannot be combined with `sort`
- **Genre filter not working:** verify the query param name is `genreId` (not `genres`) — backend reads `req.query.genreId`
- **Platform filter not working:** verify the query param name is `platforms` — backend reads `req.query.platforms`
