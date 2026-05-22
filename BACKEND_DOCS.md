# Game Hub — Backend Technical Documentation

> **Purpose:** Presentation-ready backend reference for the Game Hub project.
> All content is derived from the actual source code.

---

## 1. Project Overview

### What Is Game Hub?

Game Hub is a **game discovery and browsing platform** — a web application that lets
users search, filter, and explore video game titles across genres and platforms.
The backend serves as a **Backend-for-Frontend (BFF) proxy layer** sitting between
the React client and the IGDB (Internet Game Database) third-party API.

### Core Backend Responsibilities

- Authenticate with the Twitch OAuth 2.0 server to obtain IGDB API tokens
- Accept filter/search requests from the frontend and translate them into IGDB queries
- Normalize and reshape raw IGDB responses into a clean, frontend-ready JSON format
- Cache OAuth tokens and genre cover images to reduce external API calls
- Serve a hardcoded platform list (avoiding IGDB's fragmented platform data)

### Why the Backend Matters

Without a backend layer, the frontend would need to embed Twitch credentials in
client-side code — a critical security risk. The backend:

- Keeps `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET` server-side only
- Absorbs IGDB API complexity (Apicalypse query language, protocol-relative URLs,
  search vs. sort mutual exclusion)
- Provides a stable, simple REST interface regardless of upstream IGDB changes

---

## 2. Backend Architecture

### Architecture Style

**Monolithic** — a single Express 5 process exposes all routes. No microservices,
no message queues, no worker threads.

### Request Flow

```
Browser (React)
    │
    │  HTTP GET /api/*
    ▼
Vite Dev Server (proxy: /api → localhost:3003)
    │
    │  HTTP GET /api/*
    ▼
Express 5 Server  (server/index.ts — port 3003)
    │
    ├── /api/health       → inline handler
    ├── /api/games        → routes/games.ts
    ├── /api/genres       → routes/genres.ts
    └── /api/platforms    → routes/platforms.ts (no upstream call)
                │
                │  POST https://api.igdb.com/v4/{endpoint}
                ▼
          IGDB API  (authenticated via Twitch Bearer token)
                │
                ▼
          igdb.ts (normalizeIgdbImageUrl, token cache)
                │
                ▼
        JSON response → Express → Vite Proxy → Browser
```

### Component Responsibilities

| Component       | File                         | Responsibility                                            |
|-----------------|------------------------------|-----------------------------------------------------------|
| Express App     | `server/index.ts`            | Bootstrap, route mounting, port binding                   |
| IGDB Client     | `server/igdb.ts`             | Token acquisition/cache, typed `igdbRequest()`, URL fixing|
| Games Route     | `server/routes/games.ts`     | Query building, filter/sort logic, response normalization |
| Genres Route    | `server/routes/genres.ts`    | Genre list + concurrent cover image resolution + cache    |
| Platforms Route | `server/routes/platforms.ts` | Returns hardcoded platform list (no IGDB call)            |

### Key Architectural Decision: No Database

The backend holds **no persistent state** beyond two in-memory caches.
IGDB is the authoritative data source. This keeps the deployment simple
(no DB provisioning) at the cost of depending entirely on IGDB uptime.

---

## 3. Technologies Used

| Technology    | Version | Purpose                           | Why Used                                                        |
|---------------|---------|-----------------------------------|-----------------------------------------------------------------|
| Node.js       | ≥ 18    | Runtime                           | Native `fetch` support (no extra HTTP client needed)            |
| Express 5     | ^5.1.0  | HTTP routing framework            | Mature, minimal, async-error-aware in v5                        |
| TypeScript 5  | ^5.9.x  | Static typing                     | Catches IGDB schema mismatches at compile time                  |
| tsx           | ^4.20.x | TS execution + watch mode         | Zero-config TS runner; faster DX than ts-node                   |
| dotenv        | ^17.x   | Environment variable loading      | Standard `.env` management; path override via `DOTENV_CONFIG_PATH` |
| Native `fetch`| built-in| HTTP client for Twitch/IGDB calls | No extra dependency (Node 18+)                                  |
| Vite Proxy    | (frontend)| Forward `/api/*` to Express in dev | Eliminates CORS issues; one origin in both dev and prod       |

---

## 4. Authentication & Authorization

### User Authentication

**None implemented.** Game Hub has no user accounts, login, or sessions.
The application is fully public — anyone can browse games without authentication.

### Twitch / IGDB Authentication (Service-to-Service)

IGDB requires a valid **Twitch Client Credentials OAuth 2.0** token on every request.

#### Authentication Flow

```
Express Server (startup or first request)
    │
    │  POST https://id.twitch.tv/oauth2/token
    │  ?client_id=XXX&client_secret=XXX&grant_type=client_credentials
    ▼
Twitch Identity Server
    │
    │  { access_token, expires_in, token_type }
    ▼
igdb.ts — tokenCache
    { token: "Bearer abc...", expiresAtMs: now + (expires_in - 60s) * 1000 }
```

#### Token Cache Logic (`server/igdb.ts`)

```typescript
// Token is reused until 60 seconds before Twitch reports it expires
if (tokenCache.token && Date.now() < tokenCache.expiresAtMs) {
  return tokenCache.token;  // cache hit — no network call
}
// else: fetch a new token and update the cache
```

The 60-second safety margin prevents using a token that expires mid-flight.

#### Credential Storage

| Credential             | Location      | Never in    |
|------------------------|---------------|-------------|
| `TWITCH_CLIENT_ID`     | `server/.env` | source code |
| `TWITCH_CLIENT_SECRET` | `server/.env` | source code |

`requireEnv()` throws at startup if either variable is absent, giving
a fast-fail rather than a cryptic downstream error.

---

## 5. Database Design

**No database is used.** All game, genre, and platform data is fetched live from
IGDB on each request (with caching for genre images).

### In-Memory Caches (the only persistent state)

#### 1. Twitch Token Cache

```typescript
let tokenCache: { token: string | null; expiresAtMs: number } = {
  token: null,
  expiresAtMs: 0,
};
```

- **Scope:** process-global singleton
- **TTL:** dynamic — set to `expires_in - 60` seconds per Twitch response
- **Eviction:** time-based (checked on every IGDB request)

#### 2. Genre Image Cache

```typescript
let genreImageCache:
  | { expiresAt: number; imagesByGenreId: Map<number, string> }
  | undefined;
```

- **Scope:** process-global singleton
- **TTL:** 24 hours (`GENRE_IMAGE_CACHE_TTL_MS = 1000 * 60 * 60 * 24`)
- **Key:** IGDB genre ID (number)
- **Value:** normalized cover image URL string
- **Eviction:** full cache replacement on TTL expiry

#### Platform Data (hardcoded)

```typescript
const PLATFORMS = [
  { id: 6,   name: "PC",              slug: "pc"           },
  { id: 167, name: "PlayStation 5",   slug: "ps5"          },
  { id: 48,  name: "PlayStation 4",   slug: "ps4"          },
  { id: 169, name: "Xbox Series X|S", slug: "xbox-series-x"},
  { id: 49,  name: "Xbox One",        slug: "xboxone"      },
  { id: 12,  name: "Xbox 360",        slug: "xbox360"      },
  { id: 130, name: "Nintendo Switch", slug: "switch"       },
  { id: 3,   name: "iOS",             slug: "ios"          },
  { id: 34,  name: "Android",         slug: "android"      },
];
```

Hardcoded because IGDB platform results are too fragmented to query reliably.

---

## 6. API Design

### Style: REST over HTTP

All endpoints use `GET`. Responses are JSON arrays. Errors return
`{ "message": "..." }` with an appropriate HTTP status code.

### Endpoint Reference

| Method | Endpoint         | Query Params                                          | Description                  |
|--------|------------------|-------------------------------------------------------|------------------------------|
| GET    | `/api/health`    | —                                                     | Liveness check               |
| GET    | `/api/games`     | `limit`, `genreId`, `platforms`, `ordering`, `search` | Filtered game list           |
| GET    | `/api/genres`    | —                                                     | Genre list with cover images |
| GET    | `/api/platforms` | —                                                     | Platform list (hardcoded)    |

---

#### `GET /api/health`

```json
{ "ok": true }
```

---

#### `GET /api/games`

**Query Parameters:**

| Param      | Type   | Default    | Constraints                                                          |
|------------|--------|------------|----------------------------------------------------------------------|
| `limit`    | number | `20`       | Clamped 1–50                                                         |
| `genreId`  | number | —          | Must match `/^\d+$/`                                                 |
| `platforms`| number | —          | Must match `/^\d+$/`                                                 |
| `ordering` | string | `"-rating"`| One of: `-added`, `name`, `-release`, `-metacritic`, `-rating`      |
| `search`   | string | —          | Free text; quotes stripped                                           |

**Example Request:**

```
GET /api/games?genreId=12&platforms=167&ordering=-metacritic&limit=20
```

**Example Response:**

```json
[
  {
    "id": 1942,
    "name": "The Last of Us Part II",
    "background_image": "https://images.igdb.com/igdb/image/upload/t_screenshot_big/abc.jpg",
    "platform": "PS5, PS4",
    "metacritic": 93
  }
]
```

**Important: Search vs Sort mutual exclusion**

IGDB forbids combining `search "text";` with `sort`. When `?search=` is set:
- `sort` clause is **omitted** from the IGDB query
- `rating_count >= 100` filter is **relaxed** (allows obscure titles to surface)

```typescript
const query = [
  searchText ? `search "${searchText.replace(/"/g, "")}";\n` : "",
  `fields id, name, cover.url, screenshots.url, platforms.abbreviation, ...`,
  whereClause,
  searchText ? "" : `sort ${sortField};`,  // omitted when searching
  `limit ${limit};`,
].filter(Boolean).join("\n");
```

---

#### `GET /api/genres`

**Example Response:**

```json
[
  { "id": 12, "name": "Role-playing (RPG)", "image_background": "https://images.igdb.com/..." },
  { "id": 5,  "name": "Shooter",            "image_background": "https://images.igdb.com/..." }
]
```

Genre IDs are pre-selected and ordered by relevance:

```typescript
const POPULAR_GENRE_IDS = [30, 29, 12, 15, 5, 13, 9, 8, 10, 14, 4, 31, 7, 11];
```

---

#### `GET /api/platforms`

**Example Response:**

```json
[
  { "id": 6,   "name": "PC",            "slug": "pc"  },
  { "id": 167, "name": "PlayStation 5", "slug": "ps5" }
]
```

---

### Error Handling

```typescript
try {
  const igdbGames = await igdbRequest<IgdbGame[]>("games", query);
  res.json(games);
} catch (e: any) {
  res.status(500).json({ message: e?.message ?? "Server error" });
}
```

All route handlers use `try/catch`. Errors from IGDB (bad credentials,
rate limit, timeout) propagate as `500` with the upstream message.

---

## 7. Real-Time Features

**None implemented.** Game Hub is a browsing/discovery platform with no
multiplayer functionality, live updates, or chat system.

All client communication is standard HTTP request/response.
No WebSockets, no Server-Sent Events, no Socket.IO.

---

## 8. Game Logic Handling

As a **discovery platform** (not a game engine), Game Hub's "logic" is
entirely about data retrieval and transformation.

### IGDB Query Builder (`routes/games.ts`)

The query builder assembles Apicalypse-syntax queries dynamically:

```
fields id, name, cover.url, screenshots.url, platforms.abbreviation,
       rating, aggregated_rating;
