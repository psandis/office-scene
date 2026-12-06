import { Environment, Lightformer } from '@react-three/drei'
import GroundShadow from './GroundShadow'
import light from '../data/light.json'

const { sun } = light

// A studio built from a few soft light panels, which needs no picture fetched from anywhere, a low
// sun shining in through the window to cast the shadows, and a soft shadow under the whole room.
// The backdrop itself is a gradient in styles.css.
export default function Atmosphere() {
  return (
    <>
      <ambientLight intensity={Math.PI / 2} />
      <directionalLight
        position={sun.position}
        color={sun.color}
        intensity={sun.intensity}
        castShadow
        shadow-mapSize-width={sun.mapSize}
        shadow-mapSize-height={sun.mapSize}
        shadow-camera-left={-sun.reach}
        shadow-camera-right={sun.reach}
        shadow-camera-top={sun.reach}
        shadow-camera-bottom={-sun.reach}
        shadow-camera-near={sun.near}
        shadow-camera-far={sun.far}
        shadow-bias={sun.bias}
        shadow-normalBias={sun.normalBias}
        shadow-radius={sun.radius}
      />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.4} color="#fff4e6" position={[0, 6, -2]} scale={[14, 6, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.6} color="#ffe2c2" position={[-8, 3, 2]} scale={[8, 5, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.4} color="#cfe0ff" position={[8, 3, 2]} scale={[8, 5, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="rect" intensity={1.1} color="#ffffff" position={[0, 3, 9]} scale={[12, 4, 1]} rotation-y={Math.PI} />
        <Lightformer form="rect" intensity={0.8} color="#e8ecf8" position={[0, 2, -9]} scale={[12, 4, 1]} />
      </Environment>
      <GroundShadow />
    </>
  )
}
