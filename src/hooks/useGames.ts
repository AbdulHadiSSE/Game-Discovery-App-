import type { Game } from "@/entities/Game";
import type { Genre } from "@/entities/Genre";
import useData from "./useData";
import { Platform } from "@/entities/Platform";

const useGames = (
  selectedGenre: Genre | null,
  selectedPlatform: Platform | null,
) =>
  useData<Game>(
    "/games?limit=50",
    { params: { genreId: selectedGenre?.id, platforms: selectedPlatform?.id } },
    [selectedGenre?.id, selectedPlatform?.id],
  );

export default useGames;