where rating_count >= 100 & genres = (12) & platforms = (167);
sort aggregated_rating desc;
limit 20;
```

### Sort Map

```typescript
const SORT_MAP: Record<string, string> = {
  "-added":      "created_at desc",
  "name":        "name asc",
  "-release":    "first_release_date desc",
  "-metacritic": "aggregated_rating desc",
  "-rating":     "rating desc",
};
```

### Response Normalization

Raw IGDB data is reshaped before leaving the backend:

| IGDB field                      | API field          | Transform                                     |
|---------------------------------|--------------------|-----------------------------------------------|
| `screenshots[0].url`            | `background_image` | `t_thumb` → `t_screenshot_big`, add `https:`  |
| `cover.url` (fallback)          | `background_image` | `t_thumb` → `t_cover_big`, add `https:`       |
| `aggregated_rating \|\| rating` | `metacritic`       | `Math.round()`, `null` if both absent         |
| `platforms[].abbreviation`      | `platform`         | Joined as comma-separated string              |

### Image URL Normalization

IGDB returns protocol-relative URLs (`//images.igdb.com/...`).
`normalizeIgdbImageUrl()` prepends `https:`:

```typescript
export function normalizeIgdbImageUrl(url?: string | null): string | null {
  if (!url) return null;
  return url.startsWith("//") ? `https:${url}` : url;
}
```

