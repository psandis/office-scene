import { useSyncExternalStore } from 'react'
import useStore from './store'
import { timeStore } from './world/timeStore'
import { formatClock, phaseOf, lightingAt } from './world/timeOfDay'
import './Clock.css'

// The time of day, in the middle of the top edge.
export default function Clock() {
  const introComplete = useStore((s) => s.introComplete)
  useSyncExternalStore(timeStore.subscribe, timeStore.version)
  if (!introComplete) return null

  const hour = timeStore.hour
  const night = lightingAt(hour).dark > 0.5

  return (
    <div className="clock" aria-label="Time of day">
      <span className="clock-icon">{night ? '☾' : '☀'}</span>
      <span className="clock-time">{formatClock(hour)}</span>
      <span className="clock-phase">{phaseOf(hour)}</span>
    </div>
  )
}
