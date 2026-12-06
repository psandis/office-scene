import { useState, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { Leva } from 'leva'
import BuildingScene from './building/BuildingScene'
import BuildingPanel from './building/BuildingPanel'
import StoryPanel from './building/StoryPanel'
import IntroOverlay from './IntroOverlay'
import AudioManager from './AudioManager'
import Dock from './Dock'
import useStore from './store'
import ui from './data/ui.json'

// The tuning panel is for whoever builds the scene: it shows only with ?debug in the address.
const debug = new URLSearchParams(window.location.search).has(ui.debugParameter)

export default function App() {
  const introComplete = useStore((s) => s.introComplete)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return (
    <>
      <Leva hidden={!debug || !introComplete || isMobile} collapsed />
      <Canvas flat shadows="percentage">
        <BuildingScene />
      </Canvas>
      <IntroOverlay />
      <AudioManager />
      <Dock />
      {introComplete && <BuildingPanel />}
      {introComplete && <StoryPanel />}
    </>
  )
}