---

## 9. Security Measures

### Implemented

| Measure                  | Where               | Detail                                                       |
|--------------------------|---------------------|--------------------------------------------------------------|
| Credential isolation     | `server/.env`       | Twitch secrets never sent to the client                      |
| Numeric ID validation    | `routes/games.ts`   | `/^\d+$/` regex rejects non-numeric `genreId`/`platforms`    |
| Search input sanitization| `routes/games.ts`   | `replace(/"/g, "")` strips quotes, `.trim()` clears padding  |
| Limit clamping           | `routes/games.ts`   | `Math.min(50, Math.max(1, Number(limit)))` prevents abuse    |
| Fail-fast on missing env | `igdb.ts`           | `requireEnv()` throws at first request if credentials absent |

### Not Yet Implemented (Recommended)

| Gap                | Recommended Solution                                        |
|--------------------|-------------------------------------------------------------|
| Rate limiting      | `express-rate-limit` — prevent IGDB quota exhaustion        |
| Request size limits| `express.json({ limit: '10kb' })` — reject large bodies     |
| CORS policy        | `cors()` middleware locked to the frontend origin           |
| HTTP headers       | `helmet` middleware — sets security-related HTTP headers    |

---

## 10. Performance Optimization

### Token Caching

Every IGDB request requires a valid Bearer token. Without caching, each
API call would first make a round-trip to Twitch. The in-memory cache
eliminates this overhead for the token's lifetime (~hours).

