# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start Vite dev server with hot reload
npm run build     # Type-check (tsc) then bundle for production
npm run preview   # Serve the production build locally
```

No test suite is configured.

## Architecture

**Stack:** React 18 + TypeScript + Vite, Chakra UI v3, Axios, next-themes.

**Data flow:**
```
GamesGrid (component)
  └─> useGames (hook)        src/hooks/useGames.ts
      └─> apiClient (Axios)  src/services/api-client.ts
          └─> RapidAPI GET /games
```

**Folder roles:**
- `src/components/` — UI components; `ui/` sub-folder contains Chakra/theme wiring (provider, color-mode, toaster, tooltip)
- `src/hooks/` — custom data-fetching hooks (currently `useGames`)
- `src/services/` — Axios instance with RapidAPI base URL and auth headers

**Component hierarchy:**
```
App (CSS Grid: nav / aside / main)
├── NavBar         (logo + dark/light toggle)
└── GamesGrid      (responsive SimpleGrid)
    └── GameCard   (thumbnail, title, PlatformIconList)
```

**Theme:** `ColorModeButton` in NavBar toggles dark/light via next-themes; the provider wraps the whole app in `src/components/ui/provider.tsx`.

**Path alias:** `@` resolves to `./src/` (configured in both `vite.config.ts` and `tsconfig.json`).

## API & Environment

Create `.env.local` at the repo root with:

```
VITE_RAPIDAPI_KEY=<your_key>
VITE_RAPIDAPI_HOST=free-to-play-games-database.p.rapidapi.com
```

The Axios instance in `src/services/api-client.ts` reads these via `import.meta.env.VITE_*` and attaches them as RapidAPI request headers. All hooks use `AbortController` for request cancellation on component unmount.
