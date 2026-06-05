export interface Game {
  id: number;
  name: string;
  background_image: string;
  platform: string;
  metacritic: number | null;
  rating_top: number;
}
