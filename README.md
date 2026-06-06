# Game Hub

A game discovery app that lets you browse, search, and filter games pulled live from the [IGDB](https://www.igdb.com/) database. Built as a React practice project following the [Code with Mosh](https://codewithmosh.com/) React course, adapted to use IGDB instead of RAWG.

## Features

- Browse games with cover images, Metacritic scores, and platform icons
- Filter by **genre** (sidebar) and **platform** (dropdown)
- **Sort** by relevance, name, release date, popularity, or average rating
- **Search** games by name
- Rating emoji indicators — 🎯 exceptional, 👍 recommended, 😐 meh
- Skeleton loading states
- **Dark / light mode** toggle (defaults to dark)
- Responsive layout — genre sidebar hides on mobile

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite |
| UI | Chakra UI v3, react-icons |
| HTTP | Axios |
| Theme | next-themes |
| Backend | Express 5, TypeScript, tsx |
| Data | IGDB API (via Twitch OAuth) |

## Prerequisites

- Node.js 18+
- A free [Twitch Developer](https://dev.twitch.tv/console) account to get IGDB API credentials

## Getting Started

### 1. Clone and install dependencies

```bash
git clone <repo-url>
cd game-hub

# Install frontend dependencies
npm install

# Install backend dependencies
npm --prefix server install
```

### 2. Configure the backend

Create `server/.env` (use `server/.env.example` as reference):

```env
TWITCH_CLIENT_ID=your_twitch_client_id
TWITCH_CLIENT_SECRET=your_twitch_client_secret
```

Get credentials from the [Twitch Developer Console](https://dev.twitch.tv/console) — create an application, then copy the Client ID and generate a Client Secret.

### 3. Run the app

```bash
# Start frontend + backend together (recommended)
npm run dev:full
```

Open [http://localhost:5173](http://localhost:5173).

Other commands:

```bash
npm run dev          # Frontend only (http://localhost:5173)
npm run build        # Production build (type-checks first)
npm run preview      # Preview the production build locally
npm --prefix server run dev   # Backend only (http://localhost:3003)
```

## Project Structure

```
game-hub/
├── src/                    # React frontend
│   ├── components/         # UI components
│   ├── hooks/              # useData, useGames, useGenres, usePlatforms
│   ├── entities/           # TypeScript interfaces (Game, Genre, Platform)
│   ├── services/           # Axios instance (api-client.ts)
│   └── theme.ts            # Custom Chakra UI v3 system (gray color scale)
└── server/                 # Express backend
    ├── routes/
    │   ├── games.ts        # GET /api/games — filtering, sorting, search
    │   ├── genres.ts       # GET /api/genres — with cover image per genre
    │   └── platforms.ts    # GET /api/platforms — hardcoded list of 9 platforms
    └── igdb.ts             # Twitch OAuth token cache + IGDB request helper
```

## API Endpoints

| Endpoint | Query Params | Description |
|----------|-------------|-------------|
| `GET /api/games` | `genreId`, `platforms`, `ordering`, `search`, `limit` | Fetch games with filters |
| `GET /api/genres` | — | All genres with cover images (cached 24h) |
| `GET /api/platforms` | — | Hardcoded list of 9 major platforms |
| `GET /api/health` | — | Backend health check |

## Notes

- Vite proxies all `/api/*` requests to `http://localhost:3003` in development
- The IGDB `search` directive and `sort` cannot be combined — sorting is disabled when a search query is active
- Genre images are cached in memory for 24 hours to reduce IGDB API calls
