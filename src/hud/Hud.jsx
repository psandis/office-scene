import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import useStore from '../store'
import building from '../building/config/building.json'
import floors from '../building/config/floors.json'
import time from '../building/config/time.json'
import ui from '../data/ui.json'
import quality from '../data/quality.json'
import { dayMarks, people, statusOf } from '../building/brain/story'
import { formatClock, phaseOf } from '../building/world/timeOfDay'
import { timeStore } from '../building/world/timeStore'
import './Hud.css'

const ICONS = {
  building: ui.icons.building,
  people: 'M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13Zm8 0c-.3 0-.6 0-1 .1 1.2.9 2 2 2 3.4V19h6v-2.5c0-2.3-4.7-3.5-7-3.5Z',
  chat: 'M4 4h16v12H8l-4 4V4Z',
  soundOn: ui.icons.soundOn,
  soundOff: ui.icons.soundOff,
  settings: 'M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-1.7-1L15 3.4h-4l-.4 2.6a7.5 7.5 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1c.5.4 1.1.7 1.7 1l.4 2.6h4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.4 1 2-3.4-2-1.6ZM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z',
  eye: 'M12 5C7 5 3 9 1 12c2 3 6 7 11 7s9-4 11-7c-2-3-6-7-11-7Zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z',
  play: 'M8 5v14l11-7L8 5Z',
  pause: 'M6 5h4v14H6V5Zm8 0h4v14h-4V5Z',
  close: 'M6 6l12 12M18 6 6 18',
}

function Icon({ name, stroke }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={stroke ? 'stroke' : ''}>
      <path d={ICONS[name]} />
    </svg>
  )
}

// One button of the rail: an icon, a name when it is hovered, and a mark when it is the open one.
function RailButton({ name, label, active, onClick, badge }) {
  return (
    <button type="button" className={`rail-btn ${active ? 'on' : ''}`} onClick={onClick} aria-label={label} aria-pressed={active} title={label}>
      <Icon name={name} />
      {badge > 0 && <i className="badge">{badge > 9 ? '9+' : badge}</i>}
    </button>
  )
}

function Rail() {
  const drawer = useStore((s) => s.drawer)
  const setDrawer = useStore((s) => s.setDrawer)
  const muted = useStore((s) => s.muted)
  const toggleMuted = useStore((s) => s.toggleMuted)
  const toggleHud = useStore((s) => s.toggleHud)
  const unread = useStore((s) => s.unread)
  return (
    <nav className="rail" aria-label="Menu">
      <RailButton name="building" label="Building" active={drawer === 'building'} onClick={() => setDrawer('building')} />
      <RailButton name="people" label="People" active={drawer === 'people'} onClick={() => setDrawer('people')} />
      <RailButton name="chat" label="Chat" active={drawer === 'chat'} onClick={() => setDrawer('chat')} badge={drawer === 'chat' ? 0 : unread} />
      <RailButton name="settings" label="Settings" active={drawer === 'settings'} onClick={() => setDrawer('settings')} />
      <span className="rail-gap" />
      <RailButton name={muted ? 'soundOff' : 'soundOn'} label={muted ? 'Sound off' : 'Sound on'} active={!muted} onClick={toggleMuted} />
      <RailButton name="eye" label="Hide the interface (H)" onClick={toggleHud} />
    </nav>
  )
}

