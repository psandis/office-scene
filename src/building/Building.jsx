import building from "./config/building.json";
import floorPlans from "./config/floors.json";
import { Elevator } from "./scene/Elevator";
import { Dim } from "./scene/Dim";
import { Floor, Roof } from "./scene/Floor";
import Site from "./scene/Site";
import { StairTower } from "./scene/Stairs";

// How much of the other floors stays visible when one floor is looked at.
const GHOST = 0.14;
const GHOST_CORE = 0.4;

export default function Building({ inspectedFloor, elevatorFloor, onElevatorArrive }) {
  // The building is lowered so that its ground floor is level with the path to the door.
  const drop = building.site.floorDrop;

  return (
    <group position={[0, 0.16, 0]}>
      <Site />
      <group position={[0, -drop, 0]}>
      {floorPlans.map((floor, index) => (
        <Dim key={floor.number} level={inspectedFloor === null || inspectedFloor === index ? 1 : GHOST}>
          <Floor index={index} />
        </Dim>
      ))}
      <Dim level={inspectedFloor === null ? 1 : GHOST_CORE}>
        <StairTower />
        <Elevator floor={elevatorFloor} onArrive={onElevatorArrive} />
      </Dim>
      <Dim level={inspectedFloor === null ? 1 : GHOST}>
        <Roof />
      </Dim>
      </group>
    </group>
  );
}
