import type { Request, Response } from "express";
import { igdbRequest, normalizeIgdbImageUrl } from "../igdb.js";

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
};

export async function getGames(req: Request, res: Response) {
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
    console.log("[DEBUG] IGDB query:", query);
    const igdbGames = await igdbRequest<IgdbGame[]>("games", query);
    console.log("[DEBUG] Raw IGDB response:", JSON.stringify(igdbGames, null, 2));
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
    }));

    res.json(games);
  } catch (e: any) {
    console.error("[DEBUG] Error fetching games:", e?.message, e?.stack);
    res.status(500).json({ message: e?.message ?? "Server error" });
  }
}

