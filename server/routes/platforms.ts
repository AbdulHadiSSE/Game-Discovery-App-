import type { Request, Response } from "express";

const PLATFORMS = [
  { id: 6,   name: "PC",               slug: "pc" },
  { id: 167, name: "PlayStation 5",    slug: "ps5" },
  { id: 48,  name: "PlayStation 4",    slug: "ps4" },
  { id: 169, name: "Xbox Series X|S",  slug: "xbox-series-x" },
  { id: 12,  name: "Xbox 360",         slug: "xbox360" },
  { id: 49,  name: "Xbox One",         slug: "xboxone" },
  { id: 130, name: "Nintendo Switch",  slug: "switch" },
  { id: 3,   name: "iOS",              slug: "ios" },
  { id: 34,  name: "Android",          slug: "android" },
];

export function getPlatforms(_req: Request, res: Response) {
  res.json(PLATFORMS);
}
