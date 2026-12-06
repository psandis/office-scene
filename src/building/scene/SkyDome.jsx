import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { atmosphere } from '../world/atmosphere'

const vertexShader = `
  varying vec3 direction;
  void main() {
    direction = position;
    vec4 clip = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
    gl_Position = clip.xyww;
  }
`

const fragmentShader = `
  uniform float time, cover, speed, stars, dark, moonSize;
  uniform vec3 zenith, horizon, glow, cloud, sun, moon, moonColor;
  varying vec3 direction;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  float layers(vec2 p) {
    float sum = 0.0, weight = 0.5;
    for (int i = 0; i < 5; i++) { sum += noise(p) * weight; p *= 2.03; weight *= 0.5; }
    return sum;
  }

  // Two layers of stars: many faint ones and a few bright ones, all twinkling.
  float starfield(vec3 d) {
    float total = 0.0;
    for (int layer = 0; layer < 2; layer++) {
      float scale = layer == 0 ? 150.0 : 62.0;
      float rarity = layer == 0 ? 0.988 : 0.9955;
      vec3 p = d * scale;
      vec3 cell = floor(p);
      float h = hash3(cell);
      float size = smoothstep(0.36, 0.0, length(fract(p) - 0.5));
      float twinkle = 0.55 + 0.45 * sin(time * (1.2 + h * 3.0) + h * 60.0);
      total += step(rarity, h) * size * twinkle * (layer == 0 ? 1.4 : 2.6);
    }
    return total;
  }

  void main() {
    vec3 d = normalize(direction);
    float up = max(d.y, 0.0);
    vec3 color = mix(horizon, zenith, pow(up, 0.55));

    float horizonFade = smoothstep(-0.02, 0.12, d.y);
    float towardSun = max(dot(d, sun), 0.0);
    float sunUp = smoothstep(-0.12, 0.1, sun.y);
    color += glow * (pow(towardSun, 8.0) * 0.22 + pow(towardSun, 90.0) * 0.45) * sunUp;
    color = mix(color, vec3(1.6, 1.45, 1.15), smoothstep(0.9991, 0.9995, towardSun) * sunUp * horizonFade);

    // Night sky: stars, then the moon with its glow.
    float moonUp = smoothstep(-0.08, 0.1, moon.y);
    float skyView = horizonFade * smoothstep(0.0, 0.18, d.y);
    color += vec3(0.85, 0.92, 1.0) * starfield(d) * stars * skyView;

    float towardMoon = max(dot(d, moon), 0.0);
    float edge = cos(moonSize);
    float disc = smoothstep(edge, edge + 0.00045, towardMoon);
    vec2 face = vec2(dot(d, normalize(cross(moon, vec3(0.0, 1.0, 0.0)))), dot(d, normalize(cross(moon, normalize(cross(moon, vec3(0.0, 1.0, 0.0)))))));
    float seas = noise(face * 55.0 + 4.0) * 0.55 + noise(face * 120.0) * 0.25;
    vec3 surface = mix(vec3(0.96, 0.97, 1.0), moonColor * 0.78, seas * 0.75);
    float halo = (pow(towardMoon, 55.0) * 0.5 + pow(towardMoon, 9.0) * 0.1) * stars;
    float moonShows = moonUp * horizonFade;

    vec2 plane = d.xz / (d.y + 0.18) * 1.35 + vec2(time * speed * 3.0, time * speed);
    float body = layers(plane);
    float amount = smoothstep(cover, cover + 0.22, body) * smoothstep(0.02, 0.22, d.y);
    vec3 tone = mix(cloud * 0.78, cloud, smoothstep(cover, cover + 0.3, layers(plane + sun.xz * 0.12)));
    // Moonlight turns the edges of the clouds pale.
    tone += moonColor * pow(towardMoon, 14.0) * 0.35 * dark;
    color = mix(color, tone, amount * 0.92);

    // The moon is low, where the cloud layer is thickest, so it shines through the clouds: they
    // dim it but do not hide it.
    float thin = 1.0 - 0.55 * amount;
    color += moonColor * halo * moonShows * thin;
    color = mix(color, surface * 1.35, disc * moonShows * clamp(dark * 1.4, 0.0, 1.0) * thin);

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

export default function SkyDome() {
  const material = useRef()

  // The material may hold its own copies of the numbers, so every frame the sky is told the
  // current values rather than trusting that it shares them.
  useFrame(() => {
    const own = material.current?.uniforms
    if (!own) return
    for (const [name, shared] of Object.entries(atmosphere)) {
      if (!own[name]) continue
      if (typeof shared.value === 'number') own[name].value = shared.value
      else own[name].value.copy(shared.value)
    }
  })

  return (
    <mesh renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[1, 32, 16]} />
      <shaderMaterial
        ref={material}
        uniforms={atmosphere}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  )
}
