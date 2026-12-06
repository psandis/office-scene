import { useState } from 'react'
import useStore from './store'
import TimePanel from './TimePanel'
import { resetCamera } from './systems/CameraRig'
import ui from './data/ui.json'
import './Dock.css'

function DockButton({ icon, label, active, onClick }) {
  return (
    <button className={`dock-btn ${active ? 'active' : ''}`} onClick={onClick} aria-pressed={active}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={icon} fillRule="evenodd" />
      </svg>
      <span>{label}</span>
    </button>
  )
}

// The few things a visitor can always do, at the bottom of the screen.
export default function Dock() {
  const introComplete = useStore((s) => s.introComplete)
  const muted = useStore((s) => s.muted)
  const toggleMuted = useStore((s) => s.toggleMuted)
  const view = useStore((s) => s.view)
  const setView = useStore((s) => s.setView)
  const clearFocusedObject = useStore((s) => s.clearFocusedObject)
  const [timeOpen, setTimeOpen] = useState(false)

  if (!introComplete) return null

  const back = () => {
    clearFocusedObject()
    resetCamera(window.innerWidth / window.innerHeight)
  }

  return (
    <>
      {timeOpen && view === 'room' && <TimePanel />}
      <nav className="dock">
        {view === 'room' && <DockButton icon={ui.icons.time} label={ui.words.time} active={timeOpen} onClick={() => setTimeOpen(!timeOpen)} />}
        <DockButton icon={muted ? ui.icons.soundOff : ui.icons.soundOn} label={muted ? ui.words.soundOff : ui.words.soundOn} active={!muted} onClick={toggleMuted} />
        {view === 'room' && <DockButton icon={ui.icons.reset} label={ui.words.reset} onClick={back} />}
        <DockButton
          icon={view === 'room' ? ui.icons.building : ui.icons.room}
          label={view === 'room' ? ui.words.building : ui.words.room}
          onClick={() => {
            setTimeOpen(false)
            const next = view === 'room' ? 'building' : 'room'
            setView(next)
            // The room is built again on the way back; give it a moment, then show the everyday view.
            if (next === 'room') setTimeout(() => resetCamera(window.innerWidth / window.innerHeight), 150)
          }}
        />
      </nav>
    </>
  )
}
