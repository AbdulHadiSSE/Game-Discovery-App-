import type { Genre } from "@/entities/Genre";
import useGenres from "@/hooks/useGenres";
import { Button, HStack, Image, List, Spinner } from "@chakra-ui/react";

interface Props {
  selectedGenre: Genre | null;
  onSelectGenre: (genre: Genre) => void;
}

const GenreList = ({ selectedGenre, onSelectGenre }: Props) => {
  const { data, isLoading } = useGenres();

  if (isLoading) return <Spinner />;

  return (
    <List.Root listStyleType="none">
      {data.map((genre) => (
        <List.Item key={genre.id} paddingY="5px">
          <HStack width="100%" overflow="hidden">
            <Image
              boxSize="32px"
              borderRadius={8}
              flexShrink={0}
              src={genre.image_background}
            />
            <Button
              onClick={() => onSelectGenre(genre)}
              fontSize="sm"
              variant="plain"
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
              flex={1}
              justifyContent="flex-start"
              fontWeight={selectedGenre?.id === genre.id ? "bold" : "normal"}
              _hover={{ textDecoration: "underline" }}
            >
              {genre.name}
            </Button>
          </HStack>
        </List.Item>
      ))}
    </List.Root>
  );
};

export default GenreList;