### Genre Image Caching (24-hour TTL)

`/api/genres` triggers up to 14 IGDB sub-queries (one cover image per genre).
The `genreImageCache` Map stores resolved URLs and skips re-fetching for 24 hours.

### Concurrent Genre Image Fetching

`mapWithConcurrency` runs up to **6 parallel IGDB requests** instead of
fetching genre covers sequentially:

```typescript
async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T, idx: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const workers = Array.from({ length: Math.max(1, concurrency) }, async () => {
    while (true) {
      const idx = nextIndex++;
      if (idx >= items.length) return;
      results[idx] = await mapper(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return results;
}
```

**Effect:** 14 genre images fetch in `ceil(14/6) = 3` waves instead of 14 serial requests.

### Image Size Optimization

IGDB thumbnails (`t_thumb`, ~90×128px) are replaced with larger variants:

| Context       | Requested size     | Approx. resolution |
|---------------|--------------------|--------------------|
| Game card     | `t_screenshot_big` | 889×500            |
| Genre sidebar | `t_cover_big`      | 264×374            |

### Node.js Memory

Both npm scripts set `NODE_OPTIONS=--max-old-space-size=4096` to prevent
OOM crashes when processing large IGDB payloads.

---

## 11. Deployment & DevOps

> The following reflects the current development setup. Production
> configuration is not yet defined in the repository.

