import { Button, Menu } from "@chakra-ui/react";
import { BsChevronDown } from "react-icons/bs";
import usePlatforms from "../hooks/usePlatforms";
import { Platform } from "@/entities/Platform";

interface Props {
  selectedPlatform: Platform | null;
  onSelectPlatform: (platform: Platform) => void;
}

const PlatformSelector = ({ selectedPlatform, onSelectPlatform }: Props) => {
  const { data, error } = usePlatforms();

  if (error) return null;

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button variant="outline">
          {selectedPlatform?.name ?? "Platforms"} <BsChevronDown />
        </Button>
      </Menu.Trigger>

      <Menu.Content borderWidth="1px" borderColor="border">
        {data.map((platform) => (
          <Menu.Item
            onClick={() => onSelectPlatform(platform)}
            key={platform.id}
            value={String(platform.id)}
          >
            {platform.name}
          </Menu.Item>
        ))}
      </Menu.Content>
    </Menu.Root>
  );
};

export default PlatformSelector;
