import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'
import useStore from './store'
import intro from './data/intro.json'
import './IntroOverlay.css'

const { words, captions, patienceSeconds } = intro

// While the room is built, the title waits over a slowly swaying view of it.
function Welcome() {
  const stage = useStore((s) => s.introStage)
  const setIntroStage = useStore((s) => s.setIntroStage)
  const { progress, active } = useProgress()
  const [waited, setWaited] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), patienceSeconds * 1000)
    return () => clearTimeout(timer)
  }, [])

  // The door opens even if something never arrives.
  const ready = waited || (!active && progress === 100)
  useEffect(() => {
    if (ready && stage === 'loading') setIntroStage('welcome')
  }, [ready, stage, setIntroStage])

  return (
    <div className="intro">
      <div className="intro-content">
        <div className="intro-badge">{words.badge}</div>
        <h1 className="intro-title">
          {words.title} <span className="intro-accent">{words.accent}</span>
        </h1>
        <p className="intro-subtitle">{words.subtitle}</p>
        {stage === 'loading' ? (
          <div className="intro-loading" role="progressbar" aria-valuenow={Math.round(progress)}>
            <div className="intro-track">
              <div className="intro-fill" style={{ width: `${Math.max(6, progress)}%` }} />
            </div>
            <p>{words.loading}</p>
          </div>
        ) : (
          <button className="intro-enter" onClick={() => setIntroStage('explore')}>
            &#9655; {words.enter}
          </button>
        )}
      </div>
      <p className="intro-footer">&copy; 2026 Petri Sandholm</p>
    </div>
  )
}

// Titles over the opening flight.
function Flight() {
  const setIntroStage = useStore((s) => s.setIntroStage)

  return (
    <div className="flight">
      <div className="flight-bar flight-bar-top" />
      <div className="flight-bar flight-bar-bottom" />
      {captions.map((caption) => (
        <div
          key={caption.title}
          className="flight-caption"
          style={{ animationDelay: `${caption.at}s`, animationDuration: `${caption.seconds}s` }}
        >
          <h2>{caption.title}</h2>
          <p>{caption.text}</p>
        </div>
      ))}
      <button className="flight-skip" onClick={() => setIntroStage('explore')}>
        {words.skip} &#8250;
      </button>
    </div>
  )
}

export default function IntroOverlay() {
  const stage = useStore((s) => s.introStage)

  if (stage === 'flight') return <Flight />
  if (stage === 'explore') return null
  return <Welcome />
}
