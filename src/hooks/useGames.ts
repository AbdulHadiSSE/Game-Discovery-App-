import apiClient from "@/services/api-client";
import type { Game } from "@/entities/Game";
import { CanceledError } from "axios";
import { useEffect, useState } from "react";

const useGames = () => {
  const [games, setGames] = useState<Game[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    apiClient
      .get<Game[]>("/games", { signal: controller.signal })
      .then((res) => setGames(res.data))
      .catch((err) => {
        if (err instanceof CanceledError) return;
        setError(err.message);
      });

    return () => controller.abort();
  }, []);

  return { games, error };
};

export default useGames;
