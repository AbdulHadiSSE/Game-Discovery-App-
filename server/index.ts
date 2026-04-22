import dotenv from "dotenv";
import express from "express";
import { getGames } from "./routes/games.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: process.env.DOTENV_CONFIG_PATH ?? path.join(__dirname, ".env"),
});

const app = express();

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.get("/api/games", getGames);

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`API listening on http://localhost:${port}`);
});

