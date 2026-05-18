import type { Request, Response } from "express";
import { igdbRequest, normalizeIgdbImageUrl } from "../igdb.js";

type IgdbGenre = { id: number; name: string };
type IgdbCover = { url?: string | null };
type IgdbGame = { id: number; cover?: IgdbCover | null };

type ApiGenre = { id: number; name: string; image_background: string };

const GENRE_IMAGE_CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24h
let genreImageCache:
  | { expiresAt: number; imagesByGenreId: Map<number, string> }
  | undefined;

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

async function getGenreImageBackground(genreId: number): Promise<string | null> {
  const now = Date.now();
  if (genreImageCache && genreImageCache.expiresAt > now) {
    const cached = genreImageCache.imagesByGenreId.get(genreId);
    if (cached) return cached;
  }

  const query = `
fields cover.url;
where genres = ${genreId} & rating_count >= 50 & cover != null;
sort rating desc;
limit 1;
`.trim();

  const games = await igdbRequest<IgdbGame[]>("games", query);
  const url = games[0]?.cover?.url ?? null;
  const normalized =
    normalizeIgdbImageUrl(url?.replace("t_thumb", "t_cover_big") ?? null) ?? null;

  if (!genreImageCache || genreImageCache.expiresAt <= now) {
    genreImageCache = {
      expiresAt: now + GENRE_IMAGE_CACHE_TTL_MS,
      imagesByGenreId: new Map<number, string>(),
    };
  }
  if (normalized) genreImageCache.imagesByGenreId.set(genreId, normalized);

  return normalized;
}

// Popular IGDB genre IDs ordered by relevance (matches RAWG-style genre list)
const POPULAR_GENRE_IDS = [30, 29, 12, 15, 5, 13, 9, 8, 10, 14, 4, 31, 7, 11];

export async function getGenres(_req: Request, res: Response) {
  const query = `fields id, name; where id = (${POPULAR_GENRE_IDS.join(",")}); limit 20;`;

  try {
    const genres = await igdbRequest<IgdbGenre[]>("genres", query);

    const genreMap = new Map(genres.map((g) => [g.id, g]));
    const sortedGenres = POPULAR_GENRE_IDS.map((id) => genreMap.get(id)).filter(
      (g): g is IgdbGenre => Boolean(g)
    );

    const apiGenres: ApiGenre[] = await mapWithConcurrency(
      sortedGenres,
      6,
      async (g): Promise<ApiGenre> => {
        const image =
          (await getGenreImageBackground(g.id)) ??
          `https://placehold.co/600x400?text=${encodeURIComponent(g.name)}`;
        return { id: g.id, name: g.name, image_background: image };
      }
    );

    res.json(apiGenres);
  } catch (e: any) {
    res.status(500).json({ message: e?.message ?? "Server error" });
  }
}