### Development Setup

```
Root package (game-hub)           Port 5173 (Vite HMR)
    + concurrently
Server package (game-hub-server)  Port 3003 (Express)
```

```bash
npm run dev:full
# concurrently -k -n web,api -c cyan,magenta "npm run dev" "npm --prefix server run dev"
```

`tsx watch index.ts` hot-reloads **handler files** (games.ts, genres.ts) but
**not** `index.ts` itself — adding new routes requires a manual restart.

### Environment Variables

| Variable               | Package | Required | Description                               |
|------------------------|---------|----------|-------------------------------------------|
| `TWITCH_CLIENT_ID`     | server  | Yes      | Twitch application client ID              |
| `TWITCH_CLIENT_SECRET` | server  | Yes      | Twitch application client secret          |
| `PORT`                 | server  | No       | HTTP port (default: `3003`)               |
| `DOTENV_CONFIG_PATH`   | server  | No       | Override `.env` file location (CI/Docker) |

### Recommended Production Architecture

```
                   ┌─────────────┐
                   │  CDN / WAF  │  (Cloudflare / AWS CloudFront)
                   └──────┬──────┘
                          │
               ┌──────────▼──────────┐
               │   Reverse Proxy     │  (Nginx / AWS ALB)
               └──────────┬──────────┘
                          │
          ┌───────────────▼───────────────┐
          │   Static Files (React build)  │  (S3 / Vercel / Nginx)
          └───────────────────────────────┘
                          │
               ┌──────────▼──────────┐
               │   Express API       │  (Railway / Render / EC2)
               │   (game-hub-server) │
               └─────────────────────┘
                          │
               ┌──────────▼──────────┐
               │   IGDB API          │  (external)
               └─────────────────────┘
```

### Recommended Dockerfile (server)

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ .
RUN npx tsc
ENV PORT=3003
EXPOSE 3003
CMD ["node", "dist/index.js"]
```

---

## 12. Challenges & Solutions

| Problem                                   | Cause                                                         | Solution                                                                  |
|-------------------------------------------|---------------------------------------------------------------|---------------------------------------------------------------------------|
| IGDB rejects `search` + `sort` combined   | IGDB API constraint — mutually exclusive directives           | Detect `searchText` presence; conditionally omit `sort` clause            |
| Protocol-relative image URLs (`//...`)    | IGDB returns schemeless URLs                                  | `normalizeIgdbImageUrl()` prepends `https:` when URL starts with `//`     |
| Twitch token expiry mid-session           | OAuth tokens have limited lifetime                            | In-memory token cache with 60-second early-expiry safety margin           |
| 14 genre cover lookups too slow serially  | Each genre needs a separate IGDB call for its cover image     | `mapWithConcurrency(items, 6, ...)` — 6 parallel requests per wave        |
| Genre images re-fetched on every load     | No persistence layer to store image URLs                      | In-memory `genreImageCache` Map with 24-hour TTL                          |
| Platform data too fragmented in IGDB      | IGDB stores hundreds of obscure platforms with poor metadata  | Hardcoded list of 9 major platforms with known IGDB IDs                   |
| Empty search results for new/niche games  | `rating_count >= 100` filter is too strict for search         | Relax `rating_count` filter when `searchText` is present                  |
| Hot reload misses new routes              | `tsx watch` doesn't re-execute `index.ts` on file change      | Manual backend restart required after adding a route to `index.ts`        |

---

## 13. Future Improvements

### Caching Layer (Redis)
Replace process-level Maps with Redis for shared caches across multiple
server instances. Enables horizontal scaling without cache misses.

