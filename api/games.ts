import type { VercelRequest, VercelResponse } from "@vercel/node";
import { igdbRequest, normalizeIgdbImageUrl } from "./_igdb.js";

type IgdbPlatform = { abbreviation?: string | null };
type IgdbCover = { url?: string | null };
type IgdbScreenshot = { url?: string | null };

type IgdbGame = {
  id: number;
  name: string;
  cover?: IgdbCover | null;
  screenshots?: IgdbScreenshot[] | null;
  platforms?: IgdbPlatform[] | null;
  rating?: number | null;
  aggregated_rating?: number | null;
};

type ApiGame = {
  id: number;
  name: string;
  background_image: string;
  platform: string;
  metacritic: number | null;
  rating_top: number;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const limitRaw = req.query.limit;
  const limit =
    typeof limitRaw === "string" ? Math.min(50, Math.max(1, Number(limitRaw))) : 20;

  const genreIdRaw = req.query.genreId;
  const genreId =
    typeof genreIdRaw === "string" && /^\d+$/.test(genreIdRaw)
      ? Number(genreIdRaw)
      : null;

  const platformIdRaw = req.query.platforms;
  const platformId =
    typeof platformIdRaw === "string" && /^\d+$/.test(platformIdRaw)
      ? Number(platformIdRaw)
      : null;

  const searchRaw = req.query.search;
  const searchText =
    typeof searchRaw === "string" && searchRaw.trim() !== ""
      ? searchRaw.trim()
      : null;

  const orderingRaw = req.query.ordering;
  const SORT_MAP: Record<string, string> = {
    "-added":      "created_at desc",
    "name":        "name asc",
    "-release":    "first_release_date desc",
    "-metacritic": "aggregated_rating desc",
    "-rating":     "rating desc",
  };
  const sortField =
    typeof orderingRaw === "string" && orderingRaw.trim() !== ""
      ? (SORT_MAP[orderingRaw] ?? "rating desc")
      : "rating desc";

  const filters: string[] = [];
  if (!searchText) filters.push("rating_count >= 100");
  if (genreId) filters.push(`genres = (${genreId})`);
  if (platformId) filters.push(`platforms = (${platformId})`);
  const whereClause = filters.length > 0 ? `where ${filters.join(" & ")};` : "";

  const query = [
    searchText ? `search "${searchText.replace(/"/g, "")}";\n` : "",
    `fields id, name, cover.url, screenshots.url, platforms.abbreviation, rating, aggregated_rating;`,
    whereClause,
    searchText ? "" : `sort ${sortField};`,
    `limit ${Number.isFinite(limit) ? limit : 20};`,
  ]
    .filter(Boolean)
    .join("\n")
    .trim();

  try {
    const igdbGames = await igdbRequest<IgdbGame[]>("games", query);
    const games: ApiGame[] = igdbGames.map((g) => ({
      id: g.id,
      name: g.name,
      background_image:
        normalizeIgdbImageUrl(g.screenshots?.[0]?.url?.replace("t_thumb", "t_screenshot_big") ?? null) ??
        normalizeIgdbImageUrl(g.cover?.url?.replace("t_thumb", "t_cover_big") ?? null) ??
        "https://placehold.co/600x400?text=No+Image",
      platform: (g.platforms ?? [])
        .map((p) => p.abbreviation)
        .filter((x): x is string => Boolean(x))
        .join(", "),
      metacritic:
        (g.aggregated_rating ?? g.rating ?? null) === null
          ? null
          : Math.round(Number(g.aggregated_rating ?? g.rating)),
      rating_top: (() => {
        const score = g.aggregated_rating ?? g.rating ?? null;
        if (score === null) return 0;
        if (score >= 85) return 5;
        if (score >= 70) return 4;
        if (score >= 50) return 3;
        return 1;
      })(),
    }));

    res.json(games);
  } catch (e: any) {
    res.status(500).json({ message: e?.message ?? "Server error" });
  }
}
