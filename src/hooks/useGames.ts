import type { Game } from "@/entities/Game";
import useData from "./useData";
import { GameQuery } from "@/App";

const useGames = (gameQuery: GameQuery) =>
  useData<Game>(
    "/games?limit=50",
    {
      params: {
        genreId: gameQuery.genre?.id,
        platforms: gameQuery.platform?.id,
      },
    },
    [gameQuery],
  );

export default useGames;
