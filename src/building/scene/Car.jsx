import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import cars from '../config/cars.json'
import { doorLayout, getCarModel, recolored } from '../carModels'

function Box({ size, position, color, roughness = 0.55, metalness = 0.05, transparent = false, opacity = 1 }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} transparent={transparent} opacity={opacity} side={transparent ? THREE.DoubleSide : THREE.FrontSide} />
    </mesh>
  )
}

function Wheel({ x, z, radius }) {
  return (
    <group position={[x, radius, z]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, 0.24, 28]} />
        <meshStandardMaterial color="#151719" roughness={0.88} />
      </mesh>
      {[-0.125, 0.125].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[radius * 0.52, radius * 0.52, 0.012, 16]} />
          <meshStandardMaterial color="#aeb5b7" metalness={0.72} roughness={0.24} />
        </mesh>
      ))}
    </group>
  )
}

function Seat({ x, z, color }) {
  return (
    <group position={[x, 0, z]}>
      <Box size={[0.5, 0.16, 0.58]} position={[0, 0.61, 0]} color={color} roughness={0.9} />
      <mesh position={[0, 0.98, -0.23]} rotation={[-0.13, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.72, 0.15]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <Box size={[0.42, 0.18, 0.12]} position={[0, 1.38, -0.28]} color={color} roughness={0.9} />
    </group>
  )
}

function Interior({ model }) {
  const seatX = model.width * 0.23
  return (
    <group>
      <Box size={[model.width - 0.24, 0.12, model.cabinLength]} position={[0, 0.48, -0.08]} color="#171b1d" roughness={1} />
      {[-seatX, seatX].flatMap((x) => [model.doorLength * 0.18, -model.doorLength * 0.55].map((z) => <Seat key={`${x}-${z}`} x={x} z={z} color={model.interior} />))}
      <Box size={[model.width - 0.28, 0.25, 0.28]} position={[0, 1.02, model.doorLength * 0.73]} color="#20272a" roughness={0.78} />
      <Box size={[0.2, 0.27, 0.68]} position={[0, 0.66, 0]} color="#303638" roughness={0.8} />
      <mesh position={[-seatX, 1.08, model.doorLength * 0.58]}>
        <torusGeometry args={[0.18, 0.035, 10, 28]} />
        <meshStandardMaterial color="#15191b" roughness={0.8} />
      </mesh>
      <Box size={[0.44, 0.2, 0.045]} position={[0, 1.08, model.doorLength * 0.6]} color="#111619" roughness={0.35} />
    </group>
  )
}

function Door({ side, model, openness, openRef }) {
  const pivot = useRef()
  const { hinge } = doorLayout(model)
  const beltY = 1.04
  const bottomY = 0.49
  const windowTop = model.roofHeight - 0.16
  const lowerHeight = beltY - bottomY
  const windowHeight = windowTop - beltY

  useFrame((_, delta) => {
    if (!pivot.current) return
    const target = openRef ? openRef.current : openness
    pivot.current.rotation.y = THREE.MathUtils.damp(pivot.current.rotation.y, -side * cars.doorAngle * (target ?? 0), cars.doorSpeed, delta)
  })

  return (
    <group position={[side * model.width / 2, 0, hinge]}>
      <group ref={pivot}>
        <Box size={[0.075, lowerHeight, model.doorLength]} position={[0, bottomY + lowerHeight / 2, -model.doorLength / 2]} color={model.color} roughness={0.38} metalness={0.16} />
        <Box size={[0.045, windowHeight, model.doorLength * 0.9]} position={[0, beltY + windowHeight / 2, -model.doorLength * 0.47]} color="#9bc0c8" roughness={0.12} transparent opacity={0.42} />
        <Box size={[0.09, 0.055, model.doorLength]} position={[0, beltY, -model.doorLength / 2]} color="#20282b" />
        <Box size={[0.09, windowHeight, 0.055]} position={[0, beltY + windowHeight / 2, -0.025]} color="#20282b" />
        <Box size={[0.09, 0.045, 0.2]} position={[side * 0.02, beltY - 0.11, -model.doorLength * 0.72]} color="#d5d9d8" roughness={0.25} metalness={0.7} />
        <Box size={[0.045, 0.34, model.doorLength * 0.74]} position={[-side * 0.052, 0.78, -model.doorLength * 0.5]} color={model.interior} roughness={0.92} />
      </group>
    </group>
  )
}

function Body({ model }) {
  const { front: doorFront, rear: doorRear } = doorLayout(model)
  const halfLength = model.length / 2
  const frontLength = halfLength - doorFront
  const rearLength = doorRear + halfLength
  const wheelRadius = model.roofHeight > 1.75 ? 0.46 : 0.41
  const cabinFront = model.cabinLength / 2 - 0.08
  const cabinRear = -model.cabinLength / 2 - 0.08
  return (
    <group>
      <Box size={[model.width - 0.12, 0.25, model.length - 0.18]} position={[0, 0.46, 0]} color="#242a2c" roughness={0.72} />
      <Box size={[model.width, 0.66, frontLength]} position={[0, 0.78, doorFront + frontLength / 2]} color={model.color} roughness={0.38} metalness={0.16} />
      <Box size={[model.width, 0.66, rearLength]} position={[0, 0.78, doorRear - rearLength / 2]} color={model.color} roughness={0.38} metalness={0.16} />
      <Box size={[model.width * 0.92, 0.18, frontLength * 0.86]} position={[0, 1.14, doorFront + frontLength * 0.5]} color={model.accent} roughness={0.4} />
      <Box size={[model.width * 0.92, 0.17, rearLength * 0.74]} position={[0, 1.08, doorRear - rearLength * 0.52]} color={model.accent} roughness={0.4} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box size={[0.14, 0.18, model.doorLength]} position={[side * (model.width / 2 - 0.07), 0.5, 0]} color="#20272a" roughness={0.75} />
          <Box size={[0.12, model.roofHeight - 0.93, 0.16]} position={[side * model.width * 0.41, (model.roofHeight + 0.93) / 2, cabinFront]} color={model.color} />
          <Box size={[0.12, model.roofHeight - 0.93, 0.16]} position={[side * model.width * 0.41, (model.roofHeight + 0.93) / 2, cabinRear]} color={model.color} />
        </group>
      ))}
      <Box size={[model.width * 0.84, 0.13, model.cabinLength]} position={[0, model.roofHeight, -0.08]} color={model.color} roughness={0.4} />
      <Box size={[model.width * 0.75, model.roofHeight - 1.13, 0.055]} position={[0, (model.roofHeight + 1.13) / 2, cabinFront]} color="#90b8c2" roughness={0.12} transparent opacity={0.4} />
      <Box size={[model.width * 0.75, model.roofHeight - 1.13, 0.055]} position={[0, (model.roofHeight + 1.13) / 2, cabinRear]} color="#90b8c2" roughness={0.12} transparent opacity={0.4} />
      <Box size={[model.width * 0.78, 0.19, 0.1]} position={[0, 0.73, halfLength + 0.02]} color="#252a2c" />
      <Box size={[model.width * 0.78, 0.19, 0.1]} position={[0, 0.73, -halfLength - 0.02]} color="#252a2c" />
      <Box size={[model.width * 0.5, 0.1, 0.035]} position={[0, 0.88, halfLength + 0.075]} color="#e7edf0" roughness={0.2} />
      <Box size={[model.width * 0.54, 0.1, 0.035]} position={[0, 0.88, -halfLength - 0.075]} color="#b83f38" roughness={0.25} />
      {[-1, 1].flatMap((side) => [-1, 1].map((end) => <Wheel key={`${side}-${end}`} x={side * (model.width / 2 + 0.015)} z={end * model.wheelbase / 2} radius={wheelRadius} />))}
    </group>
  )
}

// A car with a door that opens. `openRef.current`, from 0 to 1, says how far; its nose points toward +z, its driver's
// door is on the -x side, and its ground is at its feet.
export function CarModel({ model: modelId, color, openRef, openness = 0 }) {
  const model = recolored(getCarModel(modelId), color);
  return (
    <group>
      <Interior model={model} />
      <Body model={model} />
      <Door side={-1} model={model} openness={openness} openRef={openRef} />
      <Door side={1} model={model} openness={0} />
    </group>
  );
}

export function ParkedCar({ x, z, top, turn, model, color }) {
  return (
    <group position={[x, top, z]} rotation={[0, turn, 0]}>
      <CarModel model={model} color={color} />
    </group>
  );
}
