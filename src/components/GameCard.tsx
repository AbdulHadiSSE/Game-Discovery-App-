import type { Game } from "@/entities/Game";
import { Card, Heading, Image } from "@chakra-ui/react";
import PlatformIconList from "./PlatformIconList";

interface Props {
  game: Game;
}

const GameCard = ({ game }: Props) => {
  return (
    <Card.Root borderRadius={10} overflow="hidden">
      <Image src={game.thumbnail} />
      <Card.Body>
        <Heading fontSize="2xl">{game.title}</Heading>
        <PlatformIconList platform={game.platform} />
      </Card.Body>
    </Card.Root>
  );
};

export default GameCard;
