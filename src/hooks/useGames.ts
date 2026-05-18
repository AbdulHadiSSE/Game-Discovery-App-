import type { Game } from "@/entities/Game";
import type { Genre } from "@/entities/Genre";
import useData from "./useData";

const useGames = (selectedGenre: Genre | null) =>
  useData<Game>(
    "/games?limit=50",
    { params: { genreId: selectedGenre?.id } },
    [selectedGenre?.id]
  );

export default useGames;
