import fs from 'node:fs'
import { describe, it, expect } from 'vitest'
import people from '../src/data/people.json'
import layout from '../src/data/layout.json'
import { routeBetween, intentAt, createWorker, createDog, placeWorker, stepWorker, stepDog } from '../src/world/crew'
import { gaitFor } from '../src/world/gait'

const { worker: cfg, dog: dogCfg, room } = people
const DT = 1 / 30

// The footprint of the desk, from the furniture kit's size (it is 7.345 by 3.923 kit units).
const desk = layout.items.desk.position
const deskBox = { minX: desk[0] - 0.735, maxX: desk[0] + 0.735, minZ: desk[2] - 0.4, maxZ: desk[2] + 0.4 }
const insideDesk = (p) => p.x > deskBox.minX && p.x < deskBox.maxX && p.z > deskBox.minZ && p.z < deskBox.maxZ

function run(w, hours, onStep) {
  let t = 0
  for (const [hour, seconds] of hours) {
    const intent = intentAt(hour)
    for (let i = 0; i < seconds / DT; i++) {
      const before = { x: w.x, z: w.z }
      stepWorker(w, intent, DT)
      onStep?.(w, before, intent)
      t += DT
    }
  }
  return t
}

describe('routes', () => {
  it('goes from the entrance to the chair through the places in between', () => {
    expect(routeBetween('out', 'seat')).toEqual(['inside', 'side', 'approach', 'seat'])
    expect(routeBetween('stretch', 'out')).toEqual(['inside', 'out'])
    expect(routeBetween('dog', 'dog')).toEqual([])
  })

  it('every place named by a link and by the day exists', () => {
    for (const [a, b] of cfg.links) expect(cfg.places[a] && cfg.places[b]).toBeTruthy()
    for (const slot of cfg.day) expect(cfg.places[slot.at]).toBeTruthy()
    expect(cfg.places[cfg.otherwise]).toBeTruthy()
  })
})

describe('the working day', () => {
  it('is at the desk in the morning, away at night and at lunch', () => {
    expect(intentAt(9)).toBe('seat')
    expect(intentAt(10.8)).toBe('stretch')
    expect(intentAt(12.5)).toBe('out')
    expect(intentAt(3)).toBe('out')
    expect(intentAt(23.9)).toBe('out')
  })

  it('has no overlapping or backwards slots', () => {
    const slots = [...cfg.day].sort((a, b) => a.from - b.from)
    slots.forEach((slot, i) => {
      expect(slot.to).toBeGreaterThan(slot.from)
      if (i) expect(slot.from).toBeGreaterThanOrEqual(slots[i - 1].to)
    })
  })
})

describe('walking to work and home', () => {
  it('arrives, sits down and stays seated', () => {
    const w = createWorker()
    run(w, [[9, 40]])
    expect(w.node).toBe('seat')
    expect(w.sit).toBe(1)
    expect(w.visible).toBe(true)
  })

  it('never moves faster than the limit and never jumps', () => {
    const w = createWorker()
    let fastest = 0
    run(w, [[9, 30], [10.8, 30], [11.5, 30], [12.5, 40]], (state, before) => {
      const step = Math.hypot(state.x - before.x, state.z - before.z) / DT
      fastest = Math.max(fastest, step)
    })
    expect(fastest).toBeLessThanOrEqual(cfg.motion.speed + 0.05)
  })

  it('walks around the desk, never through it', () => {
    const w = createWorker()
    let through = 0
    run(w, [[9, 30], [10.8, 30], [11.5, 30], [12.5, 40], [14, 30], [15.6, 30], [16.5, 30], [18, 40]], (state) => {
      if (insideDesk(state)) through++
    })
    expect(through).toBe(0)
  })

  it('stays in the room or the corridor, and only crosses the wall at the door', () => {
    const w = createWorker()
    run(w, [[9, 30], [10.8, 30], [12.5, 40], [15.6, 30], [18, 40]], (state) => {
      if (!state.visible) return
      expect(state.x).toBeGreaterThanOrEqual(room.minX)
      expect(state.x).toBeLessThanOrEqual(cfg.places.out.x)
      if (state.x > room.maxX) expect(Math.abs(state.z - layout.items.doorway.position[2])).toBeLessThan(0.4)
    })
  })

  it('never walks through the chair when it is rolled out', () => {
    const chair = layout.items.chair.position
    const pulled = chair[2] - cfg.chair.tuckDistance
    const box = { minX: chair[0] - 0.3, maxX: chair[0] + 0.3, minZ: pulled - 0.3, maxZ: pulled + 0.3 }
    const w = createWorker()
    let through = 0
    run(w, [[9, 40], [10.8, 40], [12.5, 40], [15.6, 40], [18, 40]], (state) => {
      const seated = state.node === 'seat'
      if (!seated && state.x > box.minX && state.x < box.maxX && state.z > box.minZ && state.z < box.maxZ) through++
    })
    expect(through).toBe(0)
  })

  it('leaves in the evening and the room is empty', () => {
    const w = createWorker()
    run(w, [[9, 30], [18, 60]])
    expect(w.node).toBe('out')
    expect(w.visible).toBe(false)
  })

  it('stands up before walking, not slides off the chair', () => {
    const w = createWorker()
    placeWorker(w, 'seat')
    stepWorker(w, 'out', DT)
    // The chair is rolled out first, then he rises.
    expect(w.tuck).toBeLessThan(1)
    expect(w.speed).toBe(0)
    for (let i = 0; i < 90; i++) stepWorker(w, 'out', DT)
    expect(w.sit).toBeLessThan(1)
  })

  it('stands up and sits down smoothly', () => {
    const w = createWorker()
    placeWorker(w, 'seat')
    let last = { x: w.x, z: w.z }
    for (let i = 0; i < 120; i++) {
      stepWorker(w, 'stretch', DT)
      expect(Math.hypot(w.x - last.x, w.z - last.z)).toBeLessThan(0.05)
      last = { x: w.x, z: w.z }
    }
  })
})

