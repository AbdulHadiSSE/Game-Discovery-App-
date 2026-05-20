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
        ordering: gameQuery.sortOrder,
        search: gameQuery.searchText,
      },
    },
    [gameQuery],
  );

export default useGames;
