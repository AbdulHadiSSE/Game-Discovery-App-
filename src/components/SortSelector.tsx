import { Button, Menu } from "@chakra-ui/react";
import { BsChevronDown } from "react-icons/bs";

const SortSelector = () => {
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button variant="outline">
          Order by: Relevance <BsChevronDown />
        </Button>
      </Menu.Trigger>

      <Menu.Content>
        <Menu.Item value="relevance">Relevance</Menu.Item>
        <Menu.Item value="date_added">Date added</Menu.Item>
        <Menu.Item value="name">Name</Menu.Item>
        <Menu.Item value="release_date">Release date</Menu.Item>
        <Menu.Item value="popularity">Popularity</Menu.Item>
        <Menu.Item value="average_rating">Average rating</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
};

export default SortSelector;
