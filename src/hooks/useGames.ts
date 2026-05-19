import type { Game } from "@/entities/Game";
import type { Genre } from "@/entities/Genre";
import useData from "./useData";
import { Platform } from "@/entities/Platform";
import { GameQuery } from "@/App";

const useGames = (gameQuery: GameQuery) =>
  useData<Game>(
    "/games?limit=50",
    {
      params: {
        genras: gameQuery.genre?.id,
        platforms: gameQuery.platform?.id,
      },
    },
    [gameQuery],
  );

export default useGames;