describe('moving the clock', () => {
  it('puts the worker straight where the new hour wants him', () => {
    for (const intent of ['seat', 'stretch', 'dog', 'out']) {
      const w = createWorker()
      placeWorker(w, intent)
      expect(w.node).toBe(intent)
      expect(w.visible).toBe(intent !== 'out')
      expect(w.sit).toBe(intent === 'seat' ? 1 : 0)
    }
  })
})

describe('the dog', () => {
  it('lies at its place while the worker sits, and follows when he walks', () => {
    const w = createWorker()
    const dog = createDog()
    placeWorker(w, 'seat')
    for (let i = 0; i < 90; i++) stepDog(dog, w, DT)
    expect(Math.hypot(dog.x - dogCfg.rest.x, dog.z - dogCfg.rest.z)).toBeLessThan(0.2)
    expect(dog.resting).toBe(true)

    run(w, [[10.8, 30]], () => stepDog(dog, w, DT))
    expect(w.node).toBe('stretch')
    expect(Math.hypot(dog.x - w.x, dog.z - w.z)).toBeLessThan(1.2)
    expect(dog.resting).toBe(false)
  })

  it('stays in the room and does not exceed its speed', () => {
    const w = createWorker()
    const dog = createDog()
    let fastest = 0
    run(w, [[9, 30], [10.8, 30], [11.5, 30], [15.6, 30]], (state) => {
      const before = { x: dog.x, z: dog.z }
      stepDog(dog, state, DT)
      fastest = Math.max(fastest, Math.hypot(dog.x - before.x, dog.z - before.z) / DT)
      expect(dog.x).toBeGreaterThanOrEqual(room.minX)
      expect(dog.x).toBeLessThanOrEqual(room.maxX)
    })
    expect(fastest).toBeLessThanOrEqual(dogCfg.follow.maxSpeed + 0.05)
  })
})

describe('gait', () => {
  it('always adds up to everything', () => {
    const stride = { walk: 1.2, run: 3 }
    for (const speed of [0, 0.1, 0.5, 1, 1.5, 2.5, 4]) {
      const g = gaitFor(speed, stride)
      expect(g.idle + g.walk + g.run).toBeCloseTo(1, 5)
    }
  })
})

describe('layout', () => {
  it('uses only models that exist', () => {
    for (const item of Object.values(layout.items)) {
      if (item.file) expect(fs.existsSync(`public/models/kenney/${item.file}.glb`)).toBe(true)
    }
  })

  it('keeps everything on the desk inside its edges', () => {
    // Sizes in kit units (width, depth) from the converted models, times the kit scale and the item's own scale.
    const sizes = { laptop: [2.64, 2.401], mouse: [0.497, 0.851], lamp: [1.52, 1.756], radio: [3.15, 0.975] }
    const half = { x: 7.345 * layout.unit / 2, z: 3.923 * layout.unit / 2 }
    for (const [id, [width, depth]] of Object.entries(sizes)) {
      const item = layout.items[id]
      const k = layout.unit * (item.scale ?? (id === 'mouse' ? 1.4 : 1))
      expect(item.position[0] - (width * k) / 2).toBeGreaterThanOrEqual(desk[0] - half.x)
      expect(item.position[0] + (width * k) / 2).toBeLessThanOrEqual(desk[0] + half.x)
      expect(item.position[2] - (depth * k) / 2).toBeGreaterThanOrEqual(desk[2] - half.z)
      expect(item.position[2] + (depth * k) / 2).toBeLessThanOrEqual(desk[2] + half.z - 0.02)
    }
  })

  it('keeps everything inside the room', () => {
    for (const item of Object.values(layout.items)) {
      expect(Math.abs(item.position[0])).toBeLessThanOrEqual(2)
      expect(item.position[2]).toBeGreaterThanOrEqual(-1.5)
      expect(item.position[2]).toBeLessThanOrEqual(1.5)
    }
  })
})