### Persistent Database
Add a PostgreSQL or MongoDB layer to store:
- Curated game collections
- User favorites/wishlists
- Cached IGDB responses with configurable TTL (reduces IGDB dependency)

### User Accounts
Introduce JWT-based authentication to support:
- Saved game lists
- Custom genre preferences
- Personal ratings

### Rate Limiting
Add `express-rate-limit` per IP to prevent IGDB quota exhaustion from
high-traffic or abusive clients.

### Pagination
Current API returns a flat array. Add `offset`/`cursor` pagination
to support infinite scroll beyond the 50-game IGDB limit.

### Microservices Extraction
As features grow, split into dedicated services:
- `auth-service` (user accounts, JWT)
- `games-service` (IGDB proxy + caching)
- `user-data-service` (favorites, ratings)

### GraphQL API
Replace REST with a GraphQL schema to let the frontend request exactly
the fields it needs — reducing over-fetching from the current fixed shape.

### Observability
Add structured logging (`pino` or `winston`) and metrics
(`prom-client` + Prometheus/Grafana) to replace the current
`console.log("[DEBUG] ...")` calls.

---

## 14. Backend Workflow Summary

Complete lifecycle from browser request to response:

```
Step 1 — Browser sends request
    GET /api/games?genreId=12&platforms=167&ordering=-metacritic
    → intercepted by Vite proxy → forwarded to Express :3003

Step 2 — Input validation (routes/games.ts)
    genreId "12"    → /^\d+$/ passes → Number(12)
    platforms "167" → /^\d+$/ passes → Number(167)
    ordering "-metacritic" → SORT_MAP lookup → "aggregated_rating desc"
    search: absent  → searchText = null

Step 3 — Query construction
    filters = ["rating_count >= 100", "genres = (12)", "platforms = (167)"]
    sort = "aggregated_rating desc"  (included because no search)
    Apicalypse query assembled as multi-line string

Step 4 — Twitch token check (igdb.ts)
    tokenCache.expiresAtMs > Date.now() ?
      YES → use cached token (no network call)
      NO  → POST id.twitch.tv/oauth2/token → cache new token

Step 5 — IGDB request (igdb.ts)
    POST https://api.igdb.com/v4/games
    Headers: Client-ID, Authorization: Bearer <token>
    Body: Apicalypse query string

Step 6 — Response normalization (routes/games.ts)
    For each raw IgdbGame:
      - Pick screenshot or cover URL → replace t_thumb size → normalizeIgdbImageUrl
      - Round aggregated_rating → metacritic
      - Join platform abbreviations → "PS5, PS4"
    Return ApiGame[] array

Step 7 — Express sends JSON response
    res.json(games)  → 200 OK + JSON array
    → Vite proxy forwards to browser
    → React state update → UI renders game cards
```

---

## 15. Conclusion

### Backend Strengths

| Dimension      | Assessment                                                                   |
|----------------|------------------------------------------------------------------------------|
| **Simplicity** | Zero-dependency data layer — no DB to provision, migrate, or back up         |
| **Security**   | Twitch credentials isolated server-side; numeric inputs validated by regex   |
| **Performance**| Concurrent genre fetching (6 parallel) + dual in-memory caches               |
| **Correctness**| TypeScript end-to-end; IGDB types defined; normalization handled at runtime  |
| **Reliability**| Fast-fail on missing env vars; graceful error propagation to frontend        |

### Current Limitations

- **Single process** — no horizontal scaling; cache is not shared across instances
- **No rate limiting** — heavy traffic could exhaust the IGDB/Twitch API quota
- **In-memory caches only** — lost on every server restart
- **No observability** — debug `console.log` calls are not structured or searchable

### Summary

Game Hub's backend is a lean, focused BFF proxy that cleanly abstracts
IGDB's complexity behind a simple REST API. Its architecture is well-suited
to a single-developer project or teaching context. The natural next step
is adding Redis-backed caching and rate limiting before any public deployment.
