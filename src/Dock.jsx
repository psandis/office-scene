import useStore from './store'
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
  const clearFocusedObject = useStore((s) => s.clearFocusedObject)

  if (!introComplete) return null

  const back = () => {
    clearFocusedObject()
    resetCamera(window.innerWidth / window.innerHeight)
  }

  return (
    <nav className="dock">
      <DockButton icon={muted ? ui.icons.soundOff : ui.icons.soundOn} label={muted ? ui.words.soundOff : ui.words.soundOn} active={!muted} onClick={toggleMuted} />
      <DockButton icon={ui.icons.reset} label={ui.words.reset} onClick={back} />
    </nav>
  )
}
