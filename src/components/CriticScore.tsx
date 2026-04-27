import { Badge } from "@chakra-ui/react";

interface Props {
  score: number | null | undefined;
}

const CriticScore = ({ score }: Props) => {
  if (score == null) return null;

  const value = Math.round(score);
  const colorPalette = value >= 75 ? "green" : value >= 60 ? "yellow" : "red";

  return (
    <Badge colorPalette={colorPalette} variant="subtle" px={2} borderRadius={6}>
      {value}
    </Badge>
  );
};

export default CriticScore;

