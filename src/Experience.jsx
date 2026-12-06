import { useControls, button } from 'leva'
import Atmosphere from './world/Atmosphere'
import Level from './objects/Level'
import Furniture from './objects/Furniture'
import Chair from './objects/Chair'
import Laptop from './objects/Laptop'
import CeilingLights from './objects/CeilingLights'
import WallPoster from './objects/WallPoster'
import Worker from './objects/Worker'
import LightDesk from './objects/LightDesk'
import AndroidBot from './objects/AndroidBot'
import Radio from './objects/Radio'
import Shiba from './objects/Shiba'
import DogBowl from './objects/DogBowl'
import TimeKeeper from './world/TimeKeeper'
import WallClock from './objects/WallClock'
import CameraRig from './systems/CameraRig'
import IntroCamera from './systems/IntroCamera'
import PostProcessing from './systems/PostProcessing'
import layout from './data/layout.json'

// The placing tool starts from the values in layout.json. "Copy values" prints a line to paste back there.
function usePlacement(id, label, { scale = false } = {}) {
  const item = layout.items[id]
  const values = useControls(label, {
    x: { value: item.position[0], min: -3, max: 3, step: 0.01 },
    y: { value: item.position[1], min: -1, max: 3, step: 0.01 },
    z: { value: item.position[2], min: -3, max: 3, step: 0.01 },
    ...(scale ? { scale: { value: item.scale ?? 1, min: 0.01, max: 5, step: 0.01 } } : {}),
    rotY: { value: item.rotY ?? 0, min: -Math.PI, max: Math.PI, step: 0.01 },
    'Copy values': button((get) => {
      const read = (key) => get(`${label}.${key}`)
      console.log(`[${id}]`, JSON.stringify({ position: [read('x'), read('y'), read('z')], rotY: read('rotY'), ...(scale ? { scale: read('scale') } : {}) }))
    }),
  }, { collapsed: true })
  return {
    position: [values.x, values.y, values.z],
    rotation: [0, values.rotY, 0],
    scale: scale ? values.scale : undefined,
  }
}

export default function Experience() {
  const desk = usePlacement('desk', 'Desk')
  const chair = usePlacement('chair', 'Chair')
  const laptop = usePlacement('laptop', 'Laptop')
  const mouse = usePlacement('mouse', 'Mouse')
  const lamp = usePlacement('lamp', 'Lamp')
  const radio = usePlacement('radio', 'Radio')
  const shelf = usePlacement('shelf', 'Shelf')
  const androidBot = usePlacement('androidBot', 'AndroidBot', { scale: true })
  const plant = usePlacement('plant', 'Plant')
  const trash = usePlacement('trash', 'Trash can')
  const poster = usePlacement('poster', 'Poster')
  const dogBowl = usePlacement('dogBowl', 'DogBowl', { scale: true })
  const { items } = layout

  return (
    <>
      <TimeKeeper />
      <CameraRig />
      <IntroCamera />
      <PostProcessing />
      <Atmosphere />

      {/* Office room */}
      <Level />
      <CeilingLights />
      <Furniture id="desk" file={items.desk.file} {...desk} introDelay={200} interactive />
      <Chair file={items.chair.file} {...chair} introDelay={400} />
      <Laptop {...laptop} introDelay={600} />
      <Furniture id="mouse" file={items.mouse.file} {...mouse} scale={1.4} introDelay={650} interactive />
      <LightDesk {...lamp} introDelay={700} />
      <Furniture id="shelf" file={items.shelf.file} {...shelf} introDelay={850} interactive />
      <AndroidBot {...androidBot} draggable introDelay={1000} />
      <Radio {...radio} scale={layout.unit * items.radio.scale} introDelay={750} />
      <Furniture id="plant" file={items.plant.file} {...plant} introDelay={900} />
      <Furniture id="trash" file={items.trash.file} {...trash} scale={0.6} introDelay={950} />
      <WallPoster position={poster.position} rotation={poster.rotation} introDelay={1050} />
      <WallClock position={items.clock.position} />
      <Worker />
      <Shiba />
      <DogBowl {...dogBowl} introDelay={1350} />
    </>
  )
}
