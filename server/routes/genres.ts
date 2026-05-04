import type { Request, Response } from "express";
import { igdbRequest } from "../igdb.js";

type IgdbGenre = { id: number; name: string };

export async function getGenres(_req: Request, res: Response) {
  const query = "fields id, name; sort name asc; limit 50;";

  try {
    const genres = await igdbRequest<IgdbGenre[]>("genres", query);
    res.json(genres);
  } catch (e: any) {
    res.status(500).json({ message: e?.message ?? "Server error" });
  }
}
