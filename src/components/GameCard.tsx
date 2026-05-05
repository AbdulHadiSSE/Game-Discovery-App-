import type { Game } from "@/entities/Game";
import { Card, HStack, Heading, Image } from "@chakra-ui/react";
import CriticScore from "./CriticScore";
import PlatformIconList from "./PlatformIconList";

interface Props {
  game: Game;
}

const GameCard = ({ game }: Props) => {
  return (
    <Card.Root height="100%">
      <Image
        src={game.background_image}
        w="100%"
        maxH="200px"
        objectFit="contain"
        bg="blackAlpha.300"
      />
      <Card.Body>
        <HStack justifyContent="space-between" alignItems="flex-start">
          <Heading fontSize="2xl" lineClamp={2}>
            {game.name}
          </Heading>
          <CriticScore score={game.metacritic} />
        </HStack>
        <PlatformIconList platform={game.platform} />
      </Card.Body>
    </Card.Root>
  );
};

export default GameCard;
