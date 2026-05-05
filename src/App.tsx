import { Grid, GridItem } from "@chakra-ui/react";
import Navbar from "./components/NavBar";
import GamesGrid from "./components/GamesGrid";
import GenreList from "./components/GenreList";

function App() {
  return (
    <Grid
      templateAreas={{
        base: `"nav" "main"`,
        lg: `"nav nav" "aside main"`,
      }}
      templateColumns={{ base: "1fr", lg: "240px 1fr" }}
      gap={6}
      minH="100vh"
    >
      <GridItem area="nav">
        <Navbar />
      </GridItem>

      <GridItem
        area="aside"
        display={{ base: "none", lg: "block" }}
        px={4}
        overflowY="auto"
        borderRightWidth="1px"
        borderColor="whiteAlpha.200"
      >
        <GenreList />
      </GridItem>

      <GridItem area="main" overflow="hidden">
        <GamesGrid />
      </GridItem>
    </Grid>
  );
}

export default App;
