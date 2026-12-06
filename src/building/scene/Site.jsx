import building from "../config/building.json";
import { Box } from "./Primitives";
import { PeopleOutside } from "./People";
import Surroundings from "./Surroundings";
import { Story } from "./Story";
import Vehicles from "./Vehicles";
import { Walkers } from "./Walker";

export default function Site() {
  const { site } = building;
  return (
    <group>
      <Surroundings />
      <Box size={[30, 0.09, 7.4]} position={[0, -0.2, site.entrancePathZ - 0.2]} color="#bfc4c1" />
      <PeopleOutside />
      <Walkers />
      <Vehicles />
      <Story />
    </group>
  );
}
