import building from "./config/building.json";
import floorPlans from "./config/floors.json";
import { Elevator, ElevatorSlice } from "./scene/Elevator";
import { Floor, Roof } from "./scene/Floor";
import Site from "./scene/Site";
import { StairSlice, StairTower } from "./scene/Stairs";

export default function Building({ inspectedFloor, elevatorFloor, onElevatorArrive }) {
  const { floorHeight } = building.dimensions;
  // The building is lowered so that its ground floor is level with the path to the door.
  const drop = building.site.floorDrop;

  return (
    <group position={[0, 0.16, 0]}>
      <Site />
      <group position={[0, -drop, 0]}>
      {inspectedFloor === null ? (
        <>
          {floorPlans.map((floor, index) => <Floor key={floor.number} index={index} />)}
          <StairTower />
          <Elevator floor={elevatorFloor} onArrive={onElevatorArrive} />
          <Roof />
        </>
      ) : (
        <group position={[0, -inspectedFloor * floorHeight, 0]}>
          <Floor index={inspectedFloor} />
          <group position={[0, inspectedFloor * floorHeight, 0]}>
            <StairSlice floor={inspectedFloor} />
            <ElevatorSlice />
          </group>
        </group>
      )}
      </group>
    </group>
  );
}
