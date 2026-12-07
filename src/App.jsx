import { useState, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { Leva } from 'leva'
import BuildingScene from './building/BuildingScene'
import Hud from './hud/Hud'
import IntroOverlay from './IntroOverlay'
import AudioManager from './AudioManager'
import useStore from './store'
import ui from './data/ui.json'
import quality from './data/quality.json'

// The tuning panel is for whoever builds the scene: it shows only with ?debug in the address.
const debug = new URLSearchParams(window.location.search).has(ui.debugParameter)

export default function App() {
  const introComplete = useStore((s) => s.introComplete)
  const level = useStore((s) => s.quality)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return (
    <>
      <Leva hidden={!debug || !introComplete || isMobile} collapsed />
      <Canvas flat shadows="percentage" dpr={quality.levels[level].dpr}>
        <BuildingScene />
      </Canvas>
      <IntroOverlay />
      <AudioManager />
      {introComplete && <Hud />}
    </>
  )
}
