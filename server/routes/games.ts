import type { Request, Response } from "express";
import { igdbRequest, normalizeIgdbImageUrl } from "../igdb.js";

type IgdbPlatform = { abbreviation?: string | null };
type IgdbCover = { url?: string | null };

type IgdbGame = {
  id: number;
  name: string;
  cover?: IgdbCover | null;
  platforms?: IgdbPlatform[] | null;
};

type ApiGame = {
  id: number;
  title: string;
  thumbnail: string | null;
  platform: string;
};

export async function getGames(req: Request, res: Response) {
  const limitRaw = req.query.limit;
  const limit =
    typeof limitRaw === "string" ? Math.min(50, Math.max(1, Number(limitRaw))) : 20;

  const query = `
fields id, name, cover.url, platforms.abbreviation;
where rating_count >= 100;
sort rating desc;
limit ${Number.isFinite(limit) ? limit : 20};
`.trim();

  try {
    console.log("[DEBUG] IGDB query:", query);
    const igdbGames = await igdbRequest<IgdbGame[]>("games", query);
    console.log("[DEBUG] Raw IGDB response:", JSON.stringify(igdbGames, null, 2));
    const games: ApiGame[] = igdbGames.map((g) => ({
      id: g.id,
      title: g.name,
      thumbnail: normalizeIgdbImageUrl(g.cover?.url?.replace("t_thumb", "t_cover_big") ?? null),
      platform: (g.platforms ?? [])
        .map((p) => p.abbreviation)
        .filter((x): x is string => Boolean(x))
        .join(", "),
    }));

    res.json(games);
  } catch (e: any) {
    console.error("[DEBUG] Error fetching games:", e?.message, e?.stack);
    res.status(500).json({ message: e?.message ?? "Server error" });
  }
}

