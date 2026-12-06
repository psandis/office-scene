import { Environment, Lightformer } from '@react-three/drei'

// A studio built from a few soft light panels: it lights and reflects like an overcast city street,
// and needs no picture fetched from anywhere. The backdrop itself is a gradient in styles.css.
export default function Atmosphere() {
  return (
    <>
      <ambientLight intensity={Math.PI / 2} />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.4} color="#fff4e6" position={[0, 6, -2]} scale={[14, 6, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.6} color="#ffe2c2" position={[-8, 3, 2]} scale={[8, 5, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.4} color="#cfe0ff" position={[8, 3, 2]} scale={[8, 5, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="rect" intensity={1.1} color="#ffffff" position={[0, 3, 9]} scale={[12, 4, 1]} rotation-y={Math.PI} />
        <Lightformer form="rect" intensity={0.8} color="#e8ecf8" position={[0, 2, -9]} scale={[12, 4, 1]} />
      </Environment>
    </>
  )
}
