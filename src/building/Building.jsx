import building from "./config/building.json";
import floorPlans from "./config/floors.json";
import { Elevator, ElevatorSlice } from "./scene/Elevator";
import { Floor, Roof } from "./scene/Floor";
import Site from "./scene/Site";
import { StairSlice, StairTower } from "./scene/Stairs";

export default function Building({ inspectedFloor, elevatorFloor, onElevatorArrive }) {
  const { floorHeight } = building.dimensions;

  return (
    <group position={[0, 0.16, 0]}>
      <Site />
      {inspectedFloor === null ? (
        <>
          {floorPlans.map((floor, index) => <Floor key={floor.number} index={index} />)}
          <StairTower side={-1} />
          <StairTower side={1} />
          <Elevator floor={elevatorFloor} onArrive={onElevatorArrive} />
          <Roof />
        </>
      ) : (
        <group position={[0, -inspectedFloor * floorHeight, 0]}>
          <Floor index={inspectedFloor} />
          <group position={[0, inspectedFloor * floorHeight, 0]}>
            <StairSlice />
            <ElevatorSlice />
          </group>
        </group>
      )}
    </group>
  );
}
