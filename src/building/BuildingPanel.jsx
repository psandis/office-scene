import useStore from '../store'
import building from './config/building.json'
import floors from './config/floors.json'
import './Building.css'

// The controls over the building: which floor to look at, and the lift's buttons.
export default function BuildingPanel() {
  const floor = useStore((s) => s.buildingFloor)
  const setFloor = useStore((s) => s.setBuildingFloor)
  const elevatorFloor = useStore((s) => s.elevatorFloor)
  const elevatorStatus = useStore((s) => s.elevatorStatus)
  const callElevator = useStore((s) => s.callElevator)
  const count = building.dimensions.floorCount

  return (
    <>
      <aside className="bld-panel">
        <div className="bld-heading">
          <span>View</span>
          <strong>{floor === null ? 'Whole building' : `Floor ${floor + 1}`}</strong>
        </div>
        <div className="bld-tabs" role="group" aria-label="Choose a floor to look at">
          <button type="button" className={floor === null ? 'active' : ''} onClick={() => setFloor(null)}>All</button>
          {floors.map((f, index) => (
            <button type="button" className={floor === index ? 'active' : ''} key={f.number} onClick={() => setFloor(index)}>
              F{f.number}
            </button>
          ))}
        </div>
        <div className="bld-card">
          <span>{floor === null ? 'The building' : floors[floor].name}</span>
          <p>
            {floor === null
              ? 'A long central corridor, rooms on both sides, a lift in the middle and escape stairs at both ends.'
              : [...floors[floor].north, ...floors[floor].south].map((room) => room.name).join(' · ')}
          </p>
        </div>
      </aside>

      <aside className="bld-lift">
        <div>
          <span className="bld-light" aria-hidden="true" />
          <span>{elevatorStatus}</span>
        </div>
        <div className="bld-buttons" role="group" aria-label="Send the lift to a floor">
          {Array.from({ length: count }, (_, i) => count - 1 - i).map((n) => (
            <button type="button" className={elevatorFloor === n ? 'selected' : ''} key={n} onClick={() => callElevator(n)} aria-label={`Send the lift to floor ${n + 1}`}>
              {n + 1}
            </button>
          ))}
        </div>
      </aside>

      <div className="bld-hint">Drag to rotate · scroll to zoom · choose a floor to look inside</div>
    </>
  )
}
