import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import lakeConfig from '../config/lake.json'
import pond from '../config/pond.json'
import { waveShader } from '../world/waves'
import { waterClock } from '../world/waterClock'
import { waterSky } from '../world/atmosphere'

const lake = lakeConfig
const { surface, rings } = pond
const deep = { value: new THREE.Color(surface.deep) }
const sky = waterSky
const number = (value) => value.toFixed(3)

// Rings spreading from where a fish or an insect touched the surface.
const ringShader = `
  float chance(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  vec2 ringSlope(vec2 p, float t) {
    vec2 slope = vec2(0.0);
    for (int i = 0; i < ${rings.count}; i++) {
      float cycle = t / ${number(rings.seconds)} + float(i) / ${number(rings.count)};
      float turn = floor(cycle) * 13.0 + float(i) * 7.0;
      float age = fract(cycle);
      float angle = chance(turn) * 6.2832;
      vec2 centre = vec2(${number(lake.x)}, ${number(lake.z)}) + vec2(cos(angle), sin(angle)) * sqrt(chance(turn + 1.0)) * ${number(lake.radius * 0.7)};
      vec2 away = p - centre;
      float distance = length(away) + 0.0001;
      float front = distance - age * ${number(rings.reach)};
      slope += away / distance * sin(front * 22.0) * exp(-front * front * 14.0) * (1.0 - age) * (1.0 - age) * ${number(rings.strength)};
    }
    return slope;
  }
`

function addWater(shader) {
  Object.assign(shader.uniforms, { time: waterClock, deepColor: deep, skyColor: sky })

  shader.vertexShader = `uniform float time;\nvarying vec3 spot;\n${waveShader}\n${shader.vertexShader}`.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    spot = (modelMatrix * vec4(transformed, 1.0)).xyz;
    transformed.y += waveHeight(spot.xz, time);`
  )

  shader.fragmentShader = `uniform float time;\nuniform vec3 deepColor;\nuniform vec3 skyColor;\nvarying vec3 spot;\n${waveShader}\n${ringShader}\n${shader.fragmentShader}`
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      vec2 slope = waveSlope(spot.xz, time) + ringSlope(spot.xz, time);
      slope += vec2(0.9, 0.4) * cos(dot(spot.xz, vec2(0.9, 0.4)) * 7.1 + time * 2.9) * 0.022;
      slope += vec2(-0.5, 0.8) * cos(dot(spot.xz, vec2(-0.5, 0.8)) * 11.3 - time * 3.6) * 0.016;
      slope += vec2(0.2, -1.0) * cos(dot(spot.xz, vec2(0.2, -1.0)) * 17.9 + time * 4.4 + spot.x) * 0.009;
      normal = normalize((viewMatrix * vec4(normalize(vec3(-slope.x, 1.0, -slope.y)), 0.0)).xyz);`
    )
    .replace(
      '#include <opaque_fragment>',
      `float glance = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);
      float shore = smoothstep(${number(lake.radius * 0.5)}, ${number(lake.radius * 0.97)},
        distance(spot.xz, vec2(${number(lake.x)}, ${number(lake.z)})));
      vec3 body = outgoingLight * mix(0.55, 1.0, shore) + deepColor * (1.0 - shore) * 0.35;
      vec3 up = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
      float tilt = clamp(up.x * 2.2 + up.z * 1.4, -0.5, 0.5);
      outgoingLight = mix(body, skyColor * (1.0 + tilt * 0.6), clamp(glance * ${number(surface.mirror)} + tilt * 0.12, 0.0, 1.0));
      float foam = smoothstep(${number(lake.radius * 0.935)}, ${number(lake.radius * 0.975)},
        distance(spot.xz, vec2(${number(lake.x)}, ${number(lake.z)})) + sin(spot.x * 3.0 + time * 1.3) * 0.12 + sin(spot.z * 4.2 - time) * 0.1);
      outgoingLight = mix(outgoingLight, vec3(0.75, 0.8, 0.76), foam * 0.35);
      diffuseColor.a = mix(0.96, 0.62, shore);
      #include <opaque_fragment>`
    )
}

function createSurface() {
  return new THREE.RingGeometry(0.01, lake.radius * 1.15, 96, 40).rotateX(-Math.PI / 2)
}

export default function Water() {
  const geometry = useMemo(() => createSurface(), [])

  useFrame((state) => {
    waterClock.value = state.clock.elapsedTime
  })

  return (
    <mesh geometry={geometry} position={[lake.x, lake.level, lake.z]} receiveShadow>
      <meshStandardMaterial
        color={surface.shallow}
        roughness={0.08}
        metalness={0.15}
        transparent
        onBeforeCompile={addWater}
      />
    </mesh>
  )
}
