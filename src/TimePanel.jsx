import { useSyncExternalStore } from 'react'
import { timeStore } from './world/timeStore'
import { formatClock } from './world/timeOfDay'
import time from './data/time.json'

// Pause the day, speed it up, or jump to any hour.
export default function TimePanel() {
  useSyncExternalStore(timeStore.subscribe, timeStore.version)
  const { words, speeds } = time

  return (
    <div className="time-panel" role="group" aria-label={words.title}>
      <div className="time-row">
        <button className="time-btn" onClick={() => timeStore.togglePause()}>
          {timeStore.paused ? words.play : words.pause}
        </button>
        {speeds.map((speed) => (
          <button key={speed} className={`time-btn ${timeStore.speed === speed ? 'active' : ''}`} onClick={() => timeStore.setSpeed(speed)}>
            {speed}&times;
          </button>
        ))}
        <span className="time-now">{formatClock(timeStore.hour)}</span>
      </div>
      <input
        className="time-slider"
        type="range"
        min="0"
        max="23.99"
        step="0.25"
        value={timeStore.hour}
        onChange={(event) => timeStore.set(Number(event.target.value))}
        aria-label={words.title}
      />
    </div>
  )
}
