import useGenres from "@/hooks/useGenres";
import { Box, HStack, Heading, Image, Spinner, Text, VStack } from "@chakra-ui/react";

const GenreList = () => {
  const { data, error, isLoading } = useGenres();

  return (
    <VStack align="stretch" gap={3}>
      <Heading fontSize="lg">Genres</Heading>

      {isLoading ? (
        <HStack>
          <Spinner />
          <Text>Loading genres...</Text>
        </HStack>
      ) : error ? (
        <Text color="red.400" fontSize="sm">
          {error}
        </Text>
      ) : (
        <VStack as="ul" align="stretch" gap={1} listStyleType="none" m={0} p={0}>
          {data.map((genre) => (
            <Box as="li" key={genre.id}>
              <HStack
                w="100%"
                gap={3}
                px={2}
                py={2}
                borderRadius="md"
                _hover={{ bg: "whiteAlpha.100" }}
              >
                <Image
                  src={genre.image_background}
                  boxSize="32px"
                  borderRadius={8}
                  objectFit="cover"
                  flexShrink={0}
                />
                <Text fontSize="md" lineClamp={2}>
                  {genre.name}
                </Text>
              </HStack>
            </Box>
          ))}
        </VStack>
      )}
    </VStack>
  );
};

export default GenreList;
