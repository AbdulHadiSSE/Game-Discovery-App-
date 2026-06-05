import type { Game } from "@/entities/Game";
import getCroppedImageUrl from "@/services/image-url";
import { Card, HStack, Heading, Image } from "@chakra-ui/react";
import CriticScore from "./CriticScore";
import PlatformIconList from "./PlatformIconList";
import Emoji from "./Emoji";

interface Props {
  game: Game;
}

const GameCard = ({ game }: Props) => {
  return (
    <Card.Root height="100%">
      <Image
        src={getCroppedImageUrl(game.background_image)}
        w="100%"
        height="200px"
        objectFit="cover"
      />
      <Card.Body>
        <HStack justifyContent="space-between" marginBottom={3}>
          <PlatformIconList platform={game.platform} />
          <CriticScore score={game.metacritic} />
        </HStack>
        <Heading fontSize="2xl">
          {game.name}
          <Emoji rating={game.rating_top} />
        </Heading>
      </Card.Body>
    </Card.Root>
  );
};

export default GameCard;
