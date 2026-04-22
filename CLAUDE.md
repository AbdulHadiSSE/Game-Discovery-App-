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
      └─> apiClient (Axios)     src/services/api-client.ts  →  /api/* (proxied)
          └─> Express server    server/index.ts
              └─> igdbRequest   server/igdb.ts  →  IGDB API (Twitch OAuth)
```

Vite proxies `/api/*` to `http://localhost:3001` in dev (configured in `vite.config.ts`).

**API layer (`server/`):**
- `server/index.ts` — Express app, mounts routes at `/api/games` and `/api/health`
- `server/igdb.ts` — Twitch OAuth token cache + `igdbRequest()` helper for IGDB API calls
- `server/routes/games.ts` — fetches top-rated games from IGDB (filtered to `rating_count >= 100`), normalizes to `{ id, title, thumbnail, platform }`. Cover URLs have `t_thumb` replaced with `t_cover_big` for higher-resolution images.

**Frontend structure:**
- `src/entities/Game.ts` — `Game` interface (`id`, `title`, `thumbnail`, `platform`)
- `src/components/` — UI components; `ui/` sub-folder contains Chakra/theme wiring (provider, color-mode, toaster, tooltip)
- `src/hooks/` — custom data-fetching hooks; all use `AbortController` for cleanup on unmount
- `src/services/api-client.ts` — Axios instance with `baseURL: "/api"`

**Component hierarchy:**
```
App (CSS Grid: nav / aside / main)
├── NavBar         (logo + dark/light toggle)
└── GamesGrid      (responsive SimpleGrid)
    └── GameCard   (thumbnail, title, PlatformIconList)
        └── PlatformIconList  (maps platform strings → react-icons)
```

**Theme:** `ColorModeButton` in NavBar toggles dark/light via next-themes; the provider wraps the whole app in `src/components/ui/provider.tsx`.

**Path alias:** `@` resolves to `./src/` (configured in both `vite.config.ts` and `tsconfig.json`).

## Environment

**Frontend** — no `.env` file needed (Axios hits the local proxy).

**Backend** — create `server/.env` with:
```
TWITCH_CLIENT_ID=<your_twitch_app_client_id>
TWITCH_CLIENT_SECRET=<your_twitch_app_client_secret>
```

Obtain credentials from the [Twitch Developer Console](https://dev.twitch.tv/console). The server fetches a client-credentials OAuth token automatically and caches it in memory until near expiry.

The `DOTENV_CONFIG_PATH` env var overrides where `dotenv` looks for the `.env` file (useful for Docker / CI).
