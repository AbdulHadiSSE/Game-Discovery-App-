import { HStack, Icon, Text } from "@chakra-ui/react";
import { IconType } from "react-icons";
import { FaWindows } from "react-icons/fa";
import { BsBrowserChrome } from "react-icons/bs";

const platformIconMap: Record<string, IconType> = {
  "PC (Windows)": FaWindows,
  "Web Browser": BsBrowserChrome,
};

interface Props {
  platform: string;
}

const PlatformIconList = ({ platform }: Props) => {
  const names = platform.split(",").map((p) => p.trim());

  return (
    <HStack marginY={1}>
      {names.map((name) => {
        const IconComponent = platformIconMap[name];
        return IconComponent ? (
          <Icon key={name} color="gray.500">
            <IconComponent />
          </Icon>
        ) : (
          <Text key={name} fontSize="xs" color="gray.500">
            {name}
          </Text>
        );
      })}
    </HStack>
  );
};

export default PlatformIconList;
