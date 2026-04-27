import { HStack, Icon } from "@chakra-ui/react";
import { IconType } from "react-icons";
import {
  FaWindows,
  FaPlaystation,
  FaXbox,
  FaLinux,
  FaApple,
  FaAndroid,
  FaGamepad,
} from "react-icons/fa";
import { MdPhoneIphone } from "react-icons/md";
import { BsGlobe } from "react-icons/bs";

interface Props {
  platform: string;
}

const PlatformIconList = ({ platform }: Props) => {
  const iconMap: { [key: string]: IconType } = {
    PC: FaWindows,
    PS4: FaPlaystation,
    PS5: FaPlaystation,
    "Xbox One": FaXbox,
    "Series X": FaXbox,
    Switch: FaGamepad,
    Mac: FaApple,
    Linux: FaLinux,
    Android: FaAndroid,
    iOS: MdPhoneIphone,
    Web: BsGlobe,
  };

  const names = platform.split(",").map((p) => p.trim());

  return (
    <HStack marginY={1}>
      {names.map((name) =>
        iconMap[name] ? (
          <Icon key={name} as={iconMap[name]} color="gray.500" />
        ) : null,
      )}
    </HStack>
  );
};

export default PlatformIconList;
