import { HStack, Icon, Text } from "@chakra-ui/react";
import { IconType } from "react-icons";
import { FaGamepad, FaWindows } from "react-icons/fa";
import { BsBrowserChrome } from "react-icons/bs";
import { FaPlaystation, FaXbox } from "react-icons/fa";
import { SiMacos, SiLinux } from "react-icons/si";

const platformIconMap: Record<string, IconType> = {
  "PC (Windows)": FaWindows,
  "Web Browser": BsBrowserChrome,
  PC: FaWindows,
  Windows: FaWindows,
  Browser: BsBrowserChrome,
  Web: BsBrowserChrome,
  PlayStation: FaPlaystation,
  PS4: FaPlaystation,
  PS5: FaPlaystation,
  Xbox: FaXbox,
  "Xbox One": FaXbox,
  "Xbox Series X|S": FaXbox,
  "Nintendo Switch": FaGamepad,
  Switch: FaGamepad,
  macOS: SiMacos,
  Mac: SiMacos,
  Linux: SiLinux,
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