function Segmented({ options, value, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button type="button" key={String(option.value)} className={value === option.value ? 'on' : ''} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}

function BuildingTab() {
  const floor = useStore((s) => s.buildingFloor)
  const setFloor = useStore((s) => s.setBuildingFloor)
  const elevatorFloor = useStore((s) => s.elevatorFloor)
  const elevatorStatus = useStore((s) => s.elevatorStatus)
  const callElevator = useStore((s) => s.callElevator)
  const count = building.dimensions.floorCount
  const options = [{ value: null, label: 'All' }, ...floors.map((f, i) => ({ value: i, label: `Floor ${f.number}` }))]
  return (
    <div className="tab">
      <h2>Building</h2>
      <Segmented label="Choose a floor to look at" options={options} value={floor} onChange={setFloor} />
      <p className="note">
        {floor === null
          ? 'Three floors around a central lift, with escape stairs at both ends.'
          : [...floors[floor].north, ...floors[floor].south].map((room) => room.name).join(' · ')}
      </p>
      <h3>Lift</h3>
      <p className="status"><i className="dot" />{elevatorStatus}</p>
      <Segmented
        label="Send the lift to a floor"
        options={Array.from({ length: count }, (_, i) => ({ value: i, label: String(i + 1) }))}
        value={elevatorFloor}
        onChange={callElevator}
      />
    </div>
  )
}

function PeopleTab() {
  const followId = useStore((s) => s.followId)
  const follow = useStore((s) => s.follow)
  const elapsed = useStore((s) => s.elapsed)
  return (
    <div className="tab">
      <h2>People</h2>
      <p className="note">Pick someone and the camera follows them.</p>
      <button type="button" className={`person free ${followId === null ? 'on' : ''}`} onClick={() => follow(null)}>
        <span className="avatar free-avatar">&#9906;</span>
        <span className="who"><b>Free camera</b><small>Look around yourself</small></span>
      </button>
      <ul className="people">
        {people.map((person) => {
          const status = statusOf(person, elapsed)
          return (
            <li key={person.id}>
              <button type="button" className={`person ${followId === person.id ? 'on' : ''} ${status.away ? 'away' : ''}`} onClick={() => follow(followId === person.id ? null : person.id)}>
                <span className="avatar" style={{ background: person.accent }}>{person.name[0]}</span>
                <span className="who"><b>{person.name}</b><small>{status.text}</small></span>
                <span className="follow">{followId === person.id ? 'Following' : 'Follow'}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ChatTab() {
  const chat = useStore((s) => s.chat)
  const bubbles = useStore((s) => s.bubbles)
  const setBubbles = useStore((s) => s.setBubbles)
  const list = useRef(null)
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [chat])
  return (
    <div className="tab chat">
      <h2>Chat</h2>
      <label className="switch">
        <input type="checkbox" checked={bubbles} onChange={(e) => setBubbles(e.target.checked)} />
        <span>Speech bubbles over people</span>
      </label>
      <ol className="log" ref={list}>
        {chat.length === 0 && <li className="empty">Nothing has happened yet.</li>}
        {chat.map((entry, i) => (
          <li key={`${entry.key}-${i}`} className={entry.kind === 'say' ? 'say' : 'note'}>
            <time>{entry.time}</time>
            {entry.kind === 'say' ? <span><b>{entry.name}</b> {entry.phone ? '(phone) ' : ''}{entry.text}</span> : <span>{entry.text}</span>}
          </li>
        ))}
      </ol>
    </div>
  )
}

function SettingsTab() {
  const level = useStore((s) => s.quality)
  const setQuality = useStore((s) => s.setQuality)
  const options = Object.entries(quality.levels).map(([value, entry]) => ({ value, label: entry.label }))
  return (
    <div className="tab">
      <h2>Settings</h2>
      <h3>Picture quality</h3>
      <Segmented label="Picture quality" options={options} value={level} onChange={setQuality} />
      <p className="note">{quality.levels[level].note}</p>
      <p className="note">The choice is kept in this browser.</p>
    </div>
  )
}

function Drawer() {
  const drawer = useStore((s) => s.drawer)
  const setDrawer = useStore((s) => s.setDrawer)
  if (!drawer) return null
  return (
    <aside className="drawer" aria-label={drawer}>
      <button type="button" className="drawer-close" onClick={() => setDrawer(drawer)} aria-label="Close"><Icon name="close" stroke /></button>
      {drawer === 'building' && <BuildingTab />}
      {drawer === 'people' && <PeopleTab />}
      {drawer === 'chat' && <ChatTab />}
      {drawer === 'settings' && <SettingsTab />}
    </aside>
  )
}

// The clock of the world at the top: the hour, the part of the day, pause, speed and a jump to any part of the day.
// A button is lit while the clock is at the time it jumps to, give or take a quarter of an hour.
const near = (hour, target) => Math.abs(((hour - target + 36) % 24) - 12) < 0.25

function ClockBar() {
  useSyncExternalStore(timeStore.subscribe, timeStore.version)
  const jumps = [['Arrive', dayMarks.arrive], ['Day', 12], ['Leave', dayMarks.leave], ['Evening', 19.5], ['Night', 23.5]]
  const phase = phaseOf(timeStore.hour)
  return (
    <div className="clockbar">
      <div className="clock-time"><b>{formatClock(timeStore.hour)}</b><span>{phase}</span></div>
      <div className="clock-controls">
        <button type="button" className="icon-btn" onClick={() => timeStore.togglePause()} aria-label={timeStore.paused ? 'Play' : 'Pause'}>
          <Icon name={timeStore.paused ? 'play' : 'pause'} />
        </button>
        {time.speeds.map((speed) => (
          <button type="button" key={speed} className={`chip ${timeStore.speed === speed ? 'on' : ''}`} onClick={() => timeStore.setSpeed(speed)}>{speed}x</button>
        ))}
      </div>
      <input
        className="clock-slider"
        type="range"
        min="0"
        max="23.99"
        step="0.0167"
        value={timeStore.hour}
        onChange={(event) => timeStore.set(Number(event.target.value))}
        aria-label="Time of day"
      />
      <div className="clock-jumps">
        {jumps.map(([name, hour]) => <button type="button" key={name} className={`chip ${near(timeStore.hour, hour) ? 'on' : ''}`} onClick={() => timeStore.set(hour)}>{name}</button>)}
      </div>
    </div>
  )
}

// Floors at the edge of the screen: one tap to look at a floor, wherever the drawer is.
function FloorPill() {
  const floor = useStore((s) => s.buildingFloor)
  const setFloor = useStore((s) => s.setBuildingFloor)
  const items = [...floors.map((f, i) => ({ value: i, label: String(f.number) })).reverse(), { value: null, label: 'All' }]
  return (
    <div className="floors" role="group" aria-label="Floor">
      {items.map((item) => (
        <button type="button" key={String(item.value)} className={floor === item.value ? 'on' : ''} onClick={() => setFloor(item.value)}>{item.label}</button>
      ))}
    </div>
  )
}

// The newest thing that happened, shown for a few seconds at the bottom.
function Ticker() {
  const last = useStore((s) => s.chat.at(-1))
  const drawer = useStore((s) => s.drawer)
  const [shown, setShown] = useState(null)
  useEffect(() => {
    if (!last) return undefined
    setShown(last)
    const timer = setTimeout(() => setShown(null), 6000)
    return () => clearTimeout(timer)
  }, [last])
  if (!shown || drawer) return null
  return (
    <div className="ticker" key={`${shown.key}-${shown.time}`}>
      <time>{shown.time}</time>
      {shown.kind === 'say' ? <span><b>{shown.name}</b> {shown.text}</span> : <span>{shown.text}</span>}
    </div>
  )
}

function Hint() {
  const drawer = useStore((s) => s.drawer)
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 7000)
    return () => clearTimeout(timer)
  }, [])
  return visible && !drawer ? <div className="hint">Drag to rotate · scroll to zoom · H hides the interface</div> : null
}

export default function Hud() {
  const hud = useStore((s) => s.hud)
  const toggleHud = useStore((s) => s.toggleHud)

  useEffect(() => {
    const onKey = (event) => {
      if (event.key.toLowerCase() === 'h' && !['INPUT', 'TEXTAREA'].includes(event.target.tagName)) toggleHud()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleHud])

  if (!hud) {
    return (
      <button type="button" className="show-hud" onClick={toggleHud} aria-label="Show the interface (H)" title="Show the interface (H)">
        <Icon name="eye" />
      </button>
    )
  }
  return (
    <>
      <ClockBar />
      <Rail />
      <Drawer />
      <FloorPill />
      <Ticker />
      <Hint />
    </>
  )
}
